import { SignJWT, importPKCS8 } from "jose";
import { ENV } from "./env";

/** O app revalida online ao abrir; sem internet ele funciona até o token vencer. */
export const LICENSE_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

type PrivateKey = Awaited<ReturnType<typeof importPKCS8>>;
let cachedKey: { pem: string; key: Promise<PrivateKey> } | null = null;

// Diagnóstico temporário de deploy: só metadados do PEM, nunca o material da chave.
{
  const probe = ENV.licensePrivateKey;
  console.log(
    `[License] len=${probe.length} tokens=${(probe.match(/\\n/g) ?? []).length} head=${JSON.stringify(probe.slice(0, 27))} tail=${JSON.stringify(probe.slice(-27))}`,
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
