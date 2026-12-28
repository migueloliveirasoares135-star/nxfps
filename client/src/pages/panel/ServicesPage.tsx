import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Power,
  RefreshCw,
  ShieldCheck,
  Square,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import ApplyBar from "@/components/ApplyBar";
import { cancelOptimizationRun } from "@/lib/desktopExecutor";
import {
  nativeAvailable,
  peekServices,
  readServices,
  repairServices,
} from "@/lib/native";
import type { ServiceRow } from "@/lib/native";
import { useApplyProgress } from "@/lib/useApplyProgress";
import { translateBackend } from "@/i18n/backend";
import { useI18n, type TranslationParams } from "@/i18n/core";

type Translate = (text: string, params?: TranslationParams) => string;

const stateLabel: Record<string, string> = {
  Running: "Executando",
  Stopped: "Parado",
  Absent: "Não existe",
};

function outcome(
  row: ServiceRow,
  t: Translate
): { text: string; tone: string } {
  if (row.result === "seen") {
    if (row.before === "Running")
      return { text: t("Já estava ativo"), tone: "ok" };
    if (row.before === "Absent")
      return {
        text: t("Sem solução: serviço não está no Windows"),
        tone: "off",
      };
    return { text: t("Precisa ser ativado"), tone: "warn" };
  }
  if (row.result === "started")
    return { text: t("Ativado agora"), tone: "ok" };
  if (row.result === "already-running")
    return { text: t("Já estava ativo"), tone: "ok" };
  if (row.result === "absent")
    return {
      text: t("Sem solução: não existe neste Windows"),
      tone: "off",
    };
  return {
    text: t("Sem solução: o Windows recusou a inicialização"),
    tone: "off",
  };
}

export default function ServicesPage({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const { t, lang } = useI18n();
  const [rows, setRows] = useState<ServiceRow[]>(
    peekServices()?.services ?? []
  );
  const [loading, setLoading] = useState(!peekServices());
  const [repairing, setRepairing] = useState(false);
  // Quantos serviços já foram ativados quando o usuário apertou "Parar".
  const [repairStopped, setRepairStopped] = useState<number | null>(null);
  const progress = useApplyProgress(repairing);

  const reload = () => {
    setLoading(true);
    readServices(true)
      .then(report => setRows(report.services))
      .catch(() => toast.error(t("Não foi possível ler os serviços do Windows")))
      .finally(() => setLoading(false));
  };

  useEffect(reload, []);

  const stopped = rows.filter(
    row => row.before !== "Running" && row.before !== "Absent"
  );
  const running = rows.filter(row => row.before === "Running");

  const repair = async () => {
    setRepairing(true);
    setRepairStopped(null);
    try {
      const report = await repairServices();
      if (report.canceled) {
        toast.info(t("Autorização cancelada"), {
          description: t("Sem o sim do Windows, nenhum serviço é ativado."),
        });
      } else {
        setRows(report.services);
        const fixed = report.services.filter(
          row => row.result === "started"
        ).length;
        const stuck = report.services.filter(
          row => row.result === "failed" || row.result === "absent"
        ).length;
        if (report.stopped) {
          setRepairStopped(fixed);
          const detail = t(
            "{fixed} serviço(s) ativado(s) antes de você parar.",
            { fixed }
          );
          toast.info(t("Passada interrompida"), { description: detail });
          onNotify(t("Passada interrompida"), detail);
        } else {
          toast.success(t("{fixed} serviço(s) ativado(s)", { fixed }), {
            description: stuck
              ? t("{stuck} sem solução.", { stuck })
              : t("Todos os que dava para acender foram acendidos."),
          });
          onNotify(
            t("Serviços revisados"),
            t("{fixed} ativados, {stuck} sem solução.", { fixed, stuck })
          );
        }
      }
    } catch (error) {
      toast.error(t("A revisão falhou"), {
        description:
          error instanceof Error ? translateBackend(error.message, lang, t) : undefined,
      });
    } finally {
      setRepairing(false);
    }
  };

  return (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">{t("SERVIÇOS DO WINDOWS")}</div>
          <h1>
            {t("Serviços do sistema")}
            <span>.</span>
          </h1>
          <p>
            {t(
              "Veja o que está desligado e reacenda só o que faz falta para jogar."
            )}
          </p>
        </div>
        <span className="module-status">
          <i />{" "}
          {t("{running} de {total} ativos", {
            running: running.length,
            total: rows.length,
          })}
        </span>
      </section>

      <section className="client-card services-card">
        <div className="client-card-header">
          <div>
            <div className="client-kicker">{t("STATUS")}</div>
            <h2>
              {stopped.length
                ? t("{count} parado(s)", { count: stopped.length })
                : t("Tudo rodando")}
            </h2>
            <p>
              {nativeAvailable
                ? t(
                    "O NXFPS executa como administrador uma vez; o Windows só pede o seu Sim."
                  )
                : t("Preview web: lista de demonstração.")}
            </p>
          </div>
          <Activity size={19} />
        </div>
        <div className="services-list">
          {rows.map(row => {
            const result = outcome(row, t);
            return (
              <div className={`service-row ${result.tone}`} key={row.name}>
                <div className="service-state">
                  <span />
                </div>
                <div className="service-info">
                  <strong>{row.displayName || row.name}</strong>
                  <small>
                    {row.name} · {t(stateLabel[row.before] ?? row.before)}
                  </small>
                </div>
                <div className="service-result">
                  {result.tone === "ok" ? (
                    <CheckCircle2 size={14} />
                  ) : result.tone === "warn" ? (
                    <Power size={14} />
                  ) : (
                    <AlertTriangle size={14} />
                  )}
                  <span>{result.text}</span>
                </div>
              </div>
            );
          })}
          {loading && !rows.length && (
            <div className="services-loading">
              {t("Lendo os serviços…")}
            </div>
          )}
        </div>
        {repairStopped !== null && (
          <div
            className="optimize-all-done optimize-all-stopped services-stopped"
            role="status"
            aria-live="polite"
          >
            <span className="optimize-all-done-mark">
              <Square size={14} fill="currentColor" />
            </span>
            <div>
              <strong>{t("Passada interrompida")}</strong>
              <small>
                {t("{fixed} serviço(s) ativado(s) antes de você parar.", {
                  fixed: repairStopped,
                })}
              </small>
            </div>
          </div>
        )}
        <div className="services-footer">
          {repairing ? (
            <ApplyBar
              label={
                progress.total > 0 && progress.done > 0
                  ? t("Ativando {done} de {total}", {
                      done: progress.done,
                      total: progress.total,
                    })
                  : t("Executando como administrador…")
              }
              percent={progress.percent}
              onStop={() => void cancelOptimizationRun()}
            />
          ) : stopped.length ? (
            <button
              className="services-run"
              onClick={() => void repair()}
              disabled={repairing}
            >
              <Power size={15} />{" "}
              {t("Ativar os {count} parados", { count: stopped.length })}
            </button>
          ) : (
            <span className="services-clear">
              <CheckCircle2 size={14} />{" "}
              {loading ? t("Lendo os serviços…") : t("Nenhum serviço parado")}
            </span>
          )}
          <button
            className="services-refresh"
            onClick={reload}
            disabled={loading || repairing}
          >
            <RefreshCw className={loading ? "spin" : undefined} size={14} />{" "}
            {t("Atualizar lista")}
          </button>
        </div>
      </section>

      <div className="module-tip">
        <ShieldCheck size={15} />
        <span>
          {t(
            "Fica de fora o instalador de monitoramento (Sysmon) que o script antigo baixava da internet: ele precisa ser baixado, é reversível só por desinstalação e manda eventos para o log do Windows. Nada aqui baixa arquivo de internet."
          )}
        </span>
      </div>
    </div>
  );
}
