import {
  Check,
  ChevronRight,
  CircleHelp,
  Download,
  KeyRound,
  Minus,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import {
  setWindowMode,
  startDragging,
  windowAction as runWindowAction,
} from "@/lib/desktopWindow";
import { useLicense } from "@/contexts/LicenseContext";
import { getHwid, saveLicense } from "@/lib/license";
import {
  checkForUpdate,
  getAppVersion,
  installUpdate,
  type UpdateInfo,
} from "@/lib/updater";
import { openSupport } from "@/lib/support";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useI18n } from "@/i18n/core";

export default function ActivationPage() {
  const { t, locale } = useI18n();
  const [key, setKey] = useState("");
  const [hwid, setHwid] = useState<string | null>(null);
  const [pendingUpdate, setPendingUpdate] = useState<UpdateInfo | null>(null);
  const [appVersion, setAppVersion] = useState("");
  const [installing, setInstalling] = useState(false);
  const { refresh } = useLicense();
  const [, navigate] = useLocation();
  const activateMutation = trpc.license.activate.useMutation();
  const isDesktop =
    typeof window !== "undefined" &&
    Boolean(
      (window as Window & { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__
    );

  const windowAction = async (action: "minimize" | "close") => {
    if (!isDesktop) return;
    try {
      // Na ativação ainda não há painel rodando: aqui o X fecha mesmo.
      await runWindowAction(action, { ignoreClosePreference: true });
    } catch {
      toast.error(t("Não foi possível controlar a janela"), {
        description: t("Recompile o aplicativo usando o pacote mais recente."),
      });
    }
  };

  useEffect(() => {
    void setWindowMode("activation");
    getHwid()
      .then(setHwid)
      .catch(() =>
        toast.error(t("Não foi possível identificar este computador"), {
          description: t("Reinstale o aplicativo ou fale com o suporte."),
        })
      );
    // A checagem também roda aqui: foi por causa dela faltar que a 1.0.1 quebrada não se curou sozinha.
    void getAppVersion()
      .then(setAppVersion)
      .catch(() => undefined);
    void checkForUpdate()
      .then(setPendingUpdate)
      .catch(() => undefined);
  }, []);

  const installPendingUpdate = async () => {
    if (!pendingUpdate) return;
    setInstalling(true);
    try {
      await installUpdate();
    } catch {
      setInstalling(false);
      toast.error(t("Não foi possível atualizar"), {
        description: t(
          "Baixe a versão mais recente no site e instale manualmente."
        ),
      });
    }
  };

  const activate = () => {
    if (!hwid) {
      toast.error(t("Identificando o computador"), {
        description: t("Aguarde um instante e tente novamente."),
      });
      return;
    }
    if (key.trim().length < 12) {
      toast.error(t("Digite sua key de licença"), {
        description: t("Insira a chave completa para ativar o painel."),
      });
      return;
    }
    activateMutation.mutate(
      { key, hwid },
      {
        onSuccess: async result => {
          if (result.success) {
            const expiresAt = result.expiresAt
              ? new Intl.DateTimeFormat(locale).format(
                  new Date(result.expiresAt)
                )
              : null;
            toast.success(t("Licença ativada"), {
              description: expiresAt
                ? t("{plan} ativo até {date}", {
                    plan: result.plan,
                    date: expiresAt,
                  })
                : t("{plan} ativo para sempre", { plan: result.plan }),
            });
            saveLicense({
              key: key.trim().toUpperCase(),
              plan: result.plan,
              expiresAt: result.expiresAt
                ? new Date(result.expiresAt).toISOString()
                : null,
              hwid,
              token: result.token,
              activatedAt: new Date().toISOString(),
            });
            if (!(await refresh())) {
              toast.error(t("Licença ativada, mas não validada neste app"), {
                description: t(
                  "O servidor não enviou o token assinado ou o app está sem a chave pública. Fale com o suporte."
                ),
              });
              return;
            }
            await setWindowMode("panel");
            navigate("/panel");
            return;
          }
          const messages: Record<string, string> = {
            DATABASE_UNAVAILABLE: t(
              "O serviço de licenças está indisponível."
            ),
            NOT_FOUND: t(
              "Essa key não existe ou foi digitada incorretamente."
            ),
            REVOKED: t("Essa key foi cancelada."),
            EXPIRED: t("Essa key está expirada."),
            HWID_MISMATCH: t(
              "Essa key já está vinculada a outro dispositivo."
            ),
            RESET_REQUIRED: t(
              "Essa key saiu do painel e precisa do reset de HWID. Fale com o suporte para liberar de novo."
            ),
          };
          toast.error(t("Não foi possível ativar"), {
            description:
              messages[result.code] ??
              t("Verifique os dados e tente novamente."),
          });
        },
        onError: () =>
          toast.error(t("Falha ao conectar"), {
            description: t(
              "Não foi possível consultar o serviço de licenças."
            ),
          }),
      }
    );
  };

  return (
    <main
      className="activation-window-page"
      data-tauri-drag-region
      onContextMenu={event => event.preventDefault()}
    >
      <section className="activation-window flat-window">
        <header
          className="activation-window-bar flat-window-bar"
          data-tauri-drag-region="deep"
          onMouseDown={startDragging}
        >
          <div
            className="activation-window-brand drag-fill"
            data-tauri-drag-region="deep"
          >
            <span>NXFPS</span>
            {appVersion && <small>V{appVersion}</small>}
          </div>
          <div className="activation-window-actions">
            <LanguageSwitcher />
            {isDesktop && (
              <div className="window-controls">
                <button
                  onClick={() => windowAction("minimize")}
                  aria-label={t("Minimizar")}
                >
                  <Minus size={13} />
                </button>
                <button
                  onClick={() => windowAction("close")}
                  aria-label={t("Fechar")}
                >
                  <X size={13} />
                </button>
              </div>
            )}
          </div>
        </header>
        <div className="activation-window-body flat-window-body">
          <section className="activation-visual photo-visual">
            <div className="photo-visual-overlay" />
            <div className="photo-visual-copy">
              <img src="/logo-square.png" alt="NXFPS" />
              <h1>{t("ATIVAÇÃO DE LICENÇA")}</h1>
              <p>
                {t("Digite sua chave para liberar")}
                <br />
                {t("todos os recursos do painel.")}
              </p>
            </div>
          </section>
          <section className="activation-form-panel flat-form-panel">
            <div className="single-tab">{t("Ativar Key")}</div>
            {pendingUpdate && (
              <button
                className="activation-update-banner"
                onClick={installing ? undefined : installPendingUpdate}
                disabled={installing}
              >
                <Download size={14} />
                <span>
                  {installing
                    ? t("Instalando a versão {version}...", {
                        version: pendingUpdate.version,
                      })
                    : t("Nova versão {version} pronta. Clique para atualizar.", {
                        version: pendingUpdate.version,
                      })}
                </span>
              </button>
            )}
            <div className="compact-field flat-field">
              <KeyRound size={14} />
              <input
                value={key}
                onChange={event => setKey(event.target.value.toUpperCase())}
                placeholder={t("Digite sua chave de licença")}
                spellCheck={false}
              />
            </div>
            <button
              className="compact-primary flat-primary"
              onClick={activateMutation.isPending ? undefined : activate}
              disabled={activateMutation.isPending || !hwid}
            >
              {activateMutation.isPending
                ? t("Validando...")
                : t("Ativar Agora")}{" "}
              <ChevronRight size={15} />
            </button>
            <div className="compact-benefits">
              <span>
                <Check size={13} /> {t("Acesso completo ao painel de otimização")}
              </span>
              <span>
                <Check size={13} /> {t("Atualizações automáticas")}
              </span>
              <span>
                <Check size={13} /> {t("Suporte prioritário")}
              </span>
              <span>
                <Check size={13} /> {t("Uso exclusivo no seu dispositivo (HWID)")}
              </span>
            </div>
            <button
              className="activation-help-link flat-help"
              onClick={() =>
                openSupport().catch(() =>
                  toast.error(t("Não foi possível abrir o suporte"), {
                    description: t("Acesse discord.gg/PPv6nBhJzC pelo navegador."),
                  })
                )
              }
            >
              <span>
                <CircleHelp size={14} />
              </span>
              <small>
                <strong>{t("Dúvidas na ativação?")}</strong>
                {t("Entre em contato com o suporte.")}
              </small>
              <ChevronRight size={13} />
            </button>
          </section>
        </div>
      </section>
    </main>
  );
}
