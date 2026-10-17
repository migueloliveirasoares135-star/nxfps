import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { parse as parseCookie } from "cookie";
import { SignJWT, jwtVerify } from "jose";
import type { CookieOptions, Request } from "express";
import { ENV } from "./env";

export const ADMIN_COOKIE = "nxfps_admin";
const ADMIN_SESSION_SECONDS = 60 * 60 * 12;
const KEY_LENGTH = 64;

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
  const expected = Buffer.from(hashHex, "hex");
  if (expected.length === 0) return false;
  const actual = await scryptAsync(password, Buffer.from(saltHex, "hex"), expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Confere usuário e senha sem vazar qual dos dois estava errado (nem por tempo de resposta). */
export async function checkAdminCredentials(username: string, password: string): Promise<boolean> {
  const userOk = timingSafeEqual(digest(username), digest(ENV.adminUsername));
  const passwordOk = await verifyPassword(password, ENV.adminPasswordHash);
  return userOk && passwordOk;
}

export function adminConfigured(): boolean {
  return Boolean(ENV.adminUsername && ENV.adminPasswordHash && ENV.adminJwtSecret.length >= 32);
}

const secretKey = () => new TextEncoder().encode(ENV.adminJwtSecret);

export async function signAdminSession(username: string): Promise<string> {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(username)
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SESSION_SECONDS}s`)
    .sign(secretKey());
}

export async function authenticateAdmin(req: Request): Promise<{ username: string } | null> {
  if (!adminConfigured()) return null;
  const header = req.headers.cookie;
  if (!header) return null;
  const token = parseCookie(header)[ADMIN_COOKIE];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (payload.role !== "admin" || !payload.sub) return null;
    return { username: payload.sub };
  } catch {
    return null;
  }
}

export function adminCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "strict",
    secure: ENV.isProduction,
    maxAge: ADMIN_SESSION_SECONDS * 1000,
  };
}
