import { Activity, Check, Loader, Minus } from "lucide-react";
import type { HealthSnapshot } from "./optimizeRun";

function checkedLabel(checkedAt?: number) {
  if (!checkedAt) return "";
  const date = new Date(checkedAt);
  const time = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay
    ? `Conferido hoje, ${time}`
    : `Conferido em ${new Intl.DateTimeFormat("pt-BR").format(date)}, ${time}`;
}

export default function HealthCard({
  health,
  running,
  onCheck,
}: {
  health: HealthSnapshot;
  running: boolean;
  onCheck: () => void;
}) {
  const current = health.after ?? health.before;
  const compare =
    health.before && health.after && health.before.score !== health.after.score
      ? health.before
      : null;
  const delta = compare && current ? current.score - compare.score : 0;
  const outside = current
    ? current.checks.filter(check => check.countable && check.ratio < 1).length
    : 0;

  return (
    <section className="optimize-health" aria-label="Saúde do PC">
      <div className="optimize-health-top">
        <div>
          <div className="client-kicker">CONFERÊNCIA</div>
          <h2>Saúde do PC</h2>
        </div>
        <button
          className="optimize-health-check"
          type="button"
          onClick={onCheck}
          disabled={health.busy || running}
        >
          {health.busy ? (
            <Loader className="spin" size={13} />
          ) : (
            <Activity size={13} />
          )}
          {health.busy ? "Conferindo" : "Conferir estado"}
        </button>
      </div>

      {!current ? (
        <p className="optimize-health-empty">
          A próxima rodada mede o PC antes e depois. Você também pode conferir o
          estado agora.
        </p>
      ) : (
        <>
          <div
            className="optimize-health-scores"
            role="status"
            aria-live="polite"
          >
            {compare ? (
              <>
                <div className="optimize-health-score old">
                  <span>ANTES</span>
                  <strong>{compare.score}</strong>
                </div>
                <span className="optimize-health-arrow">→</span>
                <div className="optimize-health-score new">
                  <span>DEPOIS</span>
                  <strong>{current.score}</strong>
                </div>
                <span className="optimize-health-delta">
                  {delta > 0 ? `+${delta}` : delta} pontos
                </span>
              </>
            ) : (
              <div className="optimize-health-score new">
                <span>
                  {running && !health.after ? "ANTES DA RODADA" : "AGORA"}
                </span>
                <strong>{current.score}</strong>
              </div>
            )}
          </div>

          <div className="optimize-health-meter" aria-hidden="true">
            <span style={{ width: `${current.score}%` }} />
            {compare && <i style={{ left: `${compare.score}%` }} />}
          </div>

          <ul className="optimize-health-list">
            {current.checks.map(check => {
              const previous = compare?.checks.find(
                item => item.id === check.id
              );
              const changed = Boolean(
                previous && previous.value !== check.value
              );
              const status = !check.countable
                ? "manual"
                : check.ratio >= 1
                  ? "ok"
                  : "pend";
              const hint =
                check.id === "svchost" && changed && check.ratio >= 1
                  ? `${check.hint} · vale após reiniciar`
                  : check.hint;
              return (
                <li className={status} key={check.id}>
                  <span className="optimize-health-mark">
                    {status === "ok" ? (
                      <Check size={11} />
                    ) : (
                      <Minus size={11} />
                    )}
                  </span>
                  <div className="optimize-health-name">
                    <strong>{check.label}</strong>
                    <small>{hint}</small>
                  </div>
                  <div className="optimize-health-value">
                    {changed && previous && <s>{previous.value}</s>}
                    {changed && <i>→</i>}
                    <b>{check.value}</b>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="optimize-health-foot">
            <span>Nota de ajustes, não é teste de FPS.</span>
            <span>·</span>
            <span>
              {outside === 0
                ? "Tudo o que o painel confere está em dia."
                : `${outside} ${outside === 1 ? "item" : "itens"} fora do lugar.`}
            </span>
            <time>{checkedLabel(health.checkedAt)}</time>
          </div>
        </>
      )}
    </section>
  );
}
