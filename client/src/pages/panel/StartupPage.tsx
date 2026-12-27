import {
  AlertTriangle,
  CheckCircle2,
  Power,
  RefreshCw,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  nativeAvailable,
  readStartupApps,
  writeStartupApp,
} from "@/lib/native";
import type { StartupApp } from "@/lib/native";
import { translateBackend } from "@/i18n/backend";
import { useI18n } from "@/i18n/core";

const locationLabel: Record<string, string> = {
  user: "Só para você",
  machine: "Todos os usuários",
  "startup-user": "Pasta de Inicialização",
  "startup-machine": "Pasta de Inicialização (todos)",
};

function commandLabel(command: string) {
  const text = command.trim();
  if (text.startsWith('"')) {
    const end = text.indexOf('"', 1);
    if (end > 1) return text.slice(1, end);
  }
  return text;
}

export default function StartupPage({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const { t, lang, locale } = useI18n();
  const [apps, setApps] = useState<StartupApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = () => {
    setLoading(true);
    setError(null);
    readStartupApps()
      .then(report => setApps(report.apps))
      .catch(reason => {
        setError(
          reason instanceof Error
            ? reason.message
            : "Não foi possível ler os aplicativos de inicialização"
        );
      })
      .finally(() => setLoading(false));
  };

  useEffect(reload, []);

  const sorted = useMemo(
    () =>
      [...apps].sort(
        (left, right) =>
          Number(right.enabled) - Number(left.enabled) ||
          left.name.localeCompare(right.name, locale)
      ),
    [apps, locale]
  );
  const activeCount = apps.filter(app => app.enabled).length;
  const disabledCount = apps.length - activeCount;

  const toggle = async (app: StartupApp) => {
    if (busyId) return;
    const wanted = !app.enabled;
    setBusyId(app.id);
    try {
      const result = await writeStartupApp(app.id, wanted);
      if (result.canceled) {
        toast.info(t("Autorização cancelada"), {
          description: t("Sem o sim do Windows, nada foi alterado."),
        });
        return;
      }
      if (!result.ok) {
        toast.error(t("O Windows não deixou alterar este aplicativo"), {
          description: t(
            "Nada foi mudado. Tente de novo ou use o Gerenciador de Tarefas."
          ),
        });
        return;
      }
      setApps(current =>
        current.map(item =>
          item.id === app.id ? { ...item, enabled: wanted } : item
        )
      );
      if (wanted) {
        toast.success(t("{name} reativado", { name: app.name }), {
          description: t("Ele voltou a abrir junto com o PC."),
        });
        onNotify(
          t("Inicialização alterada"),
          t("{name} volta a abrir junto com o PC.", { name: app.name })
        );
      } else {
        toast.success(t("{name} desativado", { name: app.name }), {
          description: t("Ele não abre mais sozinho quando o PC liga."),
        });
        onNotify(
          t("Inicialização alterada"),
          t("{name} não abre mais junto com o PC.", { name: app.name })
        );
      }
    } catch (reason) {
      toast.error(t("Não foi possível alterar a inicialização"), {
        description:
          reason instanceof Error
            ? translateBackend(reason.message, lang, t)
            : undefined,
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">{t("INICIALIZAÇÃO DO WINDOWS")}</div>
          <h1>
            {t("Aplicativos de inicialização")}
            <span>.</span>
          </h1>
          <p>
            {t("Desative o que você quer que não abra junto com o PC.")}
          </p>
        </div>
        <span className="module-status">
          <i />{" "}
          {loading
            ? t("Lendo o que abre junto…")
            : t("{active} de {total} ativos", {
                active: activeCount,
                total: apps.length,
              })}
        </span>
      </section>

      <section className="client-card startup-card">
        <div className="client-card-header">
          <div>
            <div className="client-kicker">
              {t("ABREM JUNTO COM O WINDOWS")}
            </div>
            <h2>
              {error
                ? t("Não deu para ler a lista")
                : loading && !apps.length
                  ? t("Lendo a lista…")
                  : !apps.length
                    ? t("Nenhum aplicativo encontrado")
                    : disabledCount
                      ? t("{count} desativado(s)", { count: disabledCount })
                      : t("Todos ativos")}
            </h2>
            <p>
              {nativeAvailable
                ? t(
                    "O botão Desativar usa o mesmo controle do Gerenciador de Tarefas. Nada é desinstalado."
                  )
                : t("Preview web: lista de demonstração.")}
            </p>
          </div>
          <Rocket size={19} />
        </div>

        {error ? (
          <div className="startup-error">
            <AlertTriangle size={15} />
            <span>{translateBackend(error, lang, t)}</span>
          </div>
        ) : (
          <div className="startup-list">
            {sorted.map(app => (
              <div
                className={`startup-row ${app.enabled ? "on" : "off"}`}
                key={app.id}
              >
                <div className="startup-state" />
                <div className="startup-info">
                  <strong>{app.name}</strong>
                  <small title={app.command}>
                    {t(locationLabel[app.location] ?? app.location)}
                    {app.requiresAdmin ? ` · ${t("pede administrador")}` : ""}
                    {" · "}
                    {commandLabel(app.command)}
                  </small>
                </div>
                <button
                  className={`startup-toggle ${app.enabled ? "disable" : "enable"}`}
                  onClick={() => void toggle(app)}
                  disabled={busyId !== null || loading}
                  aria-label={
                    app.enabled
                      ? t("Desativar {name}", { name: app.name })
                      : t("Ativar {name}", { name: app.name })
                  }
                >
                  {busyId === app.id ? (
                    <RefreshCw className="spin" size={13} />
                  ) : (
                    <Power size={13} />
                  )}
                  <span>
                    {busyId === app.id
                      ? t("Salvando…")
                      : app.enabled
                        ? t("Desativar")
                        : t("Ativar")}
                  </span>
                </button>
              </div>
            ))}
            {loading && !sorted.length && (
              <div className="startup-loading">
                {t("Lendo o que abre junto com o Windows…")}
              </div>
            )}
            {!loading && !sorted.length && !error && (
              <div className="startup-empty">
                <CheckCircle2 size={15} />{" "}
                {t("Nenhum aplicativo marcado para abrir sozinho.")}
              </div>
            )}
          </div>
        )}

        <div className="startup-footer">
          <button
            className="startup-refresh"
            onClick={reload}
            disabled={loading || busyId !== null}
          >
            <RefreshCw className={loading ? "spin" : undefined} size={14} />{" "}
            {t("Atualizar lista")}
          </button>
          <span className="startup-note">
            <ShieldCheck size={13} />{" "}
            {t(
              "Desligar aqui não desinstala nada: o aplicativo só deixa de abrir sozinho."
            )}
          </span>
        </div>
      </section>

      <div className="module-tip">
        <ShieldCheck size={15} />
        <span>
          {t(
            "A lista mostra os programas registrados para abrir junto com o Windows. O ajuste pode ser desfeito a qualquer momento pelo botão Ativar. Itens de todos os usuários pedem autorização de administrador do Windows."
          )}
        </span>
      </div>
    </div>
  );
}
