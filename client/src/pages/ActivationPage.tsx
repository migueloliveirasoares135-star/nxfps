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

export default function ActivationPage() {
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
      toast.error("Não foi possível controlar a janela", {
        description: "Recompile o aplicativo usando o pacote mais recente.",
      });
    }
  };

  useEffect(() => {
    void setWindowMode("activation");
    getHwid()
      .then(setHwid)
      .catch(() =>
        toast.error("Não foi possível identificar este computador", {
          description: "Reinstale o aplicativo ou fale com o suporte.",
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
      toast.error("Não foi possível atualizar", {
        description:
          "Baixe a versão mais recente no site e instale manualmente.",
      });
    }
  };

  const activate = () => {
    if (!hwid) {
      toast.error("Identificando o computador", {
        description: "Aguarde um instante e tente novamente.",
      });
      return;
    }
    if (key.trim().length < 12) {
      toast.error("Digite sua key de licença", {
        description: "Insira a chave completa para ativar o painel.",
      });
      return;
    }
    activateMutation.mutate(
      { key, hwid },
      {
        onSuccess: async result => {
          if (result.success) {
            const expiresAt = result.expiresAt
              ? new Intl.DateTimeFormat("pt-BR").format(
                  new Date(result.expiresAt)
                )
              : "Lifetime";
            toast.success("Licença ativada", {
              description: `${result.plan} ativo ${expiresAt === "Lifetime" ? "para sempre" : `até ${expiresAt}`}.`,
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
              toast.error("Licença ativada, mas não validada neste app", {
                description:
                  "O servidor não enviou o token assinado ou o app está sem a chave pública. Fale com o suporte.",
              });
              return;
            }
            await setWindowMode("panel");
            navigate("/panel");
            return;
          }
          const messages: Record<string, string> = {
            DATABASE_UNAVAILABLE: "O serviço de licenças está indisponível.",
            NOT_FOUND: "Essa key não existe ou foi digitada incorretamente.",
            REVOKED: "Essa key foi cancelada.",
            EXPIRED: "Essa key está expirada.",
            HWID_MISMATCH: "Essa key já está vinculada a outro dispositivo.",
            RESET_REQUIRED:
              "Essa key saiu do painel e precisa do reset de HWID. Fale com o suporte para liberar de novo.",
          };
          toast.error("Não foi possível ativar", {
            description:
              messages[result.code] ?? "Verifique os dados e tente novamente.",
          });
        },
        onError: () =>
          toast.error("Falha ao conectar", {
            description: "Não foi possível consultar o serviço de licenças.",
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
          {isDesktop && (
            <div className="window-controls">
              <button
                onClick={() => windowAction("minimize")}
                aria-label="Minimizar"
              >
                <Minus size={13} />
              </button>
              <button onClick={() => windowAction("close")} aria-label="Fechar">
                <X size={13} />
              </button>
            </div>
          )}
        </header>
        <div className="activation-window-body flat-window-body">
          <section className="activation-visual photo-visual">
            <div className="photo-visual-overlay" />
            <div className="photo-visual-copy">
              <img src="/logo-square.png" alt="Logo da loja" />
              <h1>ATIVAÇÃO DE LICENÇA</h1>
              <p>
                Digite sua chave para liberar
                <br />
                todos os recursos do painel.
              </p>
            </div>
          </section>
          <section className="activation-form-panel flat-form-panel">
            <div className="single-tab">Ativar Key</div>
            {pendingUpdate && (
              <button
                className="activation-update-banner"
                onClick={installing ? undefined : installPendingUpdate}
                disabled={installing}
              >
                <Download size={14} />
                <span>
                  {installing
                    ? `Instalando a versão ${pendingUpdate.version}...`
                    : `Nova versão ${pendingUpdate.version} pronta. Clique para atualizar.`}
                </span>
              </button>
            )}
            <div className="compact-field flat-field">
              <KeyRound size={14} />
              <input
                value={key}
                onChange={event => setKey(event.target.value.toUpperCase())}
                placeholder="Digite sua chave de licença"
                spellCheck={false}
              />
            </div>
            <button
              className="compact-primary flat-primary"
              onClick={activateMutation.isPending ? undefined : activate}
              disabled={activateMutation.isPending || !hwid}
            >
              {activateMutation.isPending ? "Validando..." : "Ativar Agora"}{" "}
              <ChevronRight size={15} />
            </button>
            <div className="compact-benefits">
              <span>
                <Check size={13} /> Acesso completo ao painel de otimização
              </span>
              <span>
                <Check size={13} /> Atualizações automáticas
              </span>
              <span>
                <Check size={13} /> Suporte prioritário
              </span>
              <span>
                <Check size={13} /> Uso exclusivo no seu dispositivo (HWID)
              </span>
            </div>
            <button
              className="activation-help-link flat-help"
              onClick={() =>
                openSupport().catch(() =>
                  toast.error("Não foi possível abrir o suporte", {
                    description: "Acesse discord.gg/PPv6nBhJzC pelo navegador.",
                  })
                )
              }
            >
              <span>
                <CircleHelp size={14} />
              </span>
              <small>
                <strong>Dúvidas na ativação?</strong>Entre em contato com o
                suporte.
              </small>
              <ChevronRight size={13} />
            </button>
          </section>
        </div>
      </section>
    </main>
  );
}
