import {
  AlertTriangle,
  Check,
  ChevronRight,
  Loader,
  Square,
  Undo2,
  Zap,
} from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import PanelConfirm from "@/components/PanelConfirm";
import { AdminRunHint } from "@/components/AdminRunNotice";
import { CLEANUP_GROUPS, peekProfile, readProfile } from "@/lib/native";
import { undoOptimizations } from "@/lib/desktopExecutor";
import { optimizationManifest } from "@/data/optimizationManifest";
import {
  AUTO_CLEAN,
  appendOptimizeLine,
  bulkIdsFor,
  cancelOptimize,
  checkHealth,
  getOptimizeSnapshot,
  setOptimizeNotifier,
  startOptimize,
  subscribeOptimize,
} from "./optimizeRun";
import HealthCard from "./HealthCard";
import { translateBackend } from "@/i18n/backend";
import { useI18n, type TranslationParams } from "@/i18n/core";

type Translate = (text: string, params?: TranslationParams) => string;

function buildBlueprint(count: number, t: Translate) {
  return [
    {
      key: "scan",
      label: t("Ler o PC"),
      detail: t("Processador, vídeo, memória e disco"),
    },
    {
      key: "gpu",
      label: t("Ajustar o painel da placa"),
      detail: t(
        "NVIDIA aplica sozinho; AMD e Intel recebem os ajustes de GPU do Windows"
      ),
    },
    {
      key: "clean",
      label: t("Limpar temporários"),
      detail: t("Só o que é descartável do seu usuário"),
    },
    {
      key: "services",
      label: t("Acender serviços parados"),
      detail: t("Executa como administrador uma vez"),
    },
    {
      key: "optimize",
      label: t("Aplicar {count} ajustes aprovados", { count }),
      detail: t("Executa como administrador, com backup antes"),
    },
    {
      key: "fivem",
      label: t("Medir cache do FiveM"),
      detail: t("Mostra o tamanho, não apaga"),
    },
  ];
}

export default function OptimizeAll({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const { t, lang } = useI18n();
  const snapshot = useSyncExternalStore(subscribeOptimize, getOptimizeSnapshot);
  const state = snapshot.steps;
  const lines = snapshot.lines;
  const running = snapshot.running;
  const done = snapshot.done;
  const stopped = snapshot.stopped;
  const backupDir = snapshot.backupDir;
  const [undoBusy, setUndoBusy] = useState(false);
  const [confirm, setConfirm] = useState<"run" | "undo" | null>(null);
  // A placa decide se os dois .reg só de NVIDIA entram na contagem e na rodada.
  const [vendor, setVendor] = useState<string | undefined>(
    () => peekProfile()?.vendor
  );

  useEffect(() => {
    setOptimizeNotifier(onNotify);
  }, [onNotify]);

  useEffect(() => {
    void readProfile()
      .then(status => setVendor(status.vendor))
      .catch(() => undefined);
  }, []);

  const idsCount = bulkIdsFor(vendor).length;
  const blueprint = buildBlueprint(idsCount, t);

  const finishedCount = blueprint.filter(
    step => state[step.key] === "done"
  ).length;
  const skippedCount = blueprint.filter(
    step => state[step.key] === "skip"
  ).length;
  const settledCount = blueprint.filter(step => {
    const current = state[step.key] ?? "wait";
    return current === "done" || current === "skip" || current === "stop";
  }).length;
  const currentStep = blueprint.find(step => state[step.key] === "run");
  const progress = done
    ? 100
    : Math.min(
        99,
        Math.round(
          ((settledCount + (currentStep ? 0.5 : 0)) / blueprint.length) * 100
        )
      );

  const run = () => {
    void startOptimize();
  };

  const undo = async () => {
    if (!backupDir || undoBusy) return;
    setUndoBusy(true);
    try {
      const restored = await undoOptimizations(backupDir);
      if (restored > 0) {
        toast.success(t("Backup reimportado"), {
          description: t(
            "{restored} chave(s) de registro voltaram ao estado anterior.",
            { restored }
          ),
        });
        appendOptimizeLine(
          t("Desfazer: {restored} chave(s) reimportadas de {dir}.", {
            restored,
            dir: backupDir,
          })
        );
        onNotify(
          t("Otimizações desfeitas"),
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
    <section className="client-card optimize-all">
      <div className="optimize-all-top">
        <div className="optimization-module-icon">
          <Zap size={21} />
        </div>
        <div>
          <div className="client-kicker">{t("UMA PASSADA SÓ")}</div>
          <h2>{t("Otimiza tudo")}</h2>
          <p>
            {t(
              "Diagnóstico, painel da placa, temporários, serviços e os {count} ajustes revisados em sequência.",
              { count: idsCount }
            )}
          </p>
        </div>
        {running ? (
          <div
            className="optimize-all-running"
            role="group"
            aria-label={t("Otimização em andamento")}
          >
            <div
              className="optimize-all-progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-label={t("Progresso da otimização")}
            >
              <div className="optimize-all-progress-label">
                <span>{currentStep ? currentStep.label : t("Finalizando")}</span>
                <strong>{progress}%</strong>
              </div>
              <div className="optimize-all-progress-track">
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>
            <button
              type="button"
              className="optimize-all-stop"
              onClick={() => cancelOptimize()}
            >
              <Square size={11} fill="currentColor" /> {t("Parar")}
            </button>
          </div>
        ) : (
          <button
            className="optimize-all-run"
            onClick={() => setConfirm("run")}
          >
            <ChevronRight size={17} />{" "}
            {done ? t("Rodar de novo") : t("Rodar agora")}
          </button>
        )}
      </div>

      {stopped && !running && (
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
                "{finished} de {total} etapas concluídas antes de você parar.",
                {
                  finished: finishedCount,
                  total: blueprint.length,
                }
              )}
            </small>
          </div>
        </div>
      )}

      {done && (
        <div className="optimize-all-done" role="status" aria-live="polite">
          <span className="optimize-all-done-mark">
            <Check size={18} />
          </span>
          <div>
            <strong>{t("Otimização completa")}</strong>
            <small>
              {t(
                "{finished} de {total} etapas concluídas{skipped}. O relatório da rodada está logo abaixo.",
                {
                  finished: finishedCount,
                  total: blueprint.length,
                  skipped: skippedCount
                    ? ` · ${t("{count} sem ação neste PC", { count: skippedCount })}`
                    : "",
                }
              )}
            </small>
          </div>
        </div>
      )}

      <div className="optimize-all-steps">
        {blueprint.map(step => {
          const current = state[step.key] ?? "wait";
          return (
            <div className={`optimize-step ${current}`} key={step.key}>
              <span className="optimize-step-mark">
                {current === "done" ? (
                  <Check size={13} />
                ) : current === "skip" ? (
                  <AlertTriangle size={13} />
                ) : current === "run" ? (
                  <Loader className="spin" size={13} />
                ) : null}
              </span>
              <span className="optimize-step-text">
                <strong>{step.label}</strong>
                <small>{step.detail}</small>
              </span>
            </div>
          );
        })}
      </div>

      <HealthCard
        health={snapshot.health}
        running={running}
        onCheck={() => void checkHealth()}
      />

      {lines.length > 0 && (
        <ul className="optimize-all-report">
          {lines.map((line, index) => (
            <li key={`${index}-${line}`}>{line}</li>
          ))}
        </ul>
      )}
      {backupDir && (
        <div className="optimize-all-undo">
          <div>
            <strong>{t("Última rodada guardada")}</strong>
            <small>{backupDir}</small>
          </div>
          <button onClick={() => setConfirm("undo")} disabled={undoBusy}>
            {undoBusy ? (
              <Loader className="spin" size={13} />
            ) : (
              <Undo2 size={13} />
            )}{" "}
            {undoBusy ? t("Desfazendo") : t("Desfazer registro")}
          </button>
        </div>
      )}
      {done && (
        <p className="optimize-all-note">
          {t(
            "{groups} grupos de limpeza existem; esta passada usou {used} deles e deixou lixeira e C:\\Windows\\Temp para você decidir na página de limpeza. Os outros {others} arquivos do inventário seguem bloqueados.",
            {
              groups: CLEANUP_GROUPS.length,
              used: AUTO_CLEAN.length,
              others: optimizationManifest.length - idsCount,
            }
          )}
        </p>
      )}

      <PanelConfirm
        open={confirm === "run"}
        kicker={t("UMA PASSADA SÓ")}
        title={t("Deixar o PC no máximo?")}
        description={
          <>
            {t(
              "Vou ler o PC, ajustar o painel da placa, limpar os temporários do seu usuário, reativar os serviços parados, aplicar os {count} ajustes revisados (aparência, input lag, debloat, remoção de IA, svchost por RAM, SSD/HDD e plano de energia) e medir o cache do FiveM. Tudo roda como administrador uma vez, com o seu Sim no Windows.",
              { count: idsCount }
            )}
            <AdminRunHint />
          </>
        }
        points={[
          t(
            "O painel NVIDIA é aplicado sozinho; na AMD o passo a passo do Adrenalin fica na aba Display."
          ),
          t(
            "Agendamento de GPU por hardware e prioridade MMCSS entram em qualquer placa (AMD, NVIDIA ou Intel)."
          ),
          t("Só os temporários do seu usuário são apagados."),
          t("Cada chave de registro é exportada para backup antes de escrever."),
          t(
            "Debloat e remoção de IA rodam uma vez; apps removidos voltam pela Microsoft Store."
          ),
          t(
            "O cache do FiveM é medido, nunca apagado por esta passada."
          ),
        ]}
        footnote={
          <>
            {t(
              "Se algo não entrar, o relatório mostra exatamente o que falhou. O botão"
            )}{" "}
            <strong>{t("Desfazer registro")}</strong>{" "}
            {t("reimporta o backup depois.")}
          </>
        }
        confirmLabel={t("Começar agora")}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          void run();
        }}
      />

      <PanelConfirm
        open={confirm === "undo"}
        tone="undo"
        kicker={t("DESFAZER A ÚLTIMA RODADA")}
        title={t("Voltar o registro ao que era antes?")}
        description={
          <>
            {t("O backup guardado em")} <code>{backupDir}</code>{" "}
            {t(
              "será reimportado. As chaves de registro voltam exatamente ao valor da passada anterior."
            )}
          </>
        }
        points={[
          t("Reimporta cada chave de registro exportada no backup."),
          t(
            "Ajustes que não escrevem registro, como a limpeza de DNS, não voltam sozinhos."
          ),
          t(
            "A limpeza dos arquivos temporários não é desfeita por este botão."
          ),
        ]}
        footnote={t(
          "O NXFPS vai reimportar o backup como administrador. Quando o Windows pedir permissão, clique em Sim."
        )}
        confirmLabel={t("Desfazer agora")}
        cancelLabel={t("Manter como está")}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          void undo();
        }}
      />
    </section>
  );
}
