import {
  AlertTriangle,
  Check,
  Loader,
  MousePointer2,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import PanelConfirm from "@/components/PanelConfirm";
import {
  applyOptimizations,
  undoOptimizations,
  type OptimizationRun,
} from "@/lib/desktopExecutor";
import { nativeAvailable } from "@/lib/native";

// Ordem de propósito: os arquivos escrevem chaves diferentes, mas quando dois tocam o mesmo
// valor (MouseSpeed, sensibilidade) o que roda depois vence.
export const INPUT_LAG_IDS = [
  "v3-01-reducao-de-latencia-reg",
  "v3-02-otimizacao-do-teclado-reg",
  "v3-03-fila-de-dados-do-teclado-reg",
  "v3-04-desativar-teclas-de-acessibilidade-reg",
  "v3-05-desativar-teclas-de-alternancia-reg",
  "v3-06-desativar-suspensao-seletiva-usb-reg",
  "v3-mouse-optimization-reg",
  "v3-mouse-registry-reg",
  "v3-mouse-tracking-reg",
  "v3-sensitivity-x-y-reg",
  "v3-mouse-flick-ps1",
  "v3-fivem-performance-reg",
];

const BACKUP_KEY = "nxfps.inputLagBackup";

export default function InputLagPack({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [undoBusy, setUndoBusy] = useState(false);
  const [run, setRun] = useState<OptimizationRun | null>(null);
  const [backupDir, setBackupDir] = useState(
    () => window.localStorage.getItem(BACKUP_KEY) ?? ""
  );

  const rows = run?.results ?? [];
  const applied = rows.filter(row => row.ok).length;
  const failed = rows.filter(row => !row.ok);
  const done = Boolean(run) && !run?.canceled;

  const apply = async () => {
    setBusy(true);
    setRun(null);
    try {
      const result = await applyOptimizations(INPUT_LAG_IDS);
      setRun(result);
      if (result.canceled) {
        toast.info("Nada foi aplicado", {
          description:
            "A janela de administração foi fechada antes de o Windows liberar as chaves.",
        });
        return;
      }
      if (result.backupDir) {
        window.localStorage.setItem(BACKUP_KEY, result.backupDir);
        setBackupDir(result.backupDir);
      }
      const good = result.results.filter(row => row.ok).length;
      toast.success("Input lag ajustado", {
        description: `${good} de ${INPUT_LAG_IDS.length} ajustes aplicados${
          result.backedUp ? ` · ${result.backedUp} chave(s) no backup` : ""
        }.`,
      });
      onNotify(
        "Input lag ajustado",
        `${good} de ${INPUT_LAG_IDS.length} ajustes de teclado, mouse e USB.`
      );
    } catch (error) {
      toast.error("Não deu para aplicar", {
        description:
          error instanceof Error
            ? error.message
            : "O executor recusou a rodada antes de rodar.",
      });
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    if (!backupDir || undoBusy) return;
    setUndoBusy(true);
    try {
      const restored = await undoOptimizations(backupDir);
      if (restored > 0) {
        toast.success("Backup reimportado", {
          description: `${restored} chave(s) voltaram ao valor anterior.`,
        });
        onNotify("Input lag desfeito", `${restored} chave(s) restauradas.`);
      } else {
        toast.info("Nada foi reimportado", {
          description:
            "A janela de administração foi fechada ou o backup já tinha sido usado.",
        });
      }
    } catch (error) {
      toast.error("Não deu para desfazer", {
        description:
          error instanceof Error
            ? error.message
            : "A pasta de backup não existe mais neste PC.",
      });
    } finally {
      setUndoBusy(false);
    }
  };

  return (
    <section className="client-card optimize-all input-lag-pack">
      <div className="optimize-all-top">
        <div className="optimization-module-icon">
          <MousePointer2 size={21} />
        </div>
        <div>
          <div className="client-kicker">RESPOSTA IMEDIATA</div>
          <h2>Tirar input lag</h2>
          <p>
            Teclado, mouse e USB de uma vez: fila do driver, atraso e
            repetição, aceleração, teclas de acessibilidade, suspensão seletiva
            e prioridade do FiveM.
          </p>
        </div>
        <button
          className="optimize-all-run"
          onClick={() => setConfirm(true)}
          disabled={busy || !nativeAvailable}
        >
          {busy ? <Loader className="spin" size={16} /> : <Check size={16} />}{" "}
          {busy ? "Aplicando" : done ? "Aplicar de novo" : "Aplicar agora"}
        </button>
      </div>

      {!nativeAvailable && (
        <p className="optimize-all-note">
          Os {INPUT_LAG_IDS.length} ajustes ficam para o aplicativo Windows —
          no Preview nada é aplicado.
        </p>
      )}

      {done && (
        <div className="optimize-all-done" role="status" aria-live="polite">
          <span className="optimize-all-done-mark">
            <Check size={18} />
          </span>
          <div>
            <strong>
              {applied} de {INPUT_LAG_IDS.length} ajustes aplicados
            </strong>
            <small>
              {failed.length
                ? `${failed.length} ficaram de fora — o motivo está na lista abaixo.`
                : "Teclado, mouse, USB e FiveM já estão no modo de resposta rápida."}
            </small>
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <ul className="optimize-all-report">
          {rows.map(row => (
            <li key={row.id}>
              {row.ok ? <Check size={12} /> : <AlertTriangle size={12} />}{" "}
              <strong>{row.name}</strong>: {row.detail}
            </li>
          ))}
        </ul>
      )}

      {backupDir && (
        <div className="optimize-all-undo">
          <div>
            <strong>Última rodada de input lag guardada</strong>
            <small>{backupDir}</small>
          </div>
          <button onClick={() => void undo()} disabled={undoBusy}>
            {undoBusy ? (
              <Loader className="spin" size={13} />
            ) : (
              <Undo2 size={13} />
            )}{" "}
            {undoBusy ? "Desfazendo" : "Desfazer registro"}
          </button>
        </div>
      )}

      <PanelConfirm
        open={confirm}
        kicker="TIRAR INPUT LAG"
        title="Aplicar os ajustes de resposta agora?"
        description={
          <>
            Vou aplicar {INPUT_LAG_IDS.length} ajustes revisados de teclado,
            mouse, USB e FiveM. O Windows pede administração uma vez e cada
            chave de registro é exportada antes de mudar.
          </>
        }
        points={[
          "Teclado: fila do driver, atraso, repetição e teclas de acessibilidade.",
          "Mouse: aceleração, fila do driver, hover, sensibilidade e rastreamento.",
          "USB: suspensão seletiva desligada; o FiveM ganha prioridade e o Game DVR fica desligado.",
          "Nada apaga arquivo: só valores de registro, com backup para desfazer.",
        ]}
        footnote="O botão Desfazer registro reimporta o backup desta rodada."
        confirmLabel="Aplicar agora"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          void apply();
        }}
      />
    </section>
  );
}
