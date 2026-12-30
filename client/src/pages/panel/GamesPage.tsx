import {
  AlertTriangle,
  Check,
  Loader,
  Rocket,
  Square,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import ApplyBar from "@/components/ApplyBar";
import PanelConfirm from "@/components/PanelConfirm";
import { AdminRunHint } from "@/components/AdminRunNotice";
import GameProfiles from "./GameProfiles";
import { optimizationManifest } from "@/data/optimizationManifest";
import {
  applyOptimizations,
  cancelOptimizationRun,
  undoOptimizations,
  type OptimizationRun,
} from "@/lib/desktopExecutor";
import { useApplyProgress } from "@/lib/useApplyProgress";
import { nativeAvailable } from "@/lib/native";
import { translateBackend } from "@/i18n/backend";
import { useI18n } from "@/i18n/core";

const FIVEM_TWEAKS = [
  {
    id: "nxfps-prioridade-alta-fivem-ps1",
    detail:
      "Coloca o processo do FiveM em prioridade alta enquanto o jogo está aberto.",
  },
  {
    id: "v3-fivem-performance-reg",
    detail:
      "Sobe a prioridade do FiveM e desliga o Game DVR; as chaves são exportadas antes.",
  },
] as const;

const fivemOptimizations = FIVEM_TWEAKS.flatMap(tweak => {
  const item = optimizationManifest.find(
    asset => asset.id === tweak.id && asset.approved
  );
  return item ? [{ id: item.id, name: item.name, detail: tweak.detail }] : [];
});

const FIVEM_BACKUP_KEY = "nxfps.fivemBackup";

export default function GamesPage({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const { t, lang } = useI18n();
  const [fivemOptBusy, setFivemOptBusy] = useState(false);
  const fivemProgress = useApplyProgress(fivemOptBusy);
  const [fivemUndoBusy, setFivemUndoBusy] = useState(false);
  const [fivemConfirm, setFivemConfirm] = useState(false);
  const [fivemRun, setFivemRun] = useState<OptimizationRun | null>(null);
  const [fivemBackupDir, setFivemBackupDir] = useState(
    () => window.localStorage.getItem(FIVEM_BACKUP_KEY) ?? ""
  );

  const applyFivemOptimizations = async () => {
    setFivemOptBusy(true);
    setFivemRun(null);
    try {
      const result = await applyOptimizations(
        fivemOptimizations.map(item => item.id)
      );
      setFivemRun(result);
      if (result.canceled) {
        toast.info(t("Nada foi aplicado"), {
          description: t(
            "Você não autorizou o administrador do Windows, então as chaves não foram liberadas."
          ),
        });
        return;
      }
      if (result.backupDir) {
        window.localStorage.setItem(FIVEM_BACKUP_KEY, result.backupDir);
        setFivemBackupDir(result.backupDir);
      }
      const good = result.results.filter(row => row.ok).length;
      if (result.stopped) {
        const detail = t(
          "{finished} de {total} ajustes aplicados antes de você parar.",
          { finished: good, total: fivemOptimizations.length }
        );
        toast.info(t("Passada interrompida"), { description: detail });
        onNotify(t("Passada interrompida"), detail);
        return;
      }
      toast.success(t("Otimizações FiveM aplicadas"), {
        description: t("{good} de {total} ajustes aplicados{backup}.", {
          good,
          total: fivemOptimizations.length,
          backup: result.backedUp
            ? ` · ${t("{count} chave(s) no backup", { count: result.backedUp })}`
            : "",
        }),
      });
      onNotify(
        t("Otimizações FiveM aplicadas"),
        t("{good} de {total} ajustes de prioridade e Game DVR.", {
          good,
          total: fivemOptimizations.length,
        })
      );
    } catch (error) {
      toast.error(t("Não deu para aplicar no FiveM"), {
        description:
          error instanceof Error
            ? translateBackend(error.message, lang, t)
            : t("O executor recusou a rodada antes de rodar."),
      });
    } finally {
      setFivemOptBusy(false);
    }
  };

  const undoFivemOptimizations = async () => {
    if (!fivemBackupDir || fivemUndoBusy) return;
    setFivemUndoBusy(true);
    try {
      const restored = await undoOptimizations(fivemBackupDir);
      if (restored > 0) {
        toast.success(t("Backup do FiveM reimportado"), {
          description: t("{count} chave(s) voltaram ao valor anterior.", {
            count: restored,
          }),
        });
        onNotify(
          t("Otimizações FiveM desfeitas"),
          t("{count} chave(s) restauradas.", { count: restored })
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
      setFivemUndoBusy(false);
    }
  };

  return (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">{t("JOGOS / OTIMIZAÇÃO")}</div>
          <h1>
            {t("Configurar jogos")}
            <span>.</span>
          </h1>
          <p>
            {t(
              "Escolha o jogo e otimize com um clique. O painel aplica só o que importa para cada um."
            )}
          </p>
        </div>
      </section>

      <GameProfiles onNotify={onNotify} />

      <section className="client-card games-optimizations">
        <div className="optimize-all-top">
          <div className="optimization-module-icon">
            <Rocket size={21} />
          </div>
          <div>
            <div className="client-kicker">{t("FIVEM +FPS")}</div>
            <h2>{t("Otimizações do FiveM")}</h2>
            <p>
              {t(
                "Prioridade alta no processo e Game DVR desligado para o FiveM, com backup antes de escrever no registro."
              )}
            </p>
          </div>
          {fivemOptBusy ? (
            <ApplyBar
              label={
                fivemProgress.total > 0 && fivemProgress.done > 0
                  ? t("Aplicando {done} de {total}", {
                      done: fivemProgress.done,
                      total: fivemProgress.total,
                    })
                  : t("Aplicando…")
              }
              percent={fivemProgress.percent}
              onStop={() => void cancelOptimizationRun()}
            />
          ) : (
            <button
              className="optimize-all-run"
              onClick={() => setFivemConfirm(true)}
              disabled={!nativeAvailable}
            >
              <Rocket size={16} /> {t("Aplicar agora")}
            </button>
          )}
        </div>

        {!nativeAvailable && (
          <p className="optimize-all-note">
            {t(
              "Os {count} ajustes do FiveM ficam para o aplicativo Windows — no Preview nada é aplicado.",
              { count: fivemOptimizations.length }
            )}
          </p>
        )}

        {fivemRun?.stopped && (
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
                  {
                    finished: fivemRun.results.filter(row => row.ok).length,
                    total: fivemOptimizations.length,
                  }
                )}
              </small>
            </div>
          </div>
        )}

        <div className="games-opt-list">
          {fivemOptimizations.map(item => (
            <div className="games-opt-item" key={item.id}>
              <Check size={14} />
              <div>
                <strong>{item.name}</strong>
                <small>{t(item.detail)}</small>
              </div>
            </div>
          ))}
        </div>

        {fivemRun && !fivemRun.canceled && !fivemRun.stopped && (
          <div className="optimize-all-done" role="status" aria-live="polite">
            <span className="optimize-all-done-mark">
              <Check size={18} />
            </span>
            <div>
              <strong>
                {t("{applied} de {total} ajustes aplicados", {
                  applied: fivemRun.results.filter(row => row.ok).length,
                  total: fivemRun.results.length,
                })}
              </strong>
              <small>
                {fivemRun.results.some(row => !row.ok)
                  ? t("O motivo de cada falha está na lista abaixo.")
                  : t(
                      "Prioridade do FiveM e Game DVR configurados pelo painel."
                    )}
              </small>
            </div>
          </div>
        )}

        {fivemRun && fivemRun.results.length > 0 && (
          <ul className="optimize-all-report">
            {fivemRun.results.map(row => (
              <li key={row.id}>
                {row.ok ? <Check size={12} /> : <AlertTriangle size={12} />}{" "}
                <strong>{row.name}</strong>:{" "}
                {translateBackend(row.detail, lang, t)}
              </li>
            ))}
          </ul>
        )}

        {fivemBackupDir && (
          <div className="optimize-all-undo">
            <div>
              <strong>{t("Última rodada do FiveM guardada")}</strong>
              <small>{fivemBackupDir}</small>
            </div>
            <button
              onClick={() => void undoFivemOptimizations()}
              disabled={fivemUndoBusy}
            >
              {fivemUndoBusy ? (
                <Loader className="spin" size={13} />
              ) : (
                <Undo2 size={13} />
              )}{" "}
              {fivemUndoBusy ? t("Desfazendo") : t("Desfazer registro")}
            </button>
          </div>
        )}

        <PanelConfirm
          open={fivemConfirm}
          kicker={t("FIVEM +FPS")}
          title={t("Aplicar as otimizações do FiveM agora?")}
          description={
            <>
              {t(
                "Vou aplicar {count} ajustes revisados do FiveM como administrador do Windows uma vez; as chaves de registro são exportadas antes de mudar.",
                { count: fivemOptimizations.length }
              )}
              <AdminRunHint />
            </>
          }
          points={[
            t(
              "Prioridade alta para o processo do FiveM enquanto ele estiver aberto."
            ),
            t("Game DVR desligado e prioridade do FiveM ajustada no registro."),
            t("Nada apaga arquivo nem mexe nos gráficos do jogo."),
            t("O botão Desfazer registro reimporta o backup desta rodada."),
          ]}
          footnote={t(
            "O script de prioridade só tem efeito com o FiveM aberto; o ajuste de registro vale para as próximas vezes."
          )}
          confirmLabel={t("Aplicar agora")}
          onCancel={() => setFivemConfirm(false)}
          onConfirm={() => {
            setFivemConfirm(false);
            void applyFivemOptimizations();
          }}
        />
      </section>
    </div>
  );
}
