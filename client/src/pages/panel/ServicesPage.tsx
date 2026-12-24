import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Power,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  nativeAvailable,
  peekServices,
  readServices,
  repairServices,
} from "@/lib/native";
import type { ServiceRow } from "@/lib/native";

const stateLabel: Record<string, string> = {
  Running: "Executando",
  Stopped: "Parado",
  Absent: "Não existe",
};

function outcome(row: ServiceRow): { text: string; tone: string } {
  if (row.result === "seen") {
    if (row.before === "Running")
      return { text: "Já estava ativo", tone: "ok" };
    if (row.before === "Absent")
      return { text: "Sem solução: serviço não está no Windows", tone: "off" };
    return { text: "Precisa ser ativado", tone: "warn" };
  }
  if (row.result === "started") return { text: "Ativado agora", tone: "ok" };
  if (row.result === "already-running")
    return { text: "Já estava ativo", tone: "ok" };
  if (row.result === "absent")
    return { text: "Sem solução: não existe neste Windows", tone: "off" };
  return {
    text: "Sem solução: o Windows recusou a inicialização",
    tone: "off",
  };
}

export default function ServicesPage({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const [rows, setRows] = useState<ServiceRow[]>(
    peekServices()?.services ?? []
  );
  const [loading, setLoading] = useState(!peekServices());
  const [repairing, setRepairing] = useState(false);

  const reload = () => {
    setLoading(true);
    readServices()
      .then(report => setRows(report.services))
      .catch(() => toast.error("Não foi possível ler os serviços do Windows"))
      .finally(() => setLoading(false));
  };

  useEffect(reload, []);

  const stopped = rows.filter(
    row => row.before !== "Running" && row.before !== "Absent"
  );
  const running = rows.filter(row => row.before === "Running");

  const repair = async () => {
    setRepairing(true);
    try {
      const report = await repairServices();
      if (report.canceled) {
        toast.info("Autorização cancelada", {
          description: "Sem o sim do Windows, nenhum serviço é ativado.",
        });
      } else {
        setRows(report.services);
        const fixed = report.services.filter(
          row => row.result === "started"
        ).length;
        const stuck = report.services.filter(
          row => row.result === "failed" || row.result === "absent"
        ).length;
        toast.success(`${fixed} serviço(s) ativado(s)`, {
          description: stuck
            ? `${stuck} sem solução.`
            : "Todos os que dava para acender foram acendidos.",
        });
        onNotify(
          "Serviços revisados",
          `${fixed} ativados, ${stuck} sem solução.`
        );
      }
    } catch (error) {
      toast.error("A revisão falhou", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setRepairing(false);
    }
  };

  return (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">SERVIÇOS DO WINDOWS</div>
          <h1>
            Serviços do sistema<span>.</span>
          </h1>
          <p>
            Veja o que está desligado e reacenda só o que faz falta para jogar.
          </p>
        </div>
        <span className="module-status">
          <i /> {running.length} de {rows.length} ativos
        </span>
      </section>

      <section className="client-card services-card">
        <div className="client-card-header">
          <div>
            <div className="client-kicker">STATUS</div>
            <h2>
              {stopped.length ? `${stopped.length} parado(s)` : "Tudo rodando"}
            </h2>
            <p>
              {nativeAvailable
                ? "O NXFPS executa como administrador uma vez; o Windows só pede o seu Sim."
                : "Preview web: lista de demonstração."}
            </p>
          </div>
          <Activity size={19} />
        </div>
        <div className="services-list">
          {rows.map(row => {
            const result = outcome(row);
            return (
              <div className={`service-row ${result.tone}`} key={row.name}>
                <div className="service-state">
                  <span />
                </div>
                <div className="service-info">
                  <strong>{row.displayName || row.name}</strong>
                  <small>
                    {row.name} · {stateLabel[row.before] ?? row.before}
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
            <div className="services-loading">Lendo os serviços…</div>
          )}
        </div>
        <div className="services-footer">
          {stopped.length ? (
            <button
              className="services-run"
              onClick={() => void repair()}
              disabled={repairing}
            >
              <Power size={15} />{" "}
              {repairing
                ? "Executando como administrador…"
                : `Ativar os ${stopped.length} parados`}
            </button>
          ) : (
            <span className="services-clear">
              <CheckCircle2 size={14} />{" "}
              {loading ? "Lendo os serviços…" : "Nenhum serviço parado"}
            </span>
          )}
          <button
            className="services-refresh"
            onClick={reload}
            disabled={loading || repairing}
          >
            <RefreshCw className={loading ? "spin" : undefined} size={14} />{" "}
            Atualizar lista
          </button>
        </div>
      </section>

      <div className="module-tip">
        <ShieldCheck size={15} />
        <span>
          Fica de fora o instalador de monitoramento (Sysmon) que o script
          antigo baixava da internet: ele precisa ser baixado, é reversível só
          por desinstalação e manda eventos para o log do Windows. Nada aqui
          baixa arquivo de internet.
        </span>
      </div>
    </div>
  );
}
