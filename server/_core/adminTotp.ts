import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import qrcode from "qrcode-generator";

export const TOTP_PERIOD_SECONDS = 30;
export const TOTP_DIGITS = 6;
export const TOTP_ISSUER = "NXFPS Admin";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const RECOVERY_CODE_COUNT = 8;

/** Codifica bytes em Base32 (sem padding), formato usado pelos apps autenticadores. */
export function base32Encode(bytes: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

/** Decodifica Base32 tolerando espaços, hífens, minúsculas e padding "=". */
export function base32Decode(input: string): Buffer {
  const normalized = input.toUpperCase().replace(/[\s-]/g, "").replace(/=+$/g, "");
  if (!normalized || /[^A-Z2-7]/.test(normalized)) throw new Error("Segredo Base32 inválido");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of normalized) {
    value = (value << 5) | BASE32_ALPHABET.indexOf(char);
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/** Gera um segredo TOTP aleatório de 160 bits (32 caracteres Base32). */
export function generateTotpSecret(): string {
  return base32Encode(randomBytes(20));
}

/** Código HOTP (RFC 4226) para um contador; o TOTP usa o contador = janela de 30 s. */
export function hotp(secret: Buffer, counter: number, digits = TOTP_DIGITS): string {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(Math.max(0, Math.trunc(counter))));
  const hmac = createHmac("sha1", secret).update(message).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 10 ** digits).padStart(digits, "0");
}

export function totpTimeStep(timeMs = Date.now()): number {
  return Math.floor(timeMs / 1000 / TOTP_PERIOD_SECONDS);
}

/** Código TOTP atual para o segredo Base32 (usado nos testes e em diagnóstico). */
export function generateTotpCode(secretBase32: string, timeMs = Date.now()): string {
  return hotp(base32Decode(secretBase32), totpTimeStep(timeMs));
}

function safeCodeEqual(expected: string, provided: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type TotpVerifyResult =
  | { ok: true; step: number }
  | { ok: false; reason: "format" | "replay" | "mismatch" };

/**
 * Confere um código TOTP de 6 dígitos aceitando ±1 janela de 30 s (relógio do celular).
 * `lastUsedStep` bloqueia reutilização do mesmo código (ou de um código mais antigo).
 */
export function verifyTotpCode(
  secretBase32: string,
  code: string,
  options: { timeMs?: number; window?: number; lastUsedStep?: number } = {},
): TotpVerifyResult {
  const cleaned = code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(cleaned)) return { ok: false, reason: "format" };
  let secret: Buffer;
  try {
    secret = base32Decode(secretBase32);
  } catch {
    return { ok: false, reason: "mismatch" };
  }
  const nowStep = totpTimeStep(options.timeMs ?? Date.now());
  const window = options.window ?? 1;
  const lastUsed = options.lastUsedStep ?? -1;
  let sawReplay = false;
  for (let offset = -window; offset <= window; offset += 1) {
    const step = nowStep + offset;
    if (step < 0) continue;
    const expected = hotp(secret, step);
    if (safeCodeEqual(expected, cleaned)) {
      if (step <= lastUsed) {
        sawReplay = true;
        continue;
      }
      return { ok: true, step };
    }
  }
  return { ok: false, reason: sawReplay ? "replay" : "mismatch" };
}

/** Monta a URI otpauth:// que os apps autenticadores entendem (e que vira QR Code). */
export function buildOtpauthUri(secret: string, username: string, issuer = TOTP_ISSUER): string {
  const label = encodeURIComponent(`${issuer}:${username}`);
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

/** Gera o QR Code como SVG no próprio servidor (sem serviço externo e compatível com a CSP). */
export function renderQrCodeSvg(text: string): string {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ cellSize: 4, margin: 4, scalable: true });
}

export function normalizeRecoveryCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, "");
}

/** Códigos de recuperação no formato XXXXX-XXXXX (50 bits cada, uso único). */
export function generateRecoveryCodes(count = RECOVERY_CODE_COUNT): string[] {
  const codes: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const bytes = randomBytes(10);
    let raw = "";
    for (const byte of bytes) raw += RECOVERY_ALPHABET[byte & 31];
    codes.push(`${raw.slice(0, 5)}-${raw.slice(5)}`);
  }
  return codes;
}

export function isRecoveryCodeFormat(input: string): boolean {
  const normalized = normalizeRecoveryCode(input);
  return normalized.length === 10 && /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]+$/.test(normalized);
}

/** Hash com sal do código de recuperação (o código em si nunca fica salvo no banco). */
export function hashRecoveryCode(code: string): string {
  const normalized = normalizeRecoveryCode(code);
  const salt = randomBytes(8).toString("hex");
  const digest = createHash("sha256").update(`${salt}:${normalized}`).digest("hex");
  return `${salt}:${digest}`;
}

export function verifyRecoveryCodeHash(code: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const normalized = normalizeRecoveryCode(code);
  const actual = Buffer.from(createHash("sha256").update(`${salt}:${normalized}`).digest("hex"), "hex");
  let expected: Buffer;
  try {
    expected = Buffer.from(expectedHex, "hex");
  } catch {
    return false;
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
