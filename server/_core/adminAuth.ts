import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { parse as parseCookie } from "cookie";
import { SignJWT, jwtVerify } from "jose";
import type { CookieOptions, Request, Response } from "express";
import { deleteAdminSettings, readAdminSettings, writeAdminSettings } from "../db";
import { ENV } from "./env";

const COOKIE_BASE_NAME = "nxfps_admin";
/**
 * Em produção o prefixo __Host- prende o cookie ao domínio exato (sem Domain, Secure, Path=/),
 * impedindo que outro subdomínio de onrender.com plante um cookie com o mesmo nome.
 */
export const ADMIN_COOKIE = ENV.isProduction ? `__Host-${COOKIE_BASE_NAME}` : COOKIE_BASE_NAME;
/** Nome antigo, limpo no logout para não deixar sessão órfã no navegador. */
export const LEGACY_ADMIN_COOKIE = COOKIE_BASE_NAME;

const ADMIN_SESSION_SECONDS = 60 * 60 * 12;
const TWO_FACTOR_CHALLENGE_SECONDS = 5 * 60;
const KEY_LENGTH = 64;
export const ADMIN_PASSWORD_MIN_LENGTH = 12;
export const ADMIN_PASSWORD_MAX_LENGTH = 256;
export const ADMIN_SESSION_HOURS = ADMIN_SESSION_SECONDS / 3600;

/** Chaves da senha alterada pelo painel; apagadas quando o ADMIN_PASSWORD_HASH do .env muda. */
const PASSWORD_OVERRIDE_KEYS = ["passwordHash", "passwordVersion", "envHashFingerprint", "passwordUpdatedAt"];

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

/** Formato: scrypt:<salt hex>:<hash hex>. Gere com `node scripts/hash-admin-password.mjs`. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, KEY_LENGTH);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltHex, hashHex] = stored.split(":");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(hashHex) || hashHex.length % 2 !== 0) return false;
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  if (salt.length < 8 || expected.length < 16) return false;
  const actual = await scryptAsync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const digest = (value: string) => createHash("sha256").update(value).digest();
const hashFingerprint = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 24);

export type AdminCredentialState = {
  configured: boolean;
  username: string;
  passwordHash: string;
  /** Muda a cada troca de senha ou "encerrar outras sessões"; tokens com versão antiga são recusados. */
  passwordVersion: string;
  passwordUpdatedAt: Date | null;
  source: "db" | "env";
};

type CredentialCache = { key: string; loadedAt: number; state: AdminCredentialState };
let credentialCache: CredentialCache | null = null;
const CREDENTIAL_CACHE_MS = 10_000;

/** Descarta o cache em memória (após trocar a senha ou encerrar sessões). */
export function invalidateAdminCredentialCache() {
  credentialCache = null;
}

function parseDate(value: string | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Resolve qual senha está valendo:
 * - se existe senha alterada pelo painel E o ADMIN_PASSWORD_HASH do .env continua o mesmo, vale a do banco;
 * - se o operador trocou ADMIN_PASSWORD_HASH no Render/.env, o hash novo do .env volta a valer
 *   (serve de recuperação caso a senha do painel seja esquecida) e o override antigo é apagado;
 * - sem banco configurado (dev/testes), usa direto o hash do .env.
 */
export async function getAdminCredentialState(): Promise<AdminCredentialState> {
  const envHash = ENV.adminPasswordHash;
  const envFingerprint = hashFingerprint(envHash);
  const envVersion = `env:${envFingerprint.slice(0, 16)}`;
  const cacheKey = [ENV.adminUsername, envFingerprint, ENV.adminJwtSecret].join("|");
  const now = Date.now();
  if (credentialCache && credentialCache.key === cacheKey && now - credentialCache.loadedAt < CREDENTIAL_CACHE_MS) {
    return credentialCache.state;
  }

  let settings: Record<string, string>;
  try {
    settings = await readAdminSettings();
  } catch (error) {
    console.error("[Admin] Falha ao ler configurações do admin:", error);
    if (credentialCache && credentialCache.key === cacheKey) {
      // Banco oscilou depois de já ter carregado: mantém a credencial boa em vez de cair no .env.
      credentialCache.loadedAt = now;
      return credentialCache.state;
    }
    throw error;
  }

  const base = { configured: adminConfigured(), username: ENV.adminUsername };
  const overrideActive = Boolean(settings.passwordHash) && settings.envHashFingerprint === envFingerprint;
  let state: AdminCredentialState;
  if (overrideActive) {
    state = {
      ...base,
      passwordHash: settings.passwordHash,
      passwordVersion: settings.passwordVersion || envVersion,
      passwordUpdatedAt: parseDate(settings.passwordUpdatedAt),
      source: "db",
    };
  } else {
    if (settings.passwordHash) {
      // O ADMIN_PASSWORD_HASH do servidor mudou: descarta a senha antiga do painel em segundo plano.
      void deleteAdminSettings(PASSWORD_OVERRIDE_KEYS).catch((error) => {
        console.error("[Admin] Falha ao limpar senha antiga do painel:", error);
      });
    }
    const envSessionActive = Boolean(settings.envSessionVersion) && settings.envSessionFingerprint === envFingerprint;
    state = {
      ...base,
      passwordHash: envHash,
      passwordVersion: envSessionActive ? settings.envSessionVersion : envVersion,
      passwordUpdatedAt: null,
      source: "env",
    };
  }
  credentialCache = { key: cacheKey, loadedAt: now, state };
  return state;
}

/** Confere usuário e senha sem vazar qual dos dois estava errado (nem por tempo de resposta). */
export async function checkAdminCredentials(username: string, password: string): Promise<boolean> {
  const cred = await getAdminCredentialState();
  const userOk = timingSafeEqual(digest(username), digest(cred.username || ENV.adminUsername));
  const passwordOk = await verifyPassword(password, cred.passwordHash);
  return userOk && passwordOk;
}

export function adminConfigured(): boolean {
  return Boolean(ENV.adminUsername && ENV.adminPasswordHash && ENV.adminJwtSecret.length >= 32);
}

/** Valida a política da senha nova; devolve a mensagem de erro ou null se estiver ok. */
export function validateNewAdminPassword(password: string, username: string): string | null {
  if (password.length < ADMIN_PASSWORD_MIN_LENGTH) {
    return `A senha nova precisa ter pelo menos ${ADMIN_PASSWORD_MIN_LENGTH} caracteres.`;
  }
  if (password.length > ADMIN_PASSWORD_MAX_LENGTH) {
    return `A senha nova pode ter no máximo ${ADMIN_PASSWORD_MAX_LENGTH} caracteres.`;
  }
  if (password !== password.trim()) return "Não use espaços no começo nem no fim da senha.";
  if (password.toLowerCase() === username.trim().toLowerCase()) return "A senha nova não pode ser igual ao usuário.";
  if (!/\p{L}/u.test(password) || !/\p{N}/u.test(password)) {
    return "Use pelo menos uma letra e um número na senha nova.";
  }
  if (new Set(password).size < 4) return "A senha nova é simples demais. Varie mais os caracteres.";
  return null;
}

const secretKey = () => new TextEncoder().encode(ENV.adminJwtSecret);

/** Sessões encerradas por logout ficam aqui até expirar (memória do processo). */
const revokedSessions = new Map<string, number>();

function cleanupRevokedSessions() {
  const now = Date.now();
  for (const [jti, expiresAt] of revokedSessions) {
    if (expiresAt <= now) revokedSessions.delete(jti);
  }
}

const revokedCleanup = setInterval(cleanupRevokedSessions, 10 * 60 * 1000);
revokedCleanup.unref();

export async function signAdminSession(username: string, passwordVersion: string): Promise<string> {
  return new SignJWT({ role: "admin", pwv: passwordVersion })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(username)
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SESSION_SECONDS}s`)
    .sign(secretKey());
}

/**
 * Token temporário (5 min) emitido depois que a senha confere quando a verificação em duas
 * etapas está ativa. Não dá acesso ao painel: só serve para enviar o código do app.
 * Fica preso à versão da senha, então trocar a senha ou encerrar sessões o invalida.
 */
export async function signTwoFactorChallenge(username: string, passwordVersion: string): Promise<string> {
  return new SignJWT({ role: "admin-2fa", pwv: passwordVersion })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(username)
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${TWO_FACTOR_CHALLENGE_SECONDS}s`)
    .sign(secretKey());
}

export async function verifyTwoFactorChallenge(token: string): Promise<{ username: string; passwordVersion: string } | null> {
  if (!adminConfigured() || !token) return null;
  let payload: Awaited<ReturnType<typeof jwtVerify>>["payload"];
  try {
    ({ payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] }));
  } catch {
    return null;
  }
  if (payload.role !== "admin-2fa" || typeof payload.sub !== "string" || !payload.sub) return null;
  if (typeof payload.pwv !== "string" || !payload.pwv) return null;
  let cred: AdminCredentialState;
  try {
    cred = await getAdminCredentialState();
  } catch {
    return null;
  }
  if (cred.username && payload.sub !== cred.username) return null;
  if (payload.pwv !== cred.passwordVersion) return null;
  return { username: payload.sub, passwordVersion: payload.pwv };
}

export type AdminSessionInfo = { username: string; expiresAt: number };

export async function verifyAdminSessionToken(token: string): Promise<AdminSessionInfo | null> {
  if (!adminConfigured() || !token) return null;
  let payload: Awaited<ReturnType<typeof jwtVerify>>["payload"];
  try {
    ({ payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] }));
  } catch {
    return null;
  }
  if (payload.role !== "admin" || typeof payload.sub !== "string" || !payload.sub) return null;
  const jti = typeof payload.jti === "string" ? payload.jti : "";
  if (jti && revokedSessions.has(jti)) return null;

  let cred: AdminCredentialState;
  try {
    cred = await getAdminCredentialState();
  } catch {
    return null;
  }
  if (cred.username && payload.sub !== cred.username) return null;
  // Tokens emitidos antes da versão de sessão existir não têm "pwv" e são recusados.
  if (typeof payload.pwv !== "string" || payload.pwv !== cred.passwordVersion) return null;

  const expiresAt = typeof payload.exp === "number"
    ? payload.exp * 1000
    : Date.now() + ADMIN_SESSION_SECONDS * 1000;
  return { username: payload.sub, expiresAt };
}

function readAdminToken(req: Request): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  return parseCookie(header)[ADMIN_COOKIE];
}

export async function authenticateAdmin(req: Request): Promise<AdminSessionInfo | null> {
  if (!adminConfigured()) return null;
  const token = readAdminToken(req);
  if (!token) return null;
  return verifyAdminSessionToken(token);
}

export async function revokeAdminSessionToken(token: string | undefined): Promise<void> {
  if (!token) return;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (typeof payload.jti !== "string" || !payload.jti) return;
    cleanupRevokedSessions();
    const expiresAt = typeof payload.exp === "number"
      ? payload.exp * 1000
      : Date.now() + ADMIN_SESSION_SECONDS * 1000;
    revokedSessions.set(payload.jti, expiresAt);
  } catch {
    // Token já vencido ou inválido: não há sessão viva para revogar.
  }
}

export async function revokeAdminSessionFromRequest(req: Request): Promise<void> {
  await revokeAdminSessionToken(readAdminToken(req));
}

/** Grava a nova senha (hash scrypt) no banco e invalida todas as sessões antigas com uma versão nova. */
export async function updateAdminPassword(newPassword: string): Promise<{ passwordVersion: string; updatedAt: Date }> {
  const passwordHash = await hashPassword(newPassword);
  const passwordVersion = randomBytes(12).toString("hex");
  const updatedAt = new Date();
  await writeAdminSettings({
    passwordHash,
    passwordVersion,
    envHashFingerprint: hashFingerprint(ENV.adminPasswordHash),
    passwordUpdatedAt: updatedAt.toISOString(),
  });
  invalidateAdminCredentialCache();
  return { passwordVersion, updatedAt };
}

/** Gera nova versão de sessão mantendo a mesma senha: encerra as outras sessões. */
export async function rotateAdminSessionVersion(): Promise<string> {
  const cred = await getAdminCredentialState();
  const passwordVersion = randomBytes(12).toString("hex");
  if (cred.source === "db") {
    await writeAdminSettings({ passwordVersion });
  } else {
    await writeAdminSettings({
      envSessionVersion: passwordVersion,
      envSessionFingerprint: hashFingerprint(ENV.adminPasswordHash),
    });
  }
  invalidateAdminCredentialCache();
  return passwordVersion;
}

export function adminCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "strict",
    secure: ENV.isProduction,
    maxAge: ADMIN_SESSION_SECONDS * 1000,
    priority: "high",
  };
}

/** Apaga o cookie atual e o nome antigo (nxfps_admin). */
export function clearAdminCookies(res: Response): void {
  const options = { ...adminCookieOptions(), maxAge: undefined };
  res.clearCookie(ADMIN_COOKIE, options);
  if (LEGACY_ADMIN_COOKIE !== ADMIN_COOKIE) res.clearCookie(LEGACY_ADMIN_COOKIE, options);
}
