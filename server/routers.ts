import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import type { Request } from "express";
import { z } from "zod";
import {
  ADMIN_COOKIE,
  adminConfigured,
  adminCookieOptions,
  checkAdminCredentials,
  signAdminSession,
} from "./_core/adminAuth";
import { getSessionCookieOptions } from "./_core/cookies";
import { ENV } from "./_core/env";
import { licensePublicKeyFingerprint, licenseSigningConfigured, signLicenseToken } from "./_core/licenseToken";
import { rateLimit } from "./_core/rateLimit";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import {
  activateLicense,
  createLicense,
  deactivateLicense,
  listAudit,
  listLicenses,
  lockLicenseOnLogout,
  resetLicenseHwid,
  revokeLicense,
  writeAudit,
} from "./db";

const clientIp = (req: Request) => req.ip ?? req.socket.remoteAddress ?? "unknown";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Login do app de gerenciamento de keys (usuário + senha, cookie próprio).
  adminAuth: router({
    status: publicProcedure.query(() => ({ configured: adminConfigured() })),
    me: publicProcedure.query(({ ctx }) => (ctx.admin ? { username: ctx.admin.username } : null)),
    login: publicProcedure
      .input(z.object({
        username: z.string().min(1).max(64),
        password: z.string().min(1).max(256),
      }))
      .mutation(async ({ input, ctx }) => {
        if (!adminConfigured()) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Admin não configurado no servidor." });
        }
        const ip = clientIp(ctx.req);
        if (!rateLimit(`admin-login:${ip}`, 5, 15 * 60 * 1000)) {
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas. Tente novamente em alguns minutos." });
        }
        const valid = await checkAdminCredentials(input.username, input.password);
        if (!valid) {
          await writeAudit({ actor: input.username, action: "admin.login_failed", ip });
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Usuário ou senha inválidos." });
        }
        const token = await signAdminSession(ENV.adminUsername);
        ctx.res.cookie(ADMIN_COOKIE, token, adminCookieOptions());
        await writeAudit({ actor: ENV.adminUsername, action: "admin.login", ip });
        return { username: ENV.adminUsername };
      }),
    logout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie(ADMIN_COOKIE, { ...adminCookieOptions(), maxAge: undefined });
      return { success: true as const };
    }),
  }),

  license: router({
    list: adminProcedure.query(async () => listLicenses()),
    create: adminProcedure
      .input(z.object({
        plan: z.enum(["Essencial", "Pro", "Ultimate"]),
        durationDays: z.union([z.literal(7), z.literal(30), z.literal(90)]).nullable(),
      }))
      .mutation(async ({ input, ctx }) => {
        const license = await createLicense(input.plan, input.durationDays);
        await writeAudit({
          actor: ctx.admin.username,
          action: "license.create",
          licenseId: license.id,
          licenseKey: license.key,
          detail: `${input.plan} / ${input.durationDays ?? "lifetime"} dias`,
          ip: clientIp(ctx.req),
        });
        return license;
      }),
    resetHwid: adminProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        const license = await resetLicenseHwid(input.id);
        await writeAudit({
          actor: ctx.admin.username,
          action: "license.reset_hwid",
          licenseId: input.id,
          licenseKey: license?.key,
          ip: clientIp(ctx.req),
        });
        return license;
      }),
    revoke: adminProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        const license = await revokeLicense(input.id);
        await writeAudit({
          actor: ctx.admin.username,
          action: "license.revoke",
          licenseId: input.id,
          licenseKey: license?.key,
          ip: clientIp(ctx.req),
        });
        return license;
      }),
    // Sonda pública: qual par o servidor está usando para assinar. A pública já vai embutida no
    // instalador, então isto não revela segredo — e é o único jeito de conferir de fora sem
    // ativar uma key de teste na produção.
    status: publicProcedure.query(() => ({
      signingConfigured: licenseSigningConfigured(),
      publicKeyFingerprint: licensePublicKeyFingerprint(),
    })),
    // Chamado pelo app do cliente (ativação e revalidação ao abrir).
    activate: publicProcedure
      .input(z.object({
        key: z.string().trim().min(12).max(32),
        hwid: z.string().trim().min(8).max(128),
      }))
      .mutation(async ({ input, ctx }) => {
        const ip = clientIp(ctx.req);
        if (!rateLimit(`activate:${ip}`, 20, 60 * 1000)) {
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas. Aguarde um minuto." });
        }
        // Sem a privada o servidor vincularia o HWID e devolveria token null: o cliente veria a
        // ativação funcionar e perderia a licença na segunda abertura, sem erro em lugar nenhum.
        if (!licenseSigningConfigured()) {
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Servidor sem chave de assinatura de licença.",
          });
        }
        const result = await activateLicense(input.key, input.hwid);
        if (result.ok) {
          if (result.released.length > 0) {
            await writeAudit({
              actor: "cliente",
              action: "license.replaced",
              licenseId: result.license.id,
              licenseKey: result.license.key,
              detail: `mesmo HWID liberou: ${result.released.join(", ")}`,
              ip,
            });
          }
          const token = await signLicenseToken({
            key: result.license.key,
            hwid: result.license.hwid ?? input.hwid,
            plan: result.license.plan,
            expiresAt: result.license.expiresAt,
          });
          return {
            success: true as const,
            plan: result.license.plan,
            expiresAt: result.license.expiresAt,
            hwid: result.license.hwid,
            token,
          };
        }
        return { success: false as const, code: result.code };
      }),
    // "Sair da key" do app novo: trava o login mesmo neste PC até o admin resetar o HWID.
    logoutKey: publicProcedure
      .input(z.object({
        key: z.string().trim().min(12).max(32),
        hwid: z.string().trim().min(8).max(128),
      }))
      .mutation(async ({ input, ctx }) => {
        const ip = clientIp(ctx.req);
        if (!rateLimit(`logout-key:${ip}`, 10, 60 * 1000)) {
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas. Aguarde um minuto." });
        }
        const result = await lockLicenseOnLogout(input.key, input.hwid);
        await writeAudit({
          actor: "cliente",
          action: result.ok ? "license.logout_lock" : `license.logout_lock_failed:${result.code}`,
          licenseKey: input.key.trim().toUpperCase(),
          detail: result.ok ? "saiu da key: login travado até reset do HWID pelo admin" : undefined,
          ip,
        });
        if (result.ok) return { success: true as const };
        return { success: false as const, code: result.code };
      }),
    // Compatibilidade com clientes antigos: o "sair da key" antigo era só local.
    // A rota não solta o HWID — apenas o reset do admin move a key de PC.
    deactivate: publicProcedure
      .input(z.object({
        key: z.string().trim().min(12).max(32),
        hwid: z.string().trim().min(8).max(128),
      }))
      .mutation(async ({ input, ctx }) => {
        const ip = clientIp(ctx.req);
        if (!rateLimit(`deactivate:${ip}`, 10, 60 * 1000)) {
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas. Aguarde um minuto." });
        }
        const result = await deactivateLicense(input.key, input.hwid);
        await writeAudit({
          actor: "cliente",
          action: result.ok ? "license.logout" : `license.logout_failed:${result.code}`,
          licenseKey: input.key.trim().toUpperCase(),
          detail: result.ok ? "logout local: HWID continua vinculado" : undefined,
          ip,
        });
        return { success: result.ok };
      }),
  }),

  audit: router({
    list: adminProcedure
      .input(z.object({ limit: z.number().int().min(1).max(500).default(100) }).optional())
      .query(async ({ input }) => listAudit(input?.limit ?? 100)),
  }),
});

export type AppRouter = typeof appRouter;
