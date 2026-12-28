import {
  AlertTriangle,
  Check,
  Loader,
  MousePointer2,
  Square,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import ApplyBar from "@/components/ApplyBar";
import PanelConfirm from "@/components/PanelConfirm";
import { AdminRunHint } from "@/components/AdminRunNotice";
import {
  applyOptimizations,
  cancelOptimizationRun,
  undoOptimizations,
  type OptimizationRun,
} from "@/lib/desktopExecutor";
import { nativeAvailable } from "@/lib/native";
import { useApplyProgress } from "@/lib/useApplyProgress";
import { useI18n } from "@/i18n/core";
import { translateBackend } from "@/i18n/backend";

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
];

const BACKUP_KEY = "nxfps.inputLagBackup";

export default function InputLagPack({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const { t, lang } = useI18n();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [undoBusy, setUndoBusy] = useState(false);
  const [run, setRun] = useState<OptimizationRun | null>(null);
  const [backupDir, setBackupDir] = useState(
    () => window.localStorage.getItem(BACKUP_KEY) ?? ""
  );

  const progress = useApplyProgress(busy);
  const rows = run?.results ?? [];
  const applied = rows.filter(row => row.ok).length;
  const failed = rows.filter(row => !row.ok);
  const stopped = Boolean(run?.stopped);
  const done = Boolean(run) && !run?.canceled && !stopped;

  const apply = async () => {
    setBusy(true);
    setRun(null);
    try {
      const result = await applyOptimizations(INPUT_LAG_IDS);
      setRun(result);
      if (result.canceled) {
        toast.info(t("Nada foi aplicado"), {
          description: t(
            "Você não autorizou o administrador do Windows, então as chaves não foram liberadas."
          ),
        });
        return;
      }
      if (result.backupDir) {
        window.localStorage.setItem(BACKUP_KEY, result.backupDir);
        setBackupDir(result.backupDir);
      }
      const good = result.results.filter(row => row.ok).length;
      if (result.stopped) {
        const detail = t(
          "{finished} de {total} ajustes aplicados antes de você parar.",
          { finished: good, total: INPUT_LAG_IDS.length }
        );
        toast.info(t("Passada interrompida"), { description: detail });
        onNotify(t("Passada interrompida"), detail);
        return;
      }
      toast.success(t("Input lag ajustado"), {
        description: t(
          "{good} de {total} ajustes aplicados{backup}.",
          {
            good,
            total: INPUT_LAG_IDS.length,
            backup: result.backedUp
              ? ` · ${t("{count} chave(s) no backup", { count: result.backedUp })}`
              : "",
          }
        ),
      });
      onNotify(
        t("Input lag ajustado"),
        t("{good} de {total} ajustes de teclado, mouse e USB.", {
          good,
          total: INPUT_LAG_IDS.length,
        })
      );
    } catch (error) {
      toast.error(t("Não deu para aplicar"), {
        description:
          error instanceof Error
            ? translateBackend(error.message, lang, t)
            : t("O executor recusou a rodada antes de rodar."),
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
        toast.success(t("Backup reimportado"), {
          description: t(
            "{restored} chave(s) voltaram ao valor anterior.",
            { restored }
          ),
        });
        onNotify(
          t("Input lag desfeito"),
          t("{restored} chave(s) restauradas.", { restored })
        );
      } else {
        toast.info(t("Nada foi reimportado"), {
          description: t(
            "Você não autorizou o administrador do Windows ou o backup já tinha sido usado."
          ),
        });
      }
    } catch (error) {
      toast.error(t("Não deu para desfazer"), {
        description:
          error instanceof Error
            ? translateBackend(error.message, lang, t)
            : t("A pasta de backup não existe mais neste PC."),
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
          <div className="client-kicker">{t("RESPOSTA IMEDIATA")}</div>
          <h2>{t("Tirar input lag")}</h2>
          <p>
            {t(
              "Teclado, mouse e USB de uma vez: fila do driver, atraso e repetição, aceleração, teclas de acessibilidade e suspensão seletiva."
            )}
          </p>
        </div>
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
          <button
            className="optimize-all-run"
            onClick={() => setConfirm(true)}
            disabled={!nativeAvailable}
          >
            <Check size={16} />{" "}
            {done ? t("Aplicar de novo") : t("Aplicar agora")}
          </button>
        )}
      </div>

      {stopped && run && (
        <div
          className="optimize-all-done optimize-all-stopped"
          role="status"
          aria-live="polite"
        >
          <span className="optimize-all-done-mark">
            <Square size={14} fill="currentColor" />
          </span>
          <div>
            <strong>{t("Passada interrompida")}</strong>
            <small>
              {t(
                "{finished} de {total} ajustes aplicados antes de você parar.",
                { finished: applied, total: INPUT_LAG_IDS.length }
              )}
            </small>
          </div>
        </div>
      )}

      {!nativeAvailable && (
        <p className="optimize-all-note">
          {t(
            "Os {count} ajustes ficam para o aplicativo Windows — no Preview nada é aplicado.",
            { count: INPUT_LAG_IDS.length }
          )}
        </p>
      )}

      {done && (
        <div className="optimize-all-done" role="status" aria-live="polite">
          <span className="optimize-all-done-mark">
            <Check size={18} />
          </span>
          <div>
            <strong>
              {t("{applied} de {total} ajustes aplicados", {
                applied,
                total: INPUT_LAG_IDS.length,
              })}
            </strong>
            <small>
              {failed.length
                ? t(
                    "{count} ficaram de fora — o motivo está na lista abaixo.",
                    { count: failed.length }
                  )
                : t(
                    "Teclado, mouse e USB já estão no modo de resposta rápida."
                  )}
            </small>
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <ul className="optimize-all-report">
          {rows.map(row => (
            <li key={row.id}>
              {row.ok ? <Check size={12} /> : <AlertTriangle size={12} />}{" "}
              <strong>{row.name}</strong>: {translateBackend(row.detail, lang, t)}
            </li>
          ))}
        </ul>
      )}

      {backupDir && (
        <div className="optimize-all-undo">
          <div>
            <strong>{t("Última rodada de input lag guardada")}</strong>
            <small>{backupDir}</small>
          </div>
          <button onClick={() => void undo()} disabled={undoBusy}>
            {undoBusy ? (
              <Loader className="spin" size={13} />
            ) : (
              <Undo2 size={13} />
            )}{" "}
            {undoBusy ? t("Desfazendo") : t("Desfazer registro")}
          </button>
        </div>
      )}

      <PanelConfirm
        open={confirm}
        kicker={t("TIRAR INPUT LAG")}
        title={t("Aplicar os ajustes de resposta agora?")}
        description={
          <>
            {t(
              "Vou aplicar {count} ajustes revisados de teclado, mouse e USB como administrador do Windows. Cada chave de registro é exportada antes de mudar.",
              { count: INPUT_LAG_IDS.length }
            )}
            <AdminRunHint />
          </>
        }
        points={[
          t(
            "Teclado: fila do driver, atraso, repetição e teclas de acessibilidade."
          ),
          t(
            "Mouse: aceleração, fila do driver, hover, sensibilidade e rastreamento."
          ),
          t("USB: suspensão seletiva desligada."),
          t(
            "Nada apaga arquivo: só valores de registro, com backup para desfazer."
          ),
        ]}
        footnote={t(
          "O botão Desfazer registro reimporta o backup desta rodada."
        )}
        confirmLabel={t("Aplicar agora")}
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          void apply();
        }}
      />
    </section>
  );
}
