import { importSPKI, jwtVerify } from "jose";

const PUBLIC_KEY_PEM = (import.meta.env.VITE_LICENSE_PUBLIC_KEY ?? "").replace(/\\n/g, "\n").trim();

export const hasLicensePublicKey = () => PUBLIC_KEY_PEM.length > 0;

export type LicenseClaims = { key: string; hwid: string; plan: string };

let keyPromise: ReturnType<typeof importSPKI> | null = null;

/** Confere assinatura ES256 e validade (exp) do token emitido pelo servidor. */
export async function verifyLicenseToken(token: string): Promise<LicenseClaims | null> {
  if (!hasLicensePublicKey()) return null;
  try {
    keyPromise ??= importSPKI(PUBLIC_KEY_PEM, "ES256");
    const { payload } = await jwtVerify(token, await keyPromise, { algorithms: ["ES256"] });
    if (!payload.sub || typeof payload.hwid !== "string" || typeof payload.plan !== "string") return null;
    return { key: payload.sub, hwid: payload.hwid, plan: payload.plan };
  } catch {
    return null;
  }
}
