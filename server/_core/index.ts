import "dotenv/config";
import { timingSafeEqual } from "node:crypto";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { desktopCors } from "./cors";
import { adminCsrfGuard, adminSecurityHeaders } from "./adminSecurity";
import { licenseSigningConfigured, signLicenseToken } from "./licenseToken";
import { rateLimit } from "./rateLimit";
import { serveAdmin, serveStatic, setupVite } from "./vite";
import {
  activateLicense,
  createLicense,
  findLicenseForReset,
  listLicenses,
  resetLicenseHwid,
  resetLicenseHwidByKey,
  revokeLicense,
  writeAudit,
} from "../db";

function serviceSecretMatches(received: unknown) {
  const expected = process.env.RESET_SERVICE_SECRET;
  if (!expected || typeof received !== "string") return false;
  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);
  return receivedBuffer.length === expectedBuffer.length && timingSafeEqual(receivedBuffer, expectedBuffer);
}

/** Cabeçalhos para o app NXFPS AIM (WebView) chamar a ativação de licença sem cookies. */
function setPublicLicenseCors(res: express.Response) {
  res.set({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Max-Age": "600",
  });
}

function requireServiceSecret(req: express.Request, res: express.Response) {
  if (serviceSecretMatches(req.header("x-nxfps-service-secret"))) return true;
  res.status(401).json({ error: "unauthorized" });
  return false;
}

function parsePositiveId(value: unknown): number | null {
  const id = typeof value === "number" ? value : NaN;
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** Aceita a key com ou sem hífen e devolve o formato usado no banco: NXF1-ABCD-EFGH-IJKL. */
function normalizeLicenseKey(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (digits.length !== 16) return null;
  return digits.replace(/(.{4})(?=.)/g, "$1-");
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Atrás de proxy/CDN com HTTPS, defina TRUST_PROXY=1 para o rate limit enxergar o IP real.
  app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 0));
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set({ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin" });
    // Respostas da API carregam dados de licença/sessão: nunca devem ficar em cache.
    if (req.path.startsWith("/api/")) res.setHeader("Cache-Control", "no-store");
    next();
  });
  // O painel administrativo não deve ser indexado por buscadores.
  app.get("/robots.txt", (_req, res) => {
    res.type("text/plain").send("User-agent: *\nDisallow: /admin\n");
  });
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ limit: "1mb", extended: true }));
  // O commit vem do Render (RENDER_GIT_COMMIT) e permite confirmar qual versão está no ar.
  app.get("/api/health", (_req, res) => res.json({
    status: "ok",
    commit: process.env.RENDER_GIT_COMMIT?.slice(0, 7) ?? "local",
  }));
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  // Ponte exclusivamente server-to-server. Nunca colocar RESET_SERVICE_SECRET no navegador.
  app.post("/api/integrations/reset/validate", async (req, res) => {
    if (!serviceSecretMatches(req.header("x-nxfps-service-secret"))) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    const key = normalizeLicenseKey(req.body?.key);
    if (!key) {
      res.status(400).json({ error: "invalid_key" });
      return;
    }
    try {
      const license = await findLicenseForReset(key);
      res.json(license ? {
        exists: true,
        eligible: license.eligible,
        status: license.status,
        key: license.key,
      } : { exists: false, eligible: false });
    } catch {
      res.status(503).json({ error: "database_unavailable" });
    }
  });
  app.post("/api/integrations/reset/execute", async (req, res) => {
    if (!serviceSecretMatches(req.header("x-nxfps-service-secret"))) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    const key = normalizeLicenseKey(req.body?.key);
    if (!key) {
      res.status(400).json({ error: "invalid_key" });
      return;
    }
    const requestId = typeof req.body?.requestId === "string" ? req.body.requestId.slice(0, 128) : "manual";
    try {
      const eligibility = await findLicenseForReset(key);
      if (!eligibility) {
        res.status(404).json({ error: "not_found" });
        return;
      }
      if (!eligibility.eligible) {
        res.status(409).json({ error: "license_not_eligible", status: eligibility.status });
        return;
      }
      const license = await resetLicenseHwidByKey(key);
      if (!license) {
        res.status(404).json({ error: "not_found" });
        return;
      }
      await writeAudit({
        actor: "reset-site",
        action: "license.reset_hwid.integration",
        licenseId: license.id,
        licenseKey: license.key,
        detail: `requestId=${requestId}`,
        ip: req.ip,
      });
      res.json({ success: true, key: license.key, status: license.status });
    } catch {
      res.status(503).json({ error: "database_unavailable" });
    }
  });
  // Ativação/revalidação de licença do app NXFPS AIM (público, sem cookie; o segredo
  // é a própria key + HWID do PC). Mesma regra do login do painel: uma key ativa por HWID.
  app.options("/api/integrations/license/activate", (_req, res) => {
    setPublicLicenseCors(res);
    res.status(204).end();
  });
  app.post("/api/integrations/license/activate", async (req, res) => {
    setPublicLicenseCors(res);
    const key = normalizeLicenseKey(req.body?.key);
    const hwid = typeof req.body?.hwid === "string" ? req.body.hwid.trim().slice(0, 128) : "";
    if (!key) {
      res.status(400).json({ success: false, code: "INVALID_KEY" });
      return;
    }
    if (hwid.length < 8) {
      res.status(400).json({ success: false, code: "INVALID_HWID" });
      return;
    }
    const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
    if (!rateLimit(`aim-activate:${ip}`, 20, 60 * 1000)) {
      res.status(429).json({ success: false, code: "RATE_LIMITED" });
      return;
    }
    if (!licenseSigningConfigured()) {
      res.status(503).json({ success: false, code: "SIGNING_UNAVAILABLE" });
      return;
    }
    try {
      const result = await activateLicense(key, hwid);
      if (!result.ok) {
        res.status(200).json({ success: false, code: result.code });
        return;
      }
      if (result.released.length > 0) {
        await writeAudit({
          actor: "aim-app",
          action: "license.replaced",
          licenseId: result.license.id,
          licenseKey: result.license.key,
          detail: `mesmo HWID liberou: ${result.released.join(", ")}`,
          ip,
        });
      }
      const token = await signLicenseToken({
        key: result.license.key,
        hwid: result.license.hwid ?? hwid,
        plan: result.license.plan,
        expiresAt: result.license.expiresAt,
      });
      res.json({
        success: true,
        plan: result.license.plan,
        expiresAt: result.license.expiresAt,
        hwid: result.license.hwid,
        token,
      });
    } catch {
      res.status(503).json({ success: false, code: "DATABASE_UNAVAILABLE" });
    }
  });

  // Ponte server-to-server para o site de keys (admin autenticado lá): gerar, listar,
  // resetar HWID e revogar licenças sem expor o segredo do serviço ao navegador.
  app.post("/api/integrations/license/list", async (req, res) => {
    if (!requireServiceSecret(req, res)) return;
    try {
      const rawLimit = Number(req.body?.limit);
      const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 500) : 200;
      const licenses = await listLicenses();
      res.json({ licenses: licenses.slice(0, limit) });
    } catch {
      res.status(503).json({ error: "database_unavailable" });
    }
  });

  app.post("/api/integrations/license/create", async (req, res) => {
    if (!requireServiceSecret(req, res)) return;
    const plan = req.body?.plan;
    const durationRaw = req.body?.durationDays;
    const durationDays = durationRaw === undefined ? null : durationRaw;
    if (plan !== "Essencial" && plan !== "Pro" && plan !== "Ultimate") {
      res.status(400).json({ error: "invalid_plan" });
      return;
    }
    if (!(durationDays === null || durationDays === 7 || durationDays === 30 || durationDays === 90)) {
      res.status(400).json({ error: "invalid_duration" });
      return;
    }
    try {
      const license = await createLicense(plan, durationDays);
      await writeAudit({
        actor: "reset-site",
        action: "license.create",
        licenseId: license.id,
        licenseKey: license.key,
        detail: `${plan} / ${durationDays ?? "lifetime"} dias`,
        ip: req.ip,
      });
      res.json({ license });
    } catch {
      res.status(503).json({ error: "database_unavailable" });
    }
  });

  app.post("/api/integrations/license/revoke", async (req, res) => {
    if (!requireServiceSecret(req, res)) return;
    const id = parsePositiveId(req.body?.id);
    if (!id) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    try {
      const license = await revokeLicense(id);
      if (!license) {
        res.status(404).json({ error: "not_found" });
        return;
      }
      await writeAudit({
        actor: "reset-site",
        action: "license.revoke",
        licenseId: license.id,
        licenseKey: license.key,
        ip: req.ip,
      });
      res.json({ license });
    } catch {
      res.status(503).json({ error: "database_unavailable" });
    }
  });

  app.post("/api/integrations/license/reset", async (req, res) => {
    if (!requireServiceSecret(req, res)) return;
    const id = parsePositiveId(req.body?.id);
    if (!id) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    try {
      const license = await resetLicenseHwid(id);
      if (!license) {
        res.status(404).json({ error: "not_found" });
        return;
      }
      await writeAudit({
        actor: "reset-site",
        action: "license.reset_hwid",
        licenseId: license.id,
        licenseKey: license.key,
        ip: req.ip,
      });
      res.json({ license });
    } catch {
      res.status(503).json({ error: "database_unavailable" });
    }
  });

  registerOAuthRoutes(app);
  // tRPC API (adminCsrfGuard bloqueia mutações com cookie do admin vindas de outro site).
  app.use(
    "/api/trpc",
    adminCsrfGuard,
    desktopCors,
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // CSP, X-Frame-Options, noindex e HSTS valem para tudo em /admin (HTML e assets).
  app.use("/admin", adminSecurityHeaders);
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveAdmin(app);
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => console.log(`Server listening on port ${port}`));
}

startServer().catch(error => { console.error(error); process.exit(1); });
