import { Square } from "lucide-react";
import { useI18n } from "@/i18n/core";

/**
 * Barra de progresso + botão "Parar" para qualquer ação que aplica ajustes em lote.
 * Sem `percent` a barra fica indeterminada (ação atômica ou primeiro item ainda rodando).
 * Sem `onStop` só a barra aparece (ação única que não dá para interromper no meio).
 */
export default function ApplyBar({
  label,
  percent,
  onStop,
  compact = false,
}: {
  label: string;
  percent?: number;
  onStop?: () => void;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const known = typeof percent === "number";
  const shown = known ? Math.max(0, Math.min(100, Math.round(percent))) : 0;

  return (
    <div
      className={`optimize-all-running${compact ? " apply-bar-compact" : ""}`}
      role="group"
      aria-label={t("Aplicação em andamento")}
    >
      <div
        className="optimize-all-progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={known ? shown : undefined}
        aria-label={t("Progresso da aplicação")}
      >
        <div className="optimize-all-progress-label">
          <span>{label}</span>
          {known && <strong>{shown}%</strong>}
        </div>
        <div className="optimize-all-progress-track">
          <span
            className={known ? undefined : "indeterminate"}
            style={known ? { width: `${Math.max(4, shown)}%` } : undefined}
          />
        </div>
      </div>
      {onStop && (
        <button type="button" className="optimize-all-stop" onClick={onStop}>
          <Square size={11} fill="currentColor" /> {t("Parar")}
        </button>
      )}
    </div>
  );
}
