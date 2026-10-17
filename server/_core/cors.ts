import type { NextFunction, Request, Response } from "express";
import { ENV } from "./env";

// Origens do app Tauri no Windows (WebView2) e no macOS/Linux.
const DESKTOP_ORIGINS = ["http://tauri.localhost", "https://tauri.localhost", "tauri://localhost"];
const DEV_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"];

/**
 * CORS apenas para o app desktop chamar a API. Não envia Allow-Credentials:
 * os procedimentos de admin dependem de cookie, então só funcionam no mesmo domínio.
 */
export function desktopCors(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  const allowed = [...DESKTOP_ORIGINS, ...(ENV.isProduction ? [] : DEV_ORIGINS), ...ENV.corsOrigins];
  if (origin && allowed.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "content-type, trpc-accept");
    res.setHeader("Access-Control-Max-Age", "600");
  }
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  next();
}
