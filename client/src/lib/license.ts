import { isDesktopApp } from "./desktopExecutor";
import { hasLicensePublicKey, verifyLicenseToken } from "./licenseToken";

const LICENSE_KEY = "nxfps-license";
const BROWSER_HWID_KEY = "nxfps-browser-hwid";

export type StoredLicense = {
  key: string;
  plan: string;
  expiresAt: string | null;
  hwid: string;
  /** Token assinado pelo servidor (ES256). Sem ele o app não considera a licença válida. */
  token: string | null;
  activatedAt: string;
};

/** No app desktop o HWID vem do Rust (MachineGuid + hash). No navegador (preview) é um id local. */
export async function getHwid(): Promise<string> {
  if (isDesktopApp()) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<string>("get_hwid");
  }
  const current = window.localStorage.getItem(BROWSER_HWID_KEY);
  if (current) return current;
  const generated = `BROWSER-${crypto.randomUUID()}`;
  window.localStorage.setItem(BROWSER_HWID_KEY, generated);
  return generated;
}

export function readStoredLicense(): StoredLicense | null {
  try {
    const raw = window.localStorage.getItem(LICENSE_KEY);
    if (!raw) return null;
    const license = JSON.parse(raw) as StoredLicense;
    return license.key && license.hwid ? license : null;
  } catch {
    return null;
  }
}

export function saveLicense(license: StoredLicense) {
  window.localStorage.setItem(LICENSE_KEY, JSON.stringify(license));
}

export function clearLicense() {
  window.localStorage.removeItem(LICENSE_KEY);
}

/**
 * Valida a licença guardada: validade, HWID deste computador e assinatura do token.
 * Copiar o localStorage de outro PC não funciona (HWID e assinatura não batem).
 */
export async function validateStoredLicense(): Promise<StoredLicense | null> {
  const stored = readStoredLicense();
  if (!stored) return null;
  if (stored.expiresAt && Date.parse(stored.expiresAt) <= Date.now()) return null;

  const hwid = await getHwid().catch(() => null);
  if (!hwid || hwid !== stored.hwid) return null;

  if (hasLicensePublicKey()) {
    if (!stored.token) return null;
    const claims = await verifyLicenseToken(stored.token);
    if (!claims || claims.hwid !== hwid || claims.key !== stored.key) return null;
    return stored;
  }

  // Sem chave pública embutida: só aceito em desenvolvimento. Em produção falha fechado.
  if (import.meta.env.PROD && isDesktopApp()) return null;
  return stored;
}
