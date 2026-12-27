import { Activity } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import {
  formatBytes,
  peekGpuStatus,
  readGpuStatus,
  readLiveUsage,
  type GpuStatus,
  type LiveUsage,
  type SystemInfo,
} from "@/lib/native";
import { useI18n } from "@/i18n/core";

/** O varrimento é uma propriedade registrada no CSS: onde o WebView suporta, o anel gira suave. */
function sweep(value: number) {
  return {
    "--sweep": Math.max(0, Math.min(100, Math.round(value))) * 3.6,
  } as CSSProperties;
}

function UsageRing({
  value,
  label,
  detail,
}: {
  value: number;
  label: string;
  detail?: string;
}) {
  return (
    <div className="usage-ring-wrap">
      <div className="usage-ring" style={sweep(value)}>
        <div>
          <strong>{Math.round(value)}%</strong>
        </div>
      </div>
      <span>{label}</span>
      {detail && <small>{detail}</small>}
    </div>
  );
}

/**
 * Os anéis de uso tinham o relógio dentro do ClientPanel: a cada 2 s o estado subia para a raiz e
 * redesenhava o painel inteiro, inclusive a aba aberta. Aqui o relógio mora só neste cartão - o
 * resto da tela fica parado até alguém clicar em algo.
 *
 * `refreshKey` muda quando o botão "Analisar PC" termina, para os anéis lerem na hora em vez de
 * esperar o próximo tique.
 */
export default function UsageRings({
  info,
  refreshKey,
}: {
  info: SystemInfo | null;
  refreshKey: number;
}) {
  const { t } = useI18n();
  const [usage, setUsage] = useState<LiveUsage | null>(null);
  const [gpu, setGpu] = useState<GpuStatus | null>(peekGpuStatus);

  useEffect(() => {
    let alive = true;
    const readUsage = () => {
      if (document.hidden) return;
      void readLiveUsage()
        .then(value => {
          if (alive) setUsage(value);
        })
        .catch(() => undefined);
    };
    // Cada leitura de GPU conversa com o driver (~0,5 s), então pergunta com menos frequência.
    const readGpu = () => {
      if (document.hidden) return;
      void readGpuStatus().then(value => {
        if (alive) setGpu(value);
      });
    };
    readUsage();
    readGpu();
    const usageTimer = window.setInterval(readUsage, 2000);
    const gpuTimer = window.setInterval(readGpu, 4000);
    return () => {
      alive = false;
      window.clearInterval(usageTimer);
      window.clearInterval(gpuTimer);
    };
  }, [refreshKey]);

  return (
    <div className="client-card usage-card">
      <div className="client-card-header">
        <div>
          <div className="client-kicker">{t("USO ATUAL")}</div>
          <h2>{t("Recursos do sistema")}</h2>
        </div>
        <span className="live-pulse">
          <Activity size={17} />
        </span>
      </div>
      <div className="usage-rings">
        <UsageRing
          value={usage?.cpuPercent ?? 0}
          label="CPU"
          detail={info ? `${info.cpuCores}C / ${info.cpuThreads}T` : "-"}
        />
        <UsageRing
          value={usage?.ramPercent ?? 0}
          label="RAM"
          detail={
            usage
              ? `${formatBytes(usage.ramUsedMb * 1024 * 1024)} / ${Math.round(usage.ramTotalMb / 1024)} GB`
              : "-"
          }
        />
        <UsageRing
          value={gpu?.percent ?? 0}
          label="GPU"
          detail={
            gpu && gpu.tempC >= 0
              ? `${Math.round(gpu.tempC)} °C`
              : t("sem leitura")
          }
        />
      </div>
    </div>
  );
}
