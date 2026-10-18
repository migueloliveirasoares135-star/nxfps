import { CheckCircle2, Eraser, HardDrive, Info, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CLEANUP_GROUPS, formatBytes, measureTempFiles, nativeAvailable, eraseTempFiles } from "@/lib/native";
import type { CleanupGroup } from "@/lib/native";

// Lixeira e temporários do Windows ficam desmarcados por padrão: o primeiro apaga algo que o
// usuário ainda pode querer recuperar e o segundo pede administrador.
const OFF_BY_DEFAULT = ["recycle-bin", "temp-windows"];

export default function CleanupPage({ onNotify }: { onNotify: (title: string, body: string) => void }) {
  const [groups, setGroups] = useState<CleanupGroup[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(CLEANUP_GROUPS.map((group) => [group.id, !OFF_BY_DEFAULT.includes(group.id)])),
  );
  const [scanning, setScanning] = useState(true);
  const [cleaning, setCleaning] = useState(false);

  const ids = CLEANUP_GROUPS.map((group) => group.id);

  const scan = () => {
    setScanning(true);
    measureTempFiles(ids)
      .then((report) => setGroups(report.groups))
      .catch(() => toast.error("Não foi possível medir os temporários"))
      .finally(() => setScanning(false));
  };

  useEffect(scan, []);

  const chosen = ids.filter((id) => selected[id]);
  const total = chosen.reduce((sum, id) => sum + (groups.find((group) => group.id === id)?.bytes ?? 0), 0);

  const clean = async () => {
    if (!chosen.length) return;
    setCleaning(true);
    try {
      const report = await eraseTempFiles(chosen);
      const freed = report.groups.reduce((sum, group) => sum + group.freedBytes, 0);
      toast.success(freed > 0 ? `${formatBytes(freed)} liberados` : "Nada pôde ser apagado", {
        description: freed > 0 ? "Os arquivos em uso pelo Windows ficaram onde estão." : "Quase tudo estava em uso agora.",
      });
      onNotify("Limpeza concluída", `${formatBytes(freed)} liberados em ${chosen.length} grupo(s).`);
      scan();
    } catch (error) {
      toast.error("A limpeza não rodou", { description: error instanceof Error ? error.message : undefined });
    } finally {
      setCleaning(false);
    }
  };

  return (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">LIMPEZA</div>
          <h1>Arquivos temporários<span>.</span></h1>
          <p>Escolha o que limpar. Só apaga arquivos, nunca pastas nem suas configurações.</p>
        </div>
        <span className="module-status"><i /> {formatBytes(total)} prontos para liberar</span>
      </section>

      <section className="client-card cleanup-card">
        <div className="client-card-header">
          <div><div className="client-kicker">OCUPAÇÃO</div><h2>{formatBytes(groups.reduce((sum, group) => sum + group.bytes, 0))} em temporários</h2><p>{nativeAvailable ? "Medido agora neste PC." : "Preview web: valores de demonstração."}</p></div>
          <HardDrive size={19} />
        </div>
        <div className="cleanup-list">
          {CLEANUP_GROUPS.map((group) => {
            const data = groups.find((item) => item.id === group.id);
            return (
              <label className={`cleanup-row ${data && !data.present ? "empty" : ""}`} key={group.id}>
                <input type="checkbox" checked={Boolean(selected[group.id])} onChange={() => setSelected((current) => ({ ...current, [group.id]: !current[group.id] }))} />
                <span className="cleanup-info">
                  <strong>{group.label}</strong>
                  <small>{data && !data.present ? "nada para limpar" : `${data?.files ?? "—"} arquivos · ${formatBytes(data?.bytes)}`}</small>
                </span>
                <span className="cleanup-hint">{group.hint}</span>
              </label>
            );
          })}
          {scanning && <div className="services-loading">Medindo as pastas…</div>}
        </div>
        <div className="services-footer">
          <button className="services-run" onClick={() => void clean()} disabled={cleaning || scanning || !chosen.length}>
            <Eraser size={15} /> {cleaning ? "Limpando…" : `Limpar ${chosen.length} grupo(s)`}
          </button>
          <button className="services-refresh" onClick={scan} disabled={scanning || cleaning}><RefreshCw size={14} /> Medir de novo</button>
        </div>
      </section>

      <div className="module-tip"><Info size={15} /><span>Arquivos em uso pelo Windows ou pelo jogo não são apagados — por isso a limpeza pode liberar menos do que a medição mostrou. A lixeira só esvazia se você marcar a opção dela.</span></div>
      {groups.some((group) => group.freedBytes > 0) && (
        <div className="module-tip cleanup-last"><CheckCircle2 size={15} /><span>Última limpeza liberou {formatBytes(groups.reduce((sum, group) => sum + group.freedBytes, 0))}.</span></div>
      )}
    </div>
  );
}
