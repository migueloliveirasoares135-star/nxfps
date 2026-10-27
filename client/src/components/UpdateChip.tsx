import { Download, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { isDesktopApp } from "@/lib/desktopExecutor";
import { checkForUpdate, installUpdate, type UpdateInfo } from "@/lib/updater";

/** Atalho fixo no menu: baixa, instala e reinicia o NXFPS sem sair do painel. */
export default function UpdateChip() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isDesktopApp()) return;
    let alive = true;
    checkForUpdate()
      .then(found => {
        if (alive) setUpdate(found);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  if (!update) return null;

  const install = async () => {
    if (busy) return;
    setBusy(true);
    setPercent(0);
    try {
      await installUpdate(setPercent);
    } catch {
      toast.error("Não deu para atualizar", {
        description:
          "Nada foi alterado. Confira a conexão e tente de novo em instantes.",
      });
      setBusy(false);
      setPercent(null);
    }
  };

  return (
    <button
      className="client-update"
      onClick={() => void install()}
      disabled={busy}
      aria-label={`Atualizar para a versão ${update.version}`}
    >
      {busy ? (
        <RefreshCw className="spin" size={14} />
      ) : (
        <Download size={14} />
      )}
      <span>
        {busy
          ? percent === null
            ? "Atualizando…"
            : `Atualizando ${percent}%`
          : `Atualizar v${update.version}`}
      </span>
    </button>
  );
}
