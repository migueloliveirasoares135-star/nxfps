import { Check, CircleGauge, Download, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { isDesktopApp } from "@/lib/desktopExecutor";
import { checkForUpdate, getAppVersion, installUpdate, type UpdateInfo } from "@/lib/updater";
import { useI18n } from "@/i18n/core";

type Phase = "idle" | "checking" | "downloading";

/** Card da aba Atualizações: verifica, baixa, instala e reinicia o NXFPS. */
export default function UpdatePanel() {
  const { t, locale } = useI18n();
  const [version, setVersion] = useState("…");
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState<number | null>(null);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);

  const check = useCallback(async (silent = false) => {
    if (!isDesktopApp()) {
      if (!silent)
        toast.info(t("Atualizações automáticas"), {
          description: t("Disponíveis somente no aplicativo Windows."),
        });
      return;
    }
    setPhase("checking");
    try {
      const found = await checkForUpdate();
      setUpdate(found);
      setCheckedAt(new Date());
      if (!silent && !found)
        toast.success(t("Você já está na versão mais recente"));
    } catch (error) {
      console.warn("[updater]", error);
      if (!silent)
        toast.error(t("Não foi possível verificar atualizações"), {
          description: t("Confira sua conexão e tente de novo."),
        });
    } finally {
      setPhase("idle");
    }
  }, [t]);

  useEffect(() => {
    void getAppVersion().then(setVersion).catch(() => setVersion("?"));
    void check(true);
  }, [check]);

  const install = async () => {
    setPhase("downloading");
    setProgress(0);
    try {
      await installUpdate(setProgress);
    } catch (error) {
      console.warn("[updater]", error);
      toast.error(t("Falha ao instalar a atualização"), {
        description: t("Nada foi alterado. Tente novamente em instantes."),
      });
      setPhase("idle");
    }
  };

  const busy = phase !== "idle";

  return (
    <div className="update-hero client-card">
      <div className="update-version">
        <span className="update-icon"><CircleGauge size={22} /></span>
        <div>
          <div className="client-kicker">{t("VERSÃO INSTALADA")}</div>
          <h2>NXFPS v{version}</h2>
          <p>
            {phase === "downloading"
              ? progress !== null
                ? t("Baixando atualização — {progress}%", { progress })
                : t("Baixando atualização…")
              : update
                ? t("Nova versão disponível: v{version}", {
                    version: update.version,
                  })
                : checkedAt
                  ? t("Última verificação: {time}", {
                      time: checkedAt.toLocaleTimeString(locale),
                    })
                  : t("Ainda não verificado")}
          </p>
        </div>
      </div>
      {update ? (
        <button className="update-badge" onClick={install} disabled={busy}><Download size={14} /> {phase === "downloading" ? t("Instalando…") : t("Atualizar para v{version}", { version: update.version })}</button>
      ) : (
        <button className="update-badge" onClick={() => check(false)} disabled={busy}>
          {phase === "checking" ? <RefreshCw size={14} /> : <Check size={14} />} {phase === "checking" ? t("Verificando…") : t("Verificar agora")}
        </button>
      )}
    </div>
  );
}
