import { SignJWT, importPKCS8 } from "jose";
import { ENV } from "./env";

/** O app revalida online ao abrir; sem internet ele funciona até o token vencer. */
export const LICENSE_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

type PrivateKey = Awaited<ReturnType<typeof importPKCS8>>;
let cachedKey: { pem: string; key: Promise<PrivateKey> } | null = null;

// Diagnóstico temporário de deploy: só metadados, nunca o material da chave.
{
  const raw = (process.env.LICENSE_PRIVATE_KEY ?? "").trim();
  const pem = ENV.licensePrivateKey;
  console.log(
    `[License] rawLen=${raw.length} rawHead=${JSON.stringify(raw.slice(0, 12))} pemLen=${pem.length} pemHead=${JSON.stringify(pem.slice(0, 16))}`,
  );
}

function getPrivateKey(): Promise<PrivateKey> {
  const pem = ENV.licensePrivateKey;
  if (!cachedKey || cachedKey.pem !== pem) cachedKey = { pem, key: importPKCS8(pem, "ES256") };
  return cachedKey.key;
}

export function licenseSigningConfigured() {
  return Boolean(ENV.licensePrivateKey);
}

/** Token ES256 que o app confere com a chave pública embutida. Retorna null se o servidor não tem chave. */
export async function signLicenseToken(input: {
  key: string;
  hwid: string;
  plan: string;
  expiresAt: Date | null;
}): Promise<string | null> {
  if (!licenseSigningConfigured()) return null;
  const nowSeconds = Math.floor(Date.now() / 1000);
  let exp = nowSeconds + LICENSE_TOKEN_TTL_SECONDS;
  if (input.expiresAt) exp = Math.min(exp, Math.floor(input.expiresAt.getTime() / 1000));
  return new SignJWT({ hwid: input.hwid, plan: input.plan })
    .setProtectedHeader({ alg: "ES256" })
    .setSubject(input.key)
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(await getPrivateKey());
}
