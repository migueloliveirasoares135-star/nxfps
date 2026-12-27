import { Loader, ShieldCheck } from "lucide-react";
import { useSyncExternalStore } from "react";
import { getAdminRunState, subscribeAdminRun } from "@/lib/adminRun";
import { useI18n } from "@/i18n/core";

/** Aviso dentro da confirmação: o cliente já sabe que o UAC é do NXFPS antes de clicar. */
export function AdminRunHint() {
  const { t } = useI18n();
  return (
    <div className="admin-run-hint">
      <ShieldCheck size={15} />
      <div>
        <strong>{t("Vai rodar como administrador — é normal")}</strong>
        <span>
          {t(
            "O Windows vai pedir permissão de administrador (pode aparecer como “Windows PowerShell”). É o NXFPS aplicando os ajustes revisados. Clique em"
          )}{" "}
          <b>{t("Sim")}</b> {t("para continuar.")}
        </span>
      </div>
    </div>
  );
}

/** Faixa fixa exibida enquanto o executor ou os serviços estão rodando elevados. */
export default function AdminRunBanner() {
  const { t } = useI18n();
  const run = useSyncExternalStore(subscribeAdminRun, getAdminRunState);
  if (!run.active) return null;
  return (
    <div className="admin-run-banner" role="status" aria-live="polite">
      <span className="admin-run-banner-icon">
        <ShieldCheck size={16} />
      </span>
      <div>
        <strong>{t(run.title)}</strong>
        <small>{t(run.detail)}</small>
      </div>
      <Loader className="spin" size={15} />
    </div>
  );
}
