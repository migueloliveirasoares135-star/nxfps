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

const VIBRANCE_DEFAULT = 50;

export default function DisplayPage({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const [screen, setScreen] = useState(peekDisplayInfo);
  const [vibrance, setVibrance] = useState<VibranceStatus | null>(peekVibrance);
  const [percent, setPercent] = useState(VIBRANCE_DEFAULT);
  const [profile, setProfile] = useState<ProfileStatus | null>(peekProfile);
  const [busy, setBusy] = useState(false);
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
          toast.error("O driver não aceitou o Digital Vibrance", {
            description: error instanceof Error ? error.message : undefined,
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
      const { title, body } = describe(status);
      toast.success(title, { description: body });
      onNotify(title, body);
    } catch (error) {
      toast.error("O driver não deixou aplicar", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">PLACA DE VÍDEO</div>
          <h1>
            Display<span>.</span>
          </h1>
          <p>
            {profile?.vendor === "amd"
              ? "Plano de ajustes do AMD Software: Adrenalin para buscar o máximo de FPS em todos os jogos, inclusive FiveM. O agendamento de GPU e o MMCSS do Windows entram na passada automática."
              : profile?.vendor === "intel"
                ? "Painel de desempenho da placa e ajuste de cor. Em placa Intel o plano 3D automático não existe."
                : "Deixa o painel 3D da placa no máximo desempenho e ajusta o Digital Vibrance. Vale para todos os jogos, inclusive FiveM."}
          </p>
        </div>
        <span className="module-status">
          <i />{" "}
          {screen
            ? `${screen.width}x${screen.height} · ${screen.refreshHz} Hz`
            : "Lendo a tela"}
        </span>
      </section>

      <section className="display-layout">
        <div className="client-card display-card">
          <div className="client-card-header">
            <div>
              <div className="client-kicker">
                {profile?.vendor === "amd"
                  ? "AMD SOFTWARE · ADRENALIN"
                  : profile?.vendor === "intel"
                    ? "PAINEL DA PLACA"
                    : "PAINEL 3D DA PLACA"}
              </div>
              <h2>
                {profile?.vendor === "amd"
                  ? "Plano recomendado"
                  : "Desempenho máximo"}
              </h2>
            </div>
            <Gauge size={17} />
          </div>

          {!profile && (
            <div className="profile-loading">
              <Cpu size={15} />
              <span>Lendo o painel 3D da placa de vídeo…</span>
            </div>
          )}

          {profile && !profile.available && (
            <div className="profile-note">
              <TriangleAlert size={15} />
              <span>{profile.reason}</span>
            </div>
          )}

          {profile?.available && (
            <>
              <div className="profile-progress">
                <div className="profile-progress-track">
                  <i style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                </div>
                <strong>
                  {done} de {total} já em desempenho
                </strong>
              </div>
              <div className="profile-list">
                {profile.items.map(item => (
                  <div className={`profile-row${item.applied ? " ok" : ""}`} key={item.label}>
                    <span className="profile-row-icon">
                      {item.applied ? <Check size={14} /> : <Cpu size={14} />}
                    </span>
                    <span className="profile-row-text">
                      <strong>{item.label}</strong>
                      <small>{item.note}</small>
                    </span>
                    <span className="profile-row-value">
                      <em>{item.current}</em>
                      {!item.applied && <b>{item.wanted}</b>}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {profile?.amdSteps.length ? (
            <>
              <div className="client-kicker">PASSO A PASSO NO ADRENALIN</div>
              <ol className="profile-steps">
                {profile.amdSteps.map((step, index) => (
                  <li key={step}>
                    <span>{index + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
            </>
          ) : null}

          <div className="display-actions">
            <div className="profile-actions">
              {profile?.available && (
                <button
                  className="display-apply"
                  onClick={() =>
                    void run(applyProfile, status => {
                      const some = status.appliedCount === status.items.length;
                      return {
                        title: some
                          ? "Painel 3D no máximo"
                          : "Perfil 3D aplicado em parte",
                        body: some
                          ? `Todas as ${status.items.length} chaves estão em máximo desempenho.`
                          : `${status.appliedCount} de ${status.items.length} chaves entraram no máximo. As outras ficaram como estavam — o driver não aceita escrita nelas.`,
                      };
                    })
                  }
                  disabled={busy}
                >
                  <Gauge size={14} /> Aplicar máximo desempenho
                </button>
              )}
              {profile?.canUndo && (
                <button
                  className="display-restore"
                  onClick={() =>
                    void run(undoProfile, status => ({
                      title: "Perfil 3D desfeito",
                      body: `Cada chave voltou ao valor que estava antes do clique. Continuam no máximo ${status.appliedCount} de ${status.items.length}.`,
                    }))
                  }
                  disabled={busy}
                >
                  <RotateCcw size={14} /> Desfazer
                </button>
              )}
            </div>
            <span className={`display-state${busy ? " pending" : ""}`}>
              <i />{" "}
              {!nativeAvailable
                ? "Preview web: sem acesso ao driver"
                : busy
                  ? "Gravando no painel da placa…"
                  : profile?.available && total > 0 && done === total
                    ? "Já está no máximo"
                    : profile && !profile.available
                      ? profile.vendor === "amd"
                        ? "Ajuste manual no Adrenalin"
                        : "Ajuste manual no painel da placa"
                      : "Pronto para aplicar"}
            </span>
          </div>
        </div>

        <div className="display-side">
          {usesVibrance && (
            <div className="client-card">
              <div className="client-kicker">
                SATURAÇÃO
                <em className="display-vibrance-tag">Digital Vibrance</em>
              </div>
              <div className="display-saturate-top">
                <span>
                  <Droplet size={14} /> Cor
                </span>
                <span className="display-stepper">
                  <button
                    type="button"
                    aria-label="Diminuir saturação"
                    onClick={() => schedule(Math.max(0, percent - 5))}
                  >
                    &minus;
                  </button>
                  <strong>{percent} %</strong>
                  <button
                    type="button"
                    aria-label="Aumentar saturação"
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
                É o mesmo ajuste do Painel de Controle NVIDIA e do VibranceGUI,
                direto no driver. 50 % é a entrega de fábrica.
              </small>
              <button
                className="display-restore"
                onClick={() => schedule(VIBRANCE_DEFAULT)}
              >
                <RotateCcw size={14} /> Voltar ao padrão
              </button>
            </div>
          )}

          <div className="client-card display-screen">
            <div className="client-kicker">MONITOR</div>
            <strong className="display-monitor">
              {screen?.monitor || "Não identificado"}
            </strong>
            <div className="info-lines">
              <span>
                Resolução{" "}
                <strong>
                  {screen ? `${screen.width} x ${screen.height}` : "—"}
                </strong>
              </span>
              <span>
                Atualização{" "}
                <strong>
                  {screen?.refreshHz ? `${screen.refreshHz} Hz` : "—"}
                </strong>
              </span>
              <span>
                Profundidade{" "}
                <strong>
                  {screen?.bitsPerPel ? `${screen.bitsPerPel} bits` : "—"}
                </strong>
              </span>
              <span>
                Adaptador <strong>{screen?.gpu || profile?.gpuName || "—"}</strong>
              </span>
            </div>
          </div>

          <div className="module-tip">
            <Eye size={15} />
            <span>
              {profile?.vendor === "amd" ? (
                <>
                  Na AMD as configurações do driver ficam num blob fechado do
                  Adrenalin: escrever nele pode quebrar a saída de vídeo. Por
                  isso o painel mostra o plano recomendado, na ordem, em vez de
                  fingir que aplicou. Cada mudança é sua e pode ser desfeita no
                  próprio Adrenalin.
                </>
              ) : profile?.vendor === "intel" ? (
                <>
                  Placa Intel não tem um painel 3D automático equivalente ao da
                  NVIDIA. O plano de FPS fica no Centro de Controladores Intel,
                  que muda de nome conforme a geração da placa.
                </>
              ) : (
                <>
                  Em placa NVIDIA o painel grava as seis chaves de desempenho
                  direto no driver — é o mesmo lugar onde o Painel de Controle
                  NVIDIA guarda, então você pode conferir lá depois. O valor
                  anterior fica guardado e o Desfazer devolve exatamente o que
                  estava. Em AMD não existe API pública segura, por isso o
                  painel mostra o caminho em vez de escrever no registro do
                  driver.
                </>
              )}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
