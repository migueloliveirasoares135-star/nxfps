import {
  CheckCircle2,
  Eraser,
  HardDrive,
  Info,
  RefreshCw,
  Square,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import ApplyBar from "@/components/ApplyBar";
import { cancelOptimizationRun } from "@/lib/desktopExecutor";
import { CLEANUP_GROUPS, formatBytes, measureTempFiles, nativeAvailable, eraseTempFiles } from "@/lib/native";
import type { CleanupGroup } from "@/lib/native";
import { useApplyProgress } from "@/lib/useApplyProgress";
import { translateBackend } from "@/i18n/backend";
import { useI18n } from "@/i18n/core";

// Lixeira e temporários do Windows ficam desmarcados por padrão: o primeiro apaga algo que o
// usuário ainda pode querer recuperar e o segundo pede administrador.
const OFF_BY_DEFAULT = ["recycle-bin", "temp-windows"];

export default function CleanupPage({ onNotify }: { onNotify: (title: string, body: string) => void }) {
  const { t, lang } = useI18n();
  const [groups, setGroups] = useState<CleanupGroup[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(CLEANUP_GROUPS.map((group) => [group.id, !OFF_BY_DEFAULT.includes(group.id)])),
  );
  const [scanning, setScanning] = useState(true);
  const [cleaning, setCleaning] = useState(false);
  // Tamanho liberado antes de o usuário apertar "Parar" (null = sem parada para mostrar).
  const [stoppedFreed, setStoppedFreed] = useState<string | null>(null);
  const progress = useApplyProgress(cleaning);

  const ids = CLEANUP_GROUPS.map((group) => group.id);

  const scan = () => {
    setScanning(true);
    measureTempFiles(ids)
      .then((report) => setGroups(report.groups))
      .catch(() => toast.error(t("Não foi possível medir os temporários")))
      .finally(() => setScanning(false));
  };

  useEffect(scan, []);

  const chosen = ids.filter((id) => selected[id]);
  const total = chosen.reduce((sum, id) => sum + (groups.find((group) => group.id === id)?.bytes ?? 0), 0);

  const clean = async () => {
    if (!chosen.length) return;
    setCleaning(true);
    setStoppedFreed(null);
    try {
      const report = await eraseTempFiles(chosen);
      const freed = report.groups.reduce((sum, group) => sum + group.freedBytes, 0);
      const freedText = formatBytes(freed);
      if (report.stopped) {
        setStoppedFreed(freedText);
        const detail = t(
          "{size} liberados antes de você parar. Os grupos restantes ficaram como estavam.",
          { size: freedText }
        );
        toast.info(t("Limpeza interrompida"), { description: detail });
        onNotify(t("Limpeza interrompida"), detail);
        scan();
        return;
      }
      toast.success(
        freed > 0 ? t("{size} liberados", { size: freedText }) : t("Nada pôde ser apagado"),
        {
          description:
            freed > 0
              ? t("Os arquivos em uso pelo Windows ficaram onde estão.")
              : t("Quase tudo estava em uso agora."),
        }
      );
      onNotify(
        t("Limpeza concluída"),
        t("{size} liberados em {count} grupo(s).", { size: freedText, count: chosen.length })
      );
      scan();
    } catch (error) {
      toast.error(t("A limpeza não rodou"), { description: error instanceof Error ? translateBackend(error.message, lang, t) : undefined });
    } finally {
      setCleaning(false);
    }
  };

  return (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">{t("LIMPEZA")}</div>
          <h1>{t("Arquivos temporários")}<span>.</span></h1>
          <p>{t("Escolha o que limpar. Só apaga arquivos, nunca pastas nem suas configurações.")}</p>
        </div>
        <span className="module-status"><i /> {t("{size} prontos para liberar", { size: formatBytes(total) })}</span>
      </section>

      <section className="client-card cleanup-card">
        <div className="client-card-header">
          <div><div className="client-kicker">{t("OCUPAÇÃO")}</div><h2>{t("{size} em temporários", { size: formatBytes(groups.reduce((sum, group) => sum + group.bytes, 0)) })}</h2><p>{nativeAvailable ? t("Medido agora neste PC.") : t("Preview web: valores de demonstração.")}</p></div>
          <HardDrive size={19} />
        </div>
        <div className="cleanup-list">
          {CLEANUP_GROUPS.map((group) => {
            const data = groups.find((item) => item.id === group.id);
            return (
              <label className={`cleanup-row ${data && !data.present ? "empty" : ""}`} key={group.id}>
                <input type="checkbox" checked={Boolean(selected[group.id])} onChange={() => setSelected((current) => ({ ...current, [group.id]: !current[group.id] }))} />
                <span className="cleanup-info">
                  <strong>{t(group.label)}</strong>
                  <small>{data && !data.present ? t("nada para limpar") : t("{files} arquivos · {size}", { files: data?.files ?? "—", size: formatBytes(data?.bytes) })}</small>
                </span>
                <span className="cleanup-hint">{t(group.hint)}</span>
              </label>
            );
          })}
          {scanning && <div className="services-loading">{t("Medindo as pastas…")}</div>}
        </div>
        <div className="services-footer">
          {cleaning ? (
            <ApplyBar
              label={
                progress.total > 0 && progress.done > 0
                  ? t("Limpando {done} de {total}", {
                      done: progress.done,
                      total: progress.total,
                    })
                  : t("Limpando…")
              }
              percent={progress.percent}
              onStop={() => void cancelOptimizationRun()}
            />
          ) : (
            <button className="services-run" onClick={() => void clean()} disabled={scanning || !chosen.length}>
              <Eraser size={15} /> {t("Limpar {count} grupo(s)", { count: chosen.length })}
            </button>
          )}
          <button className="services-refresh" onClick={scan} disabled={scanning || cleaning}><RefreshCw size={14} /> {t("Medir de novo")}</button>
        </div>
        {stoppedFreed !== null && (
          <div
            className="optimize-all-done optimize-all-stopped cleanup-stopped"
            role="status"
            aria-live="polite"
          >
            <span className="optimize-all-done-mark">
              <Square size={14} fill="currentColor" />
            </span>
            <div>
              <strong>{t("Limpeza interrompida")}</strong>
              <small>
                {t(
                  "{size} liberados antes de você parar. Os grupos restantes ficaram como estavam.",
                  { size: stoppedFreed }
                )}
              </small>
            </div>
          </div>
        )}
      </section>

      <div className="module-tip"><Info size={15} /><span>{t("Arquivos em uso pelo Windows ou pelo jogo não são apagados — por isso a limpeza pode liberar menos do que a medição mostrou. A lixeira só esvazia se você marcar a opção dela.")}</span></div>
      {groups.some((group) => group.freedBytes > 0) && (
        <div className="module-tip cleanup-last"><CheckCircle2 size={15} /><span>{t("Última limpeza liberou {size}.", { size: formatBytes(groups.reduce((sum, group) => sum + group.freedBytes, 0)) })}</span></div>
      )}
    </div>
  );
}
