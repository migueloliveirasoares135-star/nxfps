import { Loader, ShieldCheck } from "lucide-react";
import { useSyncExternalStore } from "react";
import { getAdminRunState, subscribeAdminRun } from "@/lib/adminRun";

/** Aviso dentro da confirmação: o cliente já sabe que o UAC é do NXFPS antes de clicar. */
export function AdminRunHint() {
  return (
    <div className="admin-run-hint">
      <ShieldCheck size={15} />
      <div>
        <strong>Vai rodar como administrador — é normal</strong>
        <span>
          O Windows vai pedir permissão de administrador (pode aparecer como
          “Windows PowerShell”). É o NXFPS aplicando os ajustes revisados.
          Clique em <b>Sim</b> para continuar.
        </span>
      </div>
    </div>
  );
}

/** Faixa fixa exibida enquanto o executor ou os serviços estão rodando elevados. */
export default function AdminRunBanner() {
  const run = useSyncExternalStore(subscribeAdminRun, getAdminRunState);
  if (!run.active) return null;
  return (
    <div className="admin-run-banner" role="status" aria-live="polite">
      <span className="admin-run-banner-icon">
        <ShieldCheck size={16} />
      </span>
      <div>
        <strong>{run.title}</strong>
        <small>{run.detail}</small>
      </div>
      <Loader className="spin" size={15} />
    </div>
  );
}
