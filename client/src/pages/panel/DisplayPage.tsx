import {
  Check,
  Contrast,
  Droplet,
  Eye,
  MonitorSmartphone,
  RotateCcw,
  Sun,
  Thermometer,
} from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { toast } from "sonner";
import {
  applyDisplayCurve,
  applyVibrance,
  nativeAvailable,
  peekDisplayInfo,
  peekVibrance,
  readDisplayInfo,
  readVibrance,
  restoreDisplayCurve,
  type VibranceStatus,
} from "@/lib/native";
import type { DisplayCurve, DisplayInfo } from "@/lib/native";

const neutral: DisplayCurve = {
  brightness: 0,
  contrast: 0,
  temperature: 0,
  gamma: 0,
  saturation: 0,
};

const presets: { name: string; curve: DisplayCurve; hint: string }[] = [
  { name: "Padrão", curve: neutral, hint: "Como o Windows entregou" },
  {
    name: "Vibrante",
    curve: {
      brightness: 6,
      contrast: 26,
      temperature: 2,
      gamma: -8,
      saturation: 76,
    },
    hint: "Cores mais vivas para ranqueada",
  },
  {
    name: "Competitivo",
    curve: {
      brightness: 14,
      contrast: 40,
      temperature: -8,
      gamma: -16,
      saturation: 100,
    },
    hint: "Enemigo visível em ambiente escuro",
  },
  {
    name: "Cinema",
    curve: {
      brightness: -6,
      contrast: 18,
      temperature: 26,
      gamma: 8,
      saturation: 20,
    },
    hint: "Quente e confortável",
  },
  {
    name: "FiveM Night",
    curve: {
      brightness: 12,
      contrast: 24,
      temperature: -14,
      gamma: -6,
      saturation: 60,
    },
    hint: "Ruas escuras de Los Santos",
  },
];

const controls: {
  key: keyof DisplayCurve;
  label: string;
  icon: typeof Sun;
  detail: string;
}[] = [
  {
    key: "brightness",
    label: "Brilho",
    icon: Sun,
    detail: "Sobe ou desce toda a curva de luz",
  },
  {
    key: "contrast",
    label: "Contraste",
    icon: Contrast,
    detail: "Afasta as cores do cinza",
  },
  {
    key: "temperature",
    label: "Temperatura",
    icon: Thermometer,
    detail: "Negativo é frio, positivo é quente",
  },
  {
    key: "gamma",
    label: "Gama",
    icon: Eye,
    detail: "Peso das sombras e meios-tons",
  },
];

// A curva interna vai de -100 (cinza) a +100 (cor máxima) e 0 é a entrega do Windows. Na tela
// mostramos em porcentagem de 0 a 200, com 100 % = "como está", que é como todo app de GPU faz.
const saturationToPercent = (value: number) => 100 + value;
const percentToSaturation = (percent: number) =>
  Math.min(200, Math.max(0, percent)) - 100;

// O Digital Vibrance da NVIDIA — o ajuste que o VibranceGUI mexe — vai de 0 a 100, e 50 é a
// entrega padrão do driver. A escala da tela cai em cima dela sem truque nenhum: 100 % vira 50,
// 200 % vira o máximo da placa.
const saturationToVibrance = (value: number) =>
  Math.round(Math.min(100, Math.max(0, 50 + value / 2)));
const vibranceToSaturation = (percent: number) =>
  Math.round(Math.min(100, Math.max(-100, (percent - 50) * 2)));
const VIBRANCE_NEUTRAL = 50;

export default function DisplayPage({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const [screen, setScreen] = useState<DisplayInfo | null>(peekDisplayInfo);
  const [vibrance, setVibrance] = useState<VibranceStatus | null>(peekVibrance);
  const [curve, setCurve] = useState<DisplayCurve>(neutral);
  const [applied, setApplied] = useState<DisplayCurve>(neutral);
  const [preset, setPreset] = useState("Padrão");
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | null>(null);
  const touched = useRef(false);

  useEffect(() => {
    void readDisplayInfo()
      .then(setScreen)
      .catch(() => undefined);
    // Mostrar 100 % com o VibranceGUI no máximo seria mentira na primeira tela: o slider começa
    // no valor que o driver devolve, e só para de escutar o driver depois da primeira mexida.
    void readVibrance().then(status => {
      setVibrance(status);
      if (!status.available || touched.current) return;
      const value = vibranceToSaturation(status.percent);
      setCurve(current => ({ ...current, saturation: value }));
      setApplied(current => ({ ...current, saturation: value }));
      setPreset(value === 0 ? "Padrão" : "Personalizado");
    });
  }, []);

  const usesVibrance = Boolean(vibrance?.available);

  // Aplica 450 ms depois da última mexida: mover o slider não pode disparar 60 chamadas GDI.
  const schedule = (next: DisplayCurve, name = "Personalizado") => {
    touched.current = true;
    setCurve(next);
    setPreset(name);
    if (!nativeAvailable) return;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      // Com Digital Vibrance ligado, a curva de cor tem que deixar a saturação em paz: as duas
      // camadas no mesmo valor estouram a cor e o slider passa a mentir sobre o que está ativo.
      const apply = usesVibrance
        ? applyDisplayCurve({ ...next, saturation: 0 }).then(() =>
            applyVibrance(saturationToVibrance(next.saturation))
          )
        : applyDisplayCurve(next).then(() => undefined);
      void apply
        .then(status => {
          if (status) setVibrance(status);
          setApplied(next);
        })
        .catch((error: unknown) =>
          toast.error("O driver não aceitou a curva", {
            description: error instanceof Error ? error.message : undefined,
          })
        );
    }, 450);
  };

  const restore = async () => {
    setBusy(true);
    touched.current = true;
    try {
      if (nativeAvailable) {
        await restoreDisplayCurve();
        if (usesVibrance) setVibrance(await applyVibrance(VIBRANCE_NEUTRAL));
      }
      setCurve(neutral);
      setApplied(neutral);
      setPreset("Padrão");
      toast.success("Imagem restaurada");
      onNotify(
        "Display restaurado",
        "A curva de cor e o Digital Vibrance voltaram ao padrão."
      );
    } catch (error) {
      toast.error("Não deu para restaurar", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const pending = JSON.stringify(curve) !== JSON.stringify(applied);

  return (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">COR E IMAGEM</div>
          <h1>
            Display<span>.</span>
          </h1>
          <p>
            Ajuste a curva de cor do adaptador de vídeo. Vale para todos os
            jogos, inclusive FiveM.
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
              <div className="client-kicker">CURVA DE COR</div>
              <h2>Controles</h2>
            </div>
            <MonitorSmartphone size={17} />
          </div>
          <div className="display-controls">
            <div
              className={`display-saturate${curve.saturation ? " moved" : ""}`}
            >
              <div className="display-saturate-top">
                <span>
                  <Droplet size={14} /> Saturação
                  {usesVibrance && (
                    <em className="display-vibrance-tag">
                      Digital Vibrance NVIDIA
                    </em>
                  )}
                </span>
                <span className="display-stepper">
                  <button
                    type="button"
                    aria-label="Diminuir saturação"
                    onClick={() =>
                      schedule({
                        ...curve,
                        saturation: percentToSaturation(
                          saturationToPercent(curve.saturation) - 5
                        ),
                      })
                    }
                  >
                    &minus;
                  </button>
                  <strong>{saturationToPercent(curve.saturation)} %</strong>
                  <button
                    type="button"
                    aria-label="Aumentar saturação"
                    onClick={() =>
                      schedule({
                        ...curve,
                        saturation: percentToSaturation(
                          saturationToPercent(curve.saturation) + 5
                        ),
                      })
                    }
                  >
                    +
                  </button>
                </span>
              </div>
              <div className="display-saturate-track">
                <i
                  style={{
                    width: `${saturationToPercent(curve.saturation) / 2}%`,
                  }}
                />
              </div>
              <small>
                {usesVibrance
                  ? "Digital Vibrance da placa de vídeo, o mesmo ajuste do Painel de Controle NVIDIA e do VibranceGUI. 100 % é o padrão do driver, 200 % é o máximo."
                  : "100 % é a cor do Windows. Abaixo de 100 empalhece, 0 é preto e branco."}
              </small>
            </div>
            {controls.map(control => {
              const value = curve[control.key];
              return (
                <label
                  className={`display-slider${value ? " moved" : ""}`}
                  key={control.key}
                >
                  <span className="display-slider-top">
                    <span>
                      <control.icon size={14} /> {control.label}
                    </span>
                    <strong>{value > 0 ? `+${value}` : value}</strong>
                  </span>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={value}
                    style={
                      {
                        "--a": `${Math.min(50, (value + 100) / 2)}%`,
                        "--b": `${Math.max(50, (value + 100) / 2)}%`,
                      } as CSSProperties
                    }
                    onChange={event =>
                      schedule({
                        ...curve,
                        [control.key]: Number(event.target.value),
                      })
                    }
                  />
                  <small>{control.detail}</small>
                </label>
              );
            })}
          </div>
          <div className="display-actions">
            <button
              className="display-restore"
              onClick={() => void restore()}
              disabled={busy}
            >
              <RotateCcw size={14} /> Restaurar padrão
            </button>
            <span className={`display-state${pending ? " pending" : ""}`}>
              <i />{" "}
              {!nativeAvailable
                ? "Preview web: sem efeito real"
                : pending
                  ? "Aplicando na tela…"
                  : "Aplicado na tela"}
            </span>
          </div>
        </div>

        <div className="display-side">
          <div className="client-card display-presets">
            <div className="client-kicker">PRESETS</div>
            {presets.map(item => (
              <button
                key={item.name}
                className={preset === item.name ? "active" : ""}
                onClick={() => schedule(item.curve, item.name)}
              >
                <span>
                  <strong>{item.name}</strong>
                  <small>{item.hint}</small>
                </span>
                {preset === item.name && <Check size={15} />}
              </button>
            ))}
          </div>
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
                Adaptador <strong>{screen?.gpu || "—"}</strong>
              </span>
            </div>
          </div>
          <div className="module-tip">
            <Eye size={15} />
            <span>
              {usesVibrance
                ? "A Saturação grava direto no Digital Vibrance do driver NVIDIA — o mesmo caminho do VibranceGUI, só que dentro do painel, sem instalar mais nada. Brilho, contraste, temperatura e gama passam pela tabela gamma do Windows. Tudo volta ao padrão no botão Restaurar."
                : "Ajuste feito pela tabela gamma do Windows: funciona em NVIDIA, AMD e Intel, vale para todos os jogos e é 100% reversível no botão Restaurar. Esta placa não expõe Digital Vibrance, então a Saturação usa a curva de cor. Se você não notar diferença ao mexer nela, é o driver de vídeo quem está recusando a curva — avise o suporte."}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
