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
  nativeAvailable,
  peekDisplayInfo,
  readDisplayInfo,
  restoreDisplayCurve,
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
      saturation: 38,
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
      saturation: 22,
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
      saturation: 10,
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
      saturation: 30,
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

export default function DisplayPage({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const [screen, setScreen] = useState<DisplayInfo | null>(peekDisplayInfo);
  const [curve, setCurve] = useState<DisplayCurve>(neutral);
  const [applied, setApplied] = useState<DisplayCurve>(neutral);
  const [preset, setPreset] = useState("Padrão");
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    void readDisplayInfo()
      .then(setScreen)
      .catch(() => undefined);
  }, []);

  // Aplica 450 ms depois da última mexida: mover o slider não pode disparar 60 chamadas GDI.
  const schedule = (next: DisplayCurve, name = "Personalizado") => {
    setCurve(next);
    setPreset(name);
    if (!nativeAvailable) return;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void applyDisplayCurve(next)
        .then(() => setApplied(next))
        .catch((error: unknown) =>
          toast.error("O driver não aceitou a curva", {
            description: error instanceof Error ? error.message : undefined,
          })
        );
    }, 450);
  };

  const restore = async () => {
    setBusy(true);
    try {
      if (nativeAvailable) await restoreDisplayCurve();
      setCurve(neutral);
      setApplied(neutral);
      setPreset("Padrão");
      toast.success("Imagem restaurada");
      onNotify(
        "Display restaurado",
        "A curva de cor voltou ao padrão do Windows."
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
                100 % é a cor do Windows. Abaixo de 100 empalhece, 0 é preto e
                branco.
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
              Ajuste feito pela tabela gamma do Windows: funciona em NVIDIA, AMD
              e Intel, vale para todos os jogos e é 100% reversível no botão
              Restaurar. Se você não notar diferença ao mexer na Saturação, é o
              driver de vídeo quem está recusando a curva — avise o suporte.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
