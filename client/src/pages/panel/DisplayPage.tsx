import {
  Check,
  Cpu,
  Droplet,
  Eye,
  Gauge,
  RotateCcw,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import ApplyBar from "@/components/ApplyBar";
import { cancelOptimizationRun } from "@/lib/desktopExecutor";
import {
  applyProfile,
  applyVibrance,
  nativeAvailable,
  peekDisplayInfo,
  peekProfile,
  peekVibrance,
  readDisplayInfo,
  readProfile,
  readVibrance,
  undoProfile,
  type ProfileStatus,
  type VibranceStatus,
} from "@/lib/native";
import { useApplyProgress } from "@/lib/useApplyProgress";
import { translateBackend } from "@/i18n/backend";
import { useI18n, type TranslationParams } from "@/i18n/core";

const VIBRANCE_DEFAULT = 50;

type Translate = (text: string, params?: TranslationParams) => string;

/** Traduz o motivo devolvido pelo executor (Rust), inclusive os que trazem o código de erro. */
function translateReason(text: string, t: Translate) {
  const dynamic = /^(.*) \(código (-?\d+)\)$/.exec(text);
  if (dynamic) return t(`${dynamic[1]} (código {code})`, { code: dynamic[2] });
  return t(text);
}

/** Traduz o rótulo de um valor do driver; "Valor 77" vira uma chave com parâmetro. */
function translateOption(text: string, t: Translate) {
  const dynamic = /^Valor (\d+)$/.exec(text);
  if (dynamic) return t("Valor {value}", { value: dynamic[1] });
  return t(text);
}

export default function DisplayPage({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const { t, lang } = useI18n();
  const [screen, setScreen] = useState(peekDisplayInfo);
  const [vibrance, setVibrance] = useState<VibranceStatus | null>(peekVibrance);
  const [percent, setPercent] = useState(VIBRANCE_DEFAULT);
  const [profile, setProfile] = useState<ProfileStatus | null>(peekProfile);
  const [busy, setBusy] = useState(false);
  const progress = useApplyProgress(busy);
  const timer = useRef<number | null>(null);
  const touched = useRef(false);

  useEffect(() => {
    void readDisplayInfo()
      .then(setScreen)
      .catch(() => undefined);
    void readProfile().then(setProfile);
    // Mostrar um número inventado na primeira tela seria mentira: o slider começa no valor que o
    // driver devolve e só para de escutar o driver depois da primeira mexida.
    void readVibrance().then(status => {
      setVibrance(status);
      if (!status.available || touched.current) return;
      setPercent(status.percent);
    });
  }, []);

  const usesVibrance = Boolean(vibrance?.available);
  const total = profile?.items.length ?? 0;
  const done = profile?.appliedCount ?? 0;

  // 450 ms depois da última mexida: arrastar o slider não pode disparar 60 chamadas ao driver.
  const schedule = (next: number) => {
    touched.current = true;
    setPercent(next);
    if (!nativeAvailable) return;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void applyVibrance(next)
        .then(setVibrance)
        .catch((error: unknown) =>
          toast.error(t("O driver não aceitou o Digital Vibrance"), {
            description:
              error instanceof Error
                ? translateBackend(error.message, lang, t)
                : undefined,
          })
        );
    }, 450);
  };

  const run = async (
    action: () => Promise<ProfileStatus>,
    describe: (status: ProfileStatus) => { title: string; body: string }
  ) => {
    setBusy(true);
    try {
      const status = await action();
      setProfile(status);
      if (status.stopped) {
        const title = t("Passada interrompida");
        const detail = t(
          "Você parou antes de terminar: {applied} de {total} ajustes ficaram aplicados.",
          {
            applied: status.appliedCount,
            total: status.items.length,
          }
        );
        toast.info(title, { description: detail });
        onNotify(title, detail);
        return;
      }
      const { title, body } = describe(status);
      toast.success(title, { description: body });
      onNotify(title, body);
    } catch (error) {
      toast.error(t("O driver não deixou aplicar"), {
        description:
          error instanceof Error
            ? translateBackend(error.message, lang, t)
            : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">{t("PLACA DE VÍDEO")}</div>
          <h1>
            {t("Display")}
            <span>.</span>
          </h1>
          <p>
            {profile?.vendor === "amd"
              ? t(
                  "Plano de ajustes do AMD Software: Adrenalin para buscar o máximo de FPS em todos os jogos, inclusive FiveM. O agendamento de GPU e o MMCSS do Windows entram na passada automática."
                )
              : profile?.vendor === "intel"
                ? t(
                    "Painel de desempenho da placa e ajuste de cor. Em placa Intel o plano 3D automático não existe."
                  )
                : t(
                    "Deixa o painel 3D da placa no máximo desempenho e ajusta o Digital Vibrance. Vale para todos os jogos, inclusive FiveM."
                  )}
          </p>
        </div>
        <span className="module-status">
          <i />{" "}
          {screen
            ? `${screen.width}x${screen.height} · ${screen.refreshHz} Hz`
            : t("Lendo a tela")}
        </span>
      </section>

      <section className="display-layout">
        <div className="client-card display-card">
          <div className="client-card-header">
            <div>
              <div className="client-kicker">
                {profile?.vendor === "amd"
                  ? t("AMD SOFTWARE — ADRENALIN")
                  : profile?.vendor === "intel"
                    ? t("PAINEL DA PLACA")
                    : t("PAINEL 3D DA PLACA")}
              </div>
              <h2>
                {profile?.vendor === "amd"
                  ? t("Plano recomendado")
                  : t("Desempenho máximo")}
              </h2>
            </div>
            <Gauge size={17} />
          </div>

          {!profile && (
            <div className="profile-loading">
              <Cpu size={15} />
              <span>{t("Lendo o painel 3D da placa de vídeo.")}</span>
            </div>
          )}

          {profile && !profile.available && (
            <div className="profile-note">
              <TriangleAlert size={15} />
              <span>{translateReason(profile.reason, t)}</span>
            </div>
          )}

          {profile?.available && (
            <>
              <div className="profile-progress">
                <div className="profile-progress-track">
                  <i style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                </div>
                <strong>
                  {t("{done} de {total} já em desempenho", {
                    done,
                    total,
                  })}
                </strong>
              </div>
              <div className="profile-list">
                {profile.items.map(item => (
                  <div className={`profile-row${item.applied ? " ok" : ""}`} key={item.label}>
                    <span className="profile-row-icon">
                      {item.applied ? <Check size={14} /> : <Cpu size={14} />}
                    </span>
                    <span className="profile-row-text">
                      <strong>{t(item.label)}</strong>
                      <small>{t(item.note)}</small>
                    </span>
                    <span className="profile-row-value">
                      <em>{translateOption(item.current, t)}</em>
                      {!item.applied && <b>{translateOption(item.wanted, t)}</b>}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {profile?.amdSteps.length ? (
            <>
              <div className="client-kicker">
                {t("PASSO A PASSO NO ADRENALIN")}
              </div>
              <ol className="profile-steps">
                {profile.amdSteps.map((step, index) => (
                  <li key={step}>
                    <span>{index + 1}</span>
                    {t(step)}
                  </li>
                ))}
              </ol>
            </>
          ) : null}

          <div className="display-actions">
            <div className="profile-actions">
              {busy ? (
                <ApplyBar
                  label={
                    progress.total > 0 && progress.done > 0
                      ? t("Aplicando {done} de {total}", {
                          done: progress.done,
                          total: progress.total,
                        })
                      : t("Aplicando…")
                  }
                  percent={progress.percent}
                  onStop={() => void cancelOptimizationRun()}
                />
              ) : (
                <>
                  {profile?.available && (
                    <button
                      className="display-apply"
                      onClick={() =>
                        void run(applyProfile, status => {
                          const some =
                            status.appliedCount === status.items.length;
                          return {
                            title: some
                              ? t("Painel 3D no máximo")
                              : t("Perfil 3D aplicado em parte"),
                            body: some
                              ? t(
                                  "Todas as {count} chaves estão em máximo desempenho.",
                                  { count: status.items.length }
                                )
                              : t(
                                  "{applied} de {total} chaves entraram no máximo. As outras ficaram como estavam - o driver não aceita escrita nelas.",
                                  {
                                    applied: status.appliedCount,
                                    total: status.items.length,
                                  }
                                ),
                          };
                        })
                      }
                    >
                      <Gauge size={14} /> {t("Aplicar máximo desempenho")}
                    </button>
                  )}
                  {profile?.canUndo && (
                    <button
                      className="display-restore"
                      onClick={() =>
                        void run(undoProfile, status => ({
                          title: t("Perfil 3D desfeito"),
                          body: t(
                            "Cada chave voltou ao valor que estava antes do clique. Continuam no máximo {applied} de {total}.",
                            {
                              applied: status.appliedCount,
                              total: status.items.length,
                            }
                          ),
                        }))
                      }
                    >
                      <RotateCcw size={14} /> {t("Desfazer")}
                    </button>
                  )}
                </>
              )}
            </div>
            <span className={`display-state${busy ? " pending" : ""}`}>
              <i />{" "}
              {!nativeAvailable
                ? t("Preview web: sem acesso ao driver")
                : busy
                  ? t("Gravando no painel da placa.")
                  : profile?.available && total > 0 && done === total
                    ? t("Já está no máximo")
                    : profile && !profile.available
                      ? profile.vendor === "amd"
                        ? t("Ajuste manual no Adrenalin")
                        : t("Ajuste manual no painel da placa")
                      : t("Pronto para aplicar")}
            </span>
          </div>
        </div>

        <div className="display-side">
          {usesVibrance && (
            <div className="client-card">
              <div className="client-kicker">
                {t("SATURAÇÃO")}
                <em className="display-vibrance-tag">Digital Vibrance</em>
              </div>
              <div className="display-saturate-top">
                <span>
                  <Droplet size={14} /> {t("Cor")}
                </span>
                <span className="display-stepper">
                  <button
                    type="button"
                    aria-label={t("Diminuir saturação")}
                    onClick={() => schedule(Math.max(0, percent - 5))}
                  >
                    &minus;
                  </button>
                  <strong>{percent} %</strong>
                  <button
                    type="button"
                    aria-label={t("Aumentar saturação")}
                    onClick={() => schedule(Math.min(100, percent + 5))}
                  >
                    +
                  </button>
                </span>
              </div>
              <div className="display-saturate-track">
                <i style={{ width: `${percent}%` }} />
              </div>
              <small className="display-saturate-help">
                {t(
                  "É o mesmo ajuste do Painel de Controle NVIDIA e do VibranceGUI, direto no driver. 50 % é a entrega de fábrica."
                )}
              </small>
              <button
                className="display-restore"
                onClick={() => schedule(VIBRANCE_DEFAULT)}
              >
                <RotateCcw size={14} /> {t("Voltar ao padrão")}
              </button>
            </div>
          )}

          <div className="client-card display-screen">
            <div className="client-kicker">{t("MONITOR")}</div>
            <strong className="display-monitor">
              {screen?.monitor || t("Não identificado")}
            </strong>
            <div className="info-lines">
              <span>
                {t("Resolução")}{" "}
                <strong>
                  {screen ? `${screen.width} x ${screen.height}` : "-"}
                </strong>
              </span>
              <span>
                {t("Atualização")}{" "}
                <strong>
                  {screen?.refreshHz ? `${screen.refreshHz} Hz` : "-"}
                </strong>
              </span>
              <span>
                {t("Profundidade")}{" "}
                <strong>
                  {screen?.bitsPerPel
                    ? t("{bits} bits", { bits: screen.bitsPerPel })
                    : "-"}
                </strong>
              </span>
              <span>
                {t("Adaptador")}{" "}
                <strong>{screen?.gpu || profile?.gpuName || "-"}</strong>
              </span>
            </div>
          </div>

          <div className="module-tip">
            <Eye size={15} />
            <span>
              {profile?.vendor === "amd" ? (
                <>
                  {t(
                    "Na AMD as configurações do driver ficam num blob fechado do Adrenalin: escrever nele pode quebrar a saída de vídeo. Por isso o painel mostra o plano recomendado, na ordem, em vez de fingir que aplicou. Cada mudança é sua e pode ser desfeita no próprio Adrenalin."
                  )}
                </>
              ) : profile?.vendor === "intel" ? (
                <>
                  {t(
                    "Placa Intel não tem um painel 3D automático equivalente ao da NVIDIA. O plano de FPS fica no Centro de Controladores Intel, que muda de nome conforme a geração da placa."
                  )}
                </>
              ) : (
                <>
                  {t(
                    "Em placa NVIDIA o painel grava as seis chaves de desempenho direto no driver - é o mesmo lugar onde o Painel de Controle NVIDIA guarda, então você pode conferir lá depois. O valor anterior fica guardado e o Desfazer devolve exatamente o que estava. Em AMD não existe API pública segura, por isso o painel mostra o caminho em vez de escrever no registro do driver."
                  )}
                </>
              )}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
