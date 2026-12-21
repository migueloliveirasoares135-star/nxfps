import type { NextFunction, Request, Response } from "express";
import { parse as parseCookie } from "cookie";
import { ADMIN_COOKIE, LEGACY_ADMIN_COOKIE } from "./adminAuth";
import { ENV } from "./env";

/** CSP do painel /admin: só recursos do próprio domínio (+ fontes do Google usadas pelo CSS). */
export const ADMIN_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** Cabeçalhos de endurecimento aplicados a tudo que é servido em /admin. */
export function adminSecurityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader("Content-Security-Policy", ADMIN_CSP);
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  if (ENV.isProduction) res.setHeader("Strict-Transport-Security", "max-age=15552000");
  next();
}

function headerValue(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value ?? "";
  return raw.split(",")[0].trim().toLowerCase();
}

function urlHost(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return "";
  try {
    return new URL(raw).host.toLowerCase();
  } catch {
    return "";
  }
}

export type AdminMutationCheck =
  | { ok: true }
  | { ok: false; reason: "csrf_content_type" | "csrf_fetch_site" | "csrf_origin_mismatch" };

/**
 * Defesa em profundidade contra CSRF nas mutações feitas com o cookie do admin:
 * exige JSON, mesmo host no Origin/Referer e Sec-Fetch-Site de mesma origem.
 * Requisições sem cookie de admin (app desktop, ativação de licença) passam direto.
 */
export function checkAdminMutation(req: Pick<Request, "method" | "headers">): AdminMutationCheck {
  const method = (req.method ?? "GET").toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return { ok: true };

  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return { ok: true };
  const cookies = parseCookie(cookieHeader);
  if (!cookies[ADMIN_COOKIE] && !cookies[LEGACY_ADMIN_COOKIE]) return { ok: true };

  const contentType = headerValue(req.headers["content-type"]);
  if (!contentType.startsWith("application/json")) return { ok: false, reason: "csrf_content_type" };

  const fetchSite = headerValue(req.headers["sec-fetch-site"]);
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return { ok: false, reason: "csrf_fetch_site" };
  }

  const expectedHost = headerValue(req.headers["x-forwarded-host"]) || headerValue(req.headers.host);
  if (req.headers.origin !== undefined) {
    const originHost = urlHost(req.headers.origin);
    if (!originHost || !expectedHost || originHost !== expectedHost) {
      return { ok: false, reason: "csrf_origin_mismatch" };
    }
  } else if (req.headers.referer !== undefined) {
    const refererHost = urlHost(req.headers.referer);
    if (!refererHost || !expectedHost || refererHost !== expectedHost) {
      return { ok: false, reason: "csrf_origin_mismatch" };
    }
  }
  return { ok: true };
}

export function adminCsrfGuard(req: Request, res: Response, next: NextFunction) {
  const check = checkAdminMutation(req);
  if (!check.ok) {
    res.status(403).json({ error: check.reason });
    return;
  }
  next();
}
