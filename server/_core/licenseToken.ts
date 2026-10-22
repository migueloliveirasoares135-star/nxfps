import { createHash, createPrivateKey, createPublicKey } from "node:crypto";
import { SignJWT, importPKCS8 } from "jose";
import { ENV } from "./env";

/** O app revalida online ao abrir; sem internet ele funciona até o token vencer. */
export const LICENSE_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

type PrivateKey = Awaited<ReturnType<typeof importPKCS8>>;
let cachedKey: { pem: string; key: Promise<PrivateKey> } | null = null;

function getPrivateKey(): Promise<PrivateKey> {
  const pem = ENV.licensePrivateKey;
  if (!cachedKey || cachedKey.pem !== pem) cachedKey = { pem, key: importPKCS8(pem, "ES256") };
  return cachedKey.key;
}

export function licenseSigningConfigured() {
  return Boolean(ENV.licensePrivateKey);
}

/**
 * Fingerprint (16 hex do SHA-256 do corpo base64 da SPKI) da pública que corresponde à privada
 * configurada. Não revela segredo: a pública já vai embutida dentro do instalador. É a única forma
 * de conferir de fora se o servidor assina com o par que o app aceita, porque um valor velho colado
 * no painel não dá erro nenhum — o cliente ativa e perde a licença na segunda abertura.
 * "invalid" = tem valor no environment mas ele não parseia como chave privada.
 */
export function licensePublicKeyFingerprint(): string | null {
  const pem = ENV.licensePrivateKey;
  if (!pem) return null;
  try {
    const spki = createPublicKey(createPrivateKey(pem))
      .export({ type: "spki", format: "pem" })
      .toString();
    const corpo = spki
      .split("\n")
      .map(l => l.trim())
      .filter(l => l && !l.startsWith("-----"))
      .join("");
    return createHash("sha256").update(corpo).digest("hex").slice(0, 16);
  } catch {
    return "invalid";
  }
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
