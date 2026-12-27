import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { isDesktopApp } from "@/lib/desktopExecutor";
import { clearLicense, saveLicense, validateStoredLicense, type StoredLicense } from "@/lib/license";
import { trpc } from "@/lib/trpc";
import { useI18n } from "@/i18n/core";

type LicenseState = { status: "loading" | "valid" | "invalid"; license: StoredLicense | null };

type LicenseContextValue = LicenseState & {
  /** Revalida a licença guardada. Retorna true se está válida. */
  refresh: () => Promise<boolean>;
};

const LicenseContext = createContext<LicenseContextValue | null>(null);

const REJECTED_CODES = ["NOT_FOUND", "REVOKED", "EXPIRED", "HWID_MISMATCH", "RESET_REQUIRED"];

export function LicenseProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [state, setState] = useState<LicenseState>({ status: "loading", license: null });
  const activate = trpc.license.activate.useMutation();
  const revalidated = useRef(false);

  const refresh = useCallback(async () => {
    const license = await validateStoredLicense();
    setState(license ? { status: "valid", license } : { status: "invalid", license: null });
    return Boolean(license);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Ao abrir o app, revalida a key no servidor (renova o token, detecta revogação/expiração).
  // Sem internet ou com o servidor fora do ar, mantém o acesso enquanto o token local for válido.
  useEffect(() => {
    if (state.status !== "valid" || !state.license || !isDesktopApp() || revalidated.current) return;
    revalidated.current = true;
    const stored = state.license;
    activate.mutate({ key: stored.key, hwid: stored.hwid }, {
      onSuccess: async (result) => {
        if (result.success) {
          saveLicense({
            ...stored,
            plan: result.plan,
            expiresAt: result.expiresAt ? new Date(result.expiresAt).toISOString() : null,
            token: result.token ?? stored.token,
          });
          await refresh();
        } else if (REJECTED_CODES.includes(result.code)) {
          clearLicense();
          toast.error(t("Licença não é mais válida"), { description: t("Ative uma nova key para continuar.") });
          await refresh();
        }
      },
    });
  }, [state, activate, refresh, t]);

  return <LicenseContext.Provider value={{ ...state, refresh }}>{children}</LicenseContext.Provider>;
}

export function useLicense() {
  const context = useContext(LicenseContext);
  if (!context) throw new Error("useLicense precisa estar dentro de <LicenseProvider>");
  return context;
}
