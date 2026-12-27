import { Activity, Check, Loader, Minus } from "lucide-react";
import type { HealthSnapshot } from "./optimizeRun";
import { useI18n, type Language } from "@/i18n/core";

type Translate = (
  text: string,
  params?: Record<string, string | number>
) => string;

function checkedLabel(checkedAt: number | undefined, t: Translate, lang: Language) {
  if (!checkedAt) return "";
  const date = new Date(checkedAt);
  const locale = lang === "en" ? "en-US" : lang === "es" ? "es-ES" : "pt-BR";
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay
    ? t("Conferido hoje, {time}", { time })
    : t("Conferido em {date}, {time}", {
        date: new Intl.DateTimeFormat(locale).format(date),
        time,
      });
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
  const { t, lang } = useI18n();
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
    <section className="optimize-health" aria-label={t("Saúde do PC")}>
      <div className="optimize-health-top">
        <div>
          <div className="client-kicker">{t("CONFERÊNCIA")}</div>
          <h2>{t("Saúde do PC")}</h2>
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
          {health.busy ? t("Conferindo") : t("Conferir estado")}
        </button>
      </div>

      {!current ? (
        <p className="optimize-health-empty">
          {t(
            "A próxima rodada mede o PC antes e depois. Você também pode conferir o estado agora."
          )}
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
                  <span>{t("ANTES")}</span>
                  <strong>{compare.score}</strong>
                </div>
                <span className="optimize-health-arrow">→</span>
                <div className="optimize-health-score new">
                  <span>{t("DEPOIS")}</span>
                  <strong>{current.score}</strong>
                </div>
                <span className="optimize-health-delta">
                  {t("{points} pontos", {
                    points: delta > 0 ? `+${delta}` : delta,
                  })}
                </span>
              </>
            ) : (
              <div className="optimize-health-score new">
                <span>
                  {running && !health.after
                    ? t("ANTES DA RODADA")
                    : t("AGORA")}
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
              const translatedHint = t(check.hint, check.hintParams);
              const hint =
                check.id === "svchost" && changed && check.ratio >= 1
                  ? `${translatedHint} · ${t("vale após reiniciar")}`
                  : translatedHint;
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
                    <strong>{t(check.label)}</strong>
                    <small>{hint}</small>
                  </div>
                  <div className="optimize-health-value">
                    {changed && previous && (
                      <s>
                        {t(
                          previous.valueKey ?? previous.value,
                          previous.valueParams
                        )}
                      </s>
                    )}
                    {changed && <i>→</i>}
                    <b>
                      {t(check.valueKey ?? check.value, check.valueParams)}
                    </b>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="optimize-health-foot">
            <span>{t("Nota de ajustes, não é teste de FPS.")}</span>
            <span>·</span>
            <span>
              {outside === 0
                ? t("Tudo o que o painel confere está em dia.")
                : t("{count} {unit} fora do lugar.", {
                    count: outside,
                    unit: outside === 1 ? t("item") : t("itens"),
                  })}
            </span>
            <time>{checkedLabel(health.checkedAt, t, lang)}</time>
          </div>
        </>
      )}
    </section>
  );
}
