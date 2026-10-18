import { Activity, AlertTriangle, Check, Cpu, Gauge, HardDrive, RefreshCw, Sparkles, Stethoscope } from "lucide-react";
import { useEffect, useState } from "react";
import { formatBytes, formatUptime, nativeAvailable, readLiveUsage, readSystemInfo } from "@/lib/native";
import type { LiveUsage, SystemInfo } from "@/lib/native";

const steps = [
  "Lendo o processador",
  "Consultando a placa de vídeo",
  "Medindo memória e disco",
  "Calculando o índice NXFPS",
];

function Ring({ value, label, detail }: { value: number; label: string; detail: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="usage-ring-wrap">
      <div className="usage-ring" style={{ background: `conic-gradient(#f5f5f5 ${clamped * 3.6}deg, #2a2a2a 0)` }}>
        <div><strong>{clamped}%</strong></div>
      </div>
      <span>{label}</span>
      <small>{detail}</small>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return <span>{label} <strong>{value || "—"}</strong></span>;
}

export default function PcInfoPage({ onNotify }: { onNotify: (title: string, body: string) => void }) {
  const [info, setInfo] = useState<SystemInfo | null>(null);
  const [usage, setUsage] = useState<LiveUsage | null>(null);
  const [step, setStep] = useState(-1);
  const [analyzing, setAnalyzing] = useState(false);

  const load = async (withSteps: boolean) => {
    if (withSteps) {
      setAnalyzing(true);
      setStep(0);
    }
    const nextInfo = await readSystemInfo().catch(() => null);
    const nextUsage = await readLiveUsage().catch(() => null);
    if (withSteps) {
      for (let index = 1; index < steps.length; index += 1) {
        setStep(index);
        await new Promise((resolve) => window.setTimeout(resolve, 260));
      }
    }
    setInfo(nextInfo);
    setUsage(nextUsage);
    setStep(-1);
    setAnalyzing(false);
    if (nextInfo) {
      onNotify("Análise concluída", `${nextInfo.cpuName} · ${Math.round(nextInfo.ramTotalMb / 1024)} GB de RAM`);
    }
  };

  useEffect(() => {
    void load(false);
    // Recarrega o uso ao vivo para os anéis não ficarem congelados.
    const timer = window.setInterval(() => {
      if (!document.hidden) void readLiveUsage().then(setUsage).catch(() => undefined);
    }, 4000);
    return () => window.clearInterval(timer);
  }, []);

  const diskUsedPercent = info && info.diskTotalMb > 0 ? ((info.diskTotalMb - info.diskFreeMb) / info.diskTotalMb) * 100 : 0;
  const score = (() => {
    if (!info) return 0;
    let value = 100;
    if (diskUsedPercent > 85) value -= 18;
    else if (diskUsedPercent > 70) value -= 8;
    if (usage && usage.ramPercent > 85) value -= 16;
    else if (usage && usage.ramPercent > 65) value -= 6;
    if (usage && usage.cpuPercent > 60) value -= 12;
    if (info.uptimeSeconds > 3 * 86400) value -= 8;
    if (info.ramTotalMb < 8192) value -= 10;
    if (info.gpuVramMb > 0 && info.gpuVramMb < 2048) value -= 8;
    return Math.max(35, Math.min(100, Math.round(value)));
  })();

  const advice = (() => {
    if (!info) return [];
    const list: { tone: "ok" | "warn"; text: string }[] = [];
    if (diskUsedPercent > 85) list.push({ tone: "warn", text: `Sobram ${formatBytes(info.diskFreeMb * 1024 * 1024)} no disco C:. Use Limpeza de Temporários.` });
    else list.push({ tone: "ok", text: `Disco com ${formatBytes(info.diskFreeMb * 1024 * 1024)} livres.` });
    if (info.ramTotalMb < 8192) list.push({ tone: "warn", text: "Menos de 8 GB de RAM: feche navegador e overlays antes de jogar." });
    else list.push({ tone: "ok", text: `${Math.round(info.ramTotalMb / 1024)} GB de RAM${info.ramSpeedMhz ? ` a ${info.ramSpeedMhz} MHz` : ""}.` });
    if (info.uptimeSeconds > 3 * 86400) list.push({ tone: "warn", text: `Ligado há ${formatUptime(info.uptimeSeconds)}. Reiniciar libera memória e drivers.` });
    if (usage && usage.cpuPercent > 60) list.push({ tone: "warn", text: `CPU em ${usage.cpuPercent.toFixed(0)}% fora de jogo — algo está rodando em segundo plano.` });
    if (info.gpuVramMb > 0 && info.gpuVramMb < 2048) list.push({ tone: "warn", text: "VRAM baixa: reduza textura e resolução no FiveM." });
    if (usage && usage.ramPercent > 85) list.push({ tone: "warn", text: `RAM em ${usage.ramPercent.toFixed(0)}%: feche programas pesados.` });
    if (list.every((item) => item.tone === "ok")) list.push({ tone: "ok", text: "Nada crítico. O PC está pronto para receber as otimizações." });
    return list;
  })();

  const ramGb = info ? Math.max(1, Math.round(info.ramTotalMb / 1024)) : 0;

  return (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">DIAGNÓSTICO DO DISPOSITIVO</div>
          <h1>Análise do PC<span>.</span></h1>
          <p>{nativeAvailable ? "Lido direto do Windows deste computador, sem enviar nada para fora." : "Preview web: os valores abaixo são de demonstração."}</p>
        </div>
        <button className="analysis-run" onClick={() => void load(true)} disabled={analyzing}>
          <RefreshCw className={analyzing ? "spin" : undefined} size={15} /> {analyzing ? "Analisando" : "Analisar agora"}
        </button>
      </section>

      <section className="analysis-hero client-card">
        <div className="analysis-score">
          <div className="analysis-dial" style={{ background: `conic-gradient(#f5f5f5 ${score * 3.6}deg, #232323 0)` }}>
            <div><strong>{score}</strong><small>ÍNDICE NXFPS</small></div>
          </div>
        </div>
        <div className="analysis-summary">
          <div className="client-kicker">{step >= 0 ? "ANALISANDO" : "RESULTADO"}</div>
          <h2>{step >= 0 ? steps[step] : score >= 85 ? "Sistema em ótimo estado" : score >= 65 ? "Sistema saudável, com ajustes a fazer" : "Precisa de atenção"}</h2>
          {step < 0 && (
            <ul className="analysis-advice">
              {advice.map((item) => (
                <li key={item.text} className={item.tone}>
                  {item.tone === "ok" ? <Check size={13} /> : <AlertTriangle size={13} />} {item.text}
                </li>
              ))}
            </ul>
          )}
          {step >= 0 && <div className="analysis-steps">{steps.map((label, index) => <span key={label} className={index <= step ? "done" : ""}>{label}</span>)}</div>}
        </div>
      </section>

      <section className="client-card usage-card">
        <div className="client-card-header">
          <div><div className="client-kicker">USO AO VIVO</div><h2>Recursos agora</h2></div>
          <Activity size={17} />
        </div>
        <div className="usage-rings">
          <Ring value={usage?.cpuPercent ?? 0} label="CPU" detail={info ? `${info.cpuCores}C / ${info.cpuThreads}T` : "—"} />
          <Ring value={usage?.ramPercent ?? 0} label="RAM" detail={usage ? `${formatBytes(usage.ramUsedMb * 1024 * 1024)} / ${ramGb} GB` : "—"} />
          <Ring value={diskUsedPercent} label="Disco C:" detail={info ? `${formatBytes(info.diskFreeMb * 1024 * 1024)} livres` : "—"} />
          <Ring value={info ? Math.min(100, (info.uptimeSeconds / (86400 * 3)) * 100) : 0} label="Ligado há" detail={formatUptime(info?.uptimeSeconds)} />
        </div>
      </section>

      <section className="info-grid">
        <div className="client-card info-card">
          <div className="info-card-title"><Cpu size={18} /><strong>Processador</strong></div>
          <h2>{info?.cpuName ?? "Lendo…"}</h2>
          <div className="info-lines">
            <Spec label="Núcleos / threads" value={info ? `${info.cpuCores} / ${info.cpuThreads}` : "—"} />
            <Spec label="Frequência base" value={info ? `${(info.cpuMaxMhz / 1000).toFixed(2).replace(".", ",")} GHz` : "—"} />
            <Spec label="Uso atual" value={usage ? `${usage.cpuPercent.toFixed(0)}%` : "—"} />
          </div>
        </div>
        <div className="client-card info-card">
          <div className="info-card-title"><Sparkles size={18} /><strong>Placa de vídeo</strong></div>
          <h2>{info?.gpuName ?? "Lendo…"}</h2>
          <div className="info-lines">
            <Spec label="Memória dedicada" value={info?.gpuVramMb ? formatBytes(info.gpuVramMb * 1024 * 1024) : "não informada"} />
            <Spec label="Driver" value={info?.gpuDriver ?? "—"} />
            <Spec label="Fabricante" value={info?.gpuVendor ?? "—"} />
          </div>
        </div>
        <div className="client-card info-card">
          <div className="info-card-title"><HardDrive size={18} /><strong>Memória e armazenamento</strong></div>
          <h2>{ramGb ? `${ramGb} GB RAM` : "Lendo…"}</h2>
          <div className="info-lines">
            <Spec label="Pentes / velocidade" value={info ? `${info.ramModules || "?"} · ${info.ramSpeedMhz ? `${info.ramSpeedMhz} MHz` : "—"}` : "—"} />
            <Spec label="Disco C:" value={info ? `${formatBytes(info.diskFreeMb * 1024 * 1024)} livres de ${formatBytes(info.diskTotalMb * 1024 * 1024)}` : "—"} />
            <Spec label="Total do PC" value={info ? formatBytes(info.diskTotalAllMb * 1024 * 1024) : "—"} />
          </div>
        </div>
        <div className="client-card info-card">
          <div className="info-card-title"><Gauge size={18} /><strong>Sistema e equipamento</strong></div>
          <h2>{info?.osName ?? "Lendo…"}</h2>
          <div className="info-lines">
            <Spec label="Versão / build" value={info ? `${info.osVersion || "?"} · ${info.osBuild || "?"}` : "—"} />
            <Spec label="Arquitetura" value={info?.osArch ?? "—"} />
            <Spec label="Máquina / BIOS" value={info ? `${info.manufacturer || info.model || "—"} ${info.biosVersion ? `· ${info.biosVersion}` : ""}` : "—"} />
          </div>
        </div>
      </section>

      <div className="module-tip"><Stethoscope size={15} /><span>{nativeAvailable ? "A leitura usa WMI do Windows e chamadas do sistema. Nada é alterado nesta tela." : "No aplicativo Windows esta tela mostra os dados reais do seu PC."}</span></div>
    </div>
  );
}
