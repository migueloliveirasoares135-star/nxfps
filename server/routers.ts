import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import type { Request } from "express";
import { z } from "zod";
import {
  ADMIN_COOKIE,
  ADMIN_PASSWORD_MAX_LENGTH,
  ADMIN_PASSWORD_MIN_LENGTH,
  ADMIN_SESSION_HOURS,
  adminConfigured,
  adminCookieOptions,
  checkAdminCredentials,
  clearAdminCookies,
  getAdminCredentialState,
  revokeAdminSessionFromRequest,
  rotateAdminSessionVersion,
  signAdminSession,
  signTwoFactorChallenge,
  updateAdminPassword,
  validateNewAdminPassword,
  verifyPassword,
  verifyTwoFactorChallenge,
} from "./_core/adminAuth";
import {
  beginTwoFactorSetup,
  confirmTwoFactorSetup,
  disableTwoFactor,
  getTwoFactorStatus,
  verifyTwoFactorLogin,
} from "./_core/adminTwoFactor";
import { getSessionCookieOptions } from "./_core/cookies";
import { licensePublicKeyFingerprint, licenseSigningConfigured, signLicenseToken } from "./_core/licenseToken";
import { rateLimit, resetRateLimit } from "./_core/rateLimit";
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
        username: z.string().trim().min(1).max(64),
        password: z.string().min(1).max(256),
      }))
      .mutation(async ({ input, ctx }) => {
        if (!adminConfigured()) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Admin não configurado no servidor." });
        }
        const ip = clientIp(ctx.req);
        const usernameKey = input.username.toLowerCase().slice(0, 64);
        const ipKey = `admin-login:${ip}`;
        const userKey = `admin-login-user:${usernameKey}`;
        // Limite por IP e por usuário: freia tanto um atacante só quanto vários IPs mirando o mesmo login.
        if (!rateLimit(ipKey, 5, 15 * 60 * 1000) || !rateLimit(userKey, 10, 15 * 60 * 1000)) {
          await writeAudit({ actor: input.username, action: "admin.login_blocked", ip });
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas de login. Aguarde 15 minutos e tente novamente." });
        }
        let valid = false;
        let credential: Awaited<ReturnType<typeof getAdminCredentialState>>;
        try {
          valid = await checkAdminCredentials(input.username, input.password);
          credential = await getAdminCredentialState();
        } catch (error) {
          console.error("[Admin] Falha ao validar login:", error);
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível validar o login agora. Tente novamente em instantes." });
        }
        if (!valid) {
          await writeAudit({ actor: input.username, action: "admin.login_failed", ip });
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Usuário ou senha inválidos." });
        }
        resetRateLimit(userKey);
        resetRateLimit(ipKey);
        let twoFactor: Awaited<ReturnType<typeof getTwoFactorStatus>>;
        try {
          twoFactor = await getTwoFactorStatus();
        } catch (error) {
          console.error("[Admin] Falha ao verificar 2FA:", error);
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível verificar a verificação em duas etapas agora. Tente novamente." });
        }
        if (twoFactor.enabled) {
          // A senha confere, mas o cookie de sessão só é emitido depois do código do app.
          const challengeToken = await signTwoFactorChallenge(credential.username, credential.passwordVersion);
          return { requiresTwoFactor: true as const, challengeToken };
        }
        const token = await signAdminSession(credential.username, credential.passwordVersion);
        ctx.res.cookie(ADMIN_COOKIE, token, adminCookieOptions());
        await writeAudit({ actor: credential.username, action: "admin.login", ip });
        return { requiresTwoFactor: false as const, username: credential.username };
      }),
    // Segunda etapa do login: confere o código do app autenticador ou um código de recuperação.
    loginTwoFactor: publicProcedure
      .input(z.object({
        challengeToken: z.string().min(20).max(4096),
        code: z.string().trim().min(1).max(32),
      }))
      .mutation(async ({ input, ctx }) => {
        if (!adminConfigured()) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Admin não configurado no servidor." });
        }
        const ip = clientIp(ctx.req);
        let challenge: Awaited<ReturnType<typeof verifyTwoFactorChallenge>>;
        try {
          challenge = await verifyTwoFactorChallenge(input.challengeToken);
        } catch (error) {
          console.error("[Admin] Falha ao validar desafio 2FA:", error);
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível validar o login agora. Tente novamente em instantes." });
        }
        if (!challenge) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "A verificação expirou. Entre com a senha novamente." });
        }
        const ipKey = `admin-2fa-login:${ip}`;
        const userKey = `admin-2fa-login-user:${challenge.username.toLowerCase()}`;
        if (!rateLimit(ipKey, 5, 5 * 60 * 1000) || !rateLimit(userKey, 5, 5 * 60 * 1000)) {
          await writeAudit({ actor: challenge.username, action: "admin.login_2fa_blocked", ip });
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitos códigos incorretos. Aguarde 5 minutos e tente novamente." });
        }
        let result: Awaited<ReturnType<typeof verifyTwoFactorLogin>>;
        try {
          result = await verifyTwoFactorLogin(input.code);
        } catch (error) {
          console.error("[Admin] Falha ao conferir código 2FA:", error);
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível conferir o código agora. Tente novamente." });
        }
        if (!result.ok) {
          await writeAudit({
            actor: challenge.username,
            action: "admin.login_2fa_failed",
            detail: result.reason === "replay" ? "código 2FA já usado" : result.reason === "not_enabled" ? "2FA foi desativada durante o login" : "código 2FA inválido",
            ip,
          });
          if (result.reason === "not_enabled") {
            throw new TRPCError({ code: "CONFLICT", message: "A verificação em duas etapas mudou. Entre novamente com a senha." });
          }
          if (result.reason === "format") {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Digite os 6 números do código do app ou um código de recuperação." });
          }
          if (result.reason === "replay") {
            throw new TRPCError({ code: "UNAUTHORIZED", message: "Esse código já foi usado. Aguarde o próximo código aparecer no app e tente de novo." });
          }
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Código inválido ou expirado. Use o código atual do app." });
        }
        resetRateLimit(ipKey);
        resetRateLimit(userKey);
        let credential: Awaited<ReturnType<typeof getAdminCredentialState>>;
        try {
          credential = await getAdminCredentialState();
        } catch (error) {
          console.error("[Admin] Falha ao renovar credencial após 2FA:", error);
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível concluir o login agora. Tente novamente." });
        }
        if (credential.username && credential.username !== challenge.username) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "A conta do admin mudou. Entre novamente com a senha." });
        }
        const token = await signAdminSession(challenge.username, credential.passwordVersion);
        ctx.res.cookie(ADMIN_COOKIE, token, adminCookieOptions());
        await writeAudit({
          actor: challenge.username,
          action: "admin.login",
          detail: result.method === "recovery" ? `2FA por código de recuperação (restam ${result.remaining})` : "2FA por app autenticador",
          ip,
        });
        return { username: challenge.username, method: result.method };
      }),
    logout: publicProcedure.mutation(async ({ ctx }) => {
      await revokeAdminSessionFromRequest(ctx.req);
      clearAdminCookies(ctx.res);
      return { success: true as const };
    }),
    // Dados para a tela de segurança do painel (nunca devolve hash nem segredo).
    security: adminProcedure.query(async ({ ctx }) => {
      let credential: Awaited<ReturnType<typeof getAdminCredentialState>> | null = null;
      try {
        credential = await getAdminCredentialState();
      } catch {
        credential = null;
      }
      let twoFactor: { enabled: boolean; recoveryCodesRemaining: number } = { enabled: false, recoveryCodesRemaining: 0 };
      try {
        twoFactor = await getTwoFactorStatus();
      } catch (error) {
        console.error("[Admin] Falha ao ler status do 2FA:", error);
      }
      return {
        username: ctx.admin.username,
        passwordSource: credential?.source ?? ("env" as const),
        passwordUpdatedAt: credential?.passwordUpdatedAt ? credential.passwordUpdatedAt.toISOString() : null,
        sessionExpiresAt: new Date(ctx.admin.expiresAt).toISOString(),
        sessionHours: ADMIN_SESSION_HOURS,
        passwordMinLength: ADMIN_PASSWORD_MIN_LENGTH,
        passwordMaxLength: ADMIN_PASSWORD_MAX_LENGTH,
        twoFactorEnabled: twoFactor.enabled,
        recoveryCodesRemaining: twoFactor.recoveryCodesRemaining,
      };
    }),
    changePassword: adminProcedure
      .input(z.object({
        currentPassword: z.string().min(1).max(ADMIN_PASSWORD_MAX_LENGTH),
        newPassword: z.string().min(1).max(ADMIN_PASSWORD_MAX_LENGTH),
      }))
      .mutation(async ({ input, ctx }) => {
        const ip = clientIp(ctx.req);
        const actor = ctx.admin.username;
        if (!rateLimit(`admin-password:${ip}`, 5, 15 * 60 * 1000) || !rateLimit(`admin-password:${actor}`, 5, 15 * 60 * 1000)) {
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas. Aguarde 15 minutos para tentar de novo." });
        }
        let credential: Awaited<ReturnType<typeof getAdminCredentialState>>;
        let currentOk = false;
        try {
          credential = await getAdminCredentialState();
          currentOk = await verifyPassword(input.currentPassword, credential.passwordHash);
        } catch (error) {
          console.error("[Admin] Falha ao conferir senha atual:", error);
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível conferir a senha agora. Tente novamente." });
        }
        if (!currentOk) {
          await writeAudit({ actor, action: "admin.password_change_failed", detail: "senha atual incorreta", ip });
          throw new TRPCError({ code: "BAD_REQUEST", message: "A senha atual está incorreta." });
        }
        const problem = validateNewAdminPassword(input.newPassword, actor);
        if (problem) throw new TRPCError({ code: "BAD_REQUEST", message: problem });
        if (await verifyPassword(input.newPassword, credential.passwordHash)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "A senha nova precisa ser diferente da senha atual." });
        }
        let updated: { passwordVersion: string; updatedAt: Date };
        try {
          updated = await updateAdminPassword(input.newPassword);
        } catch (error) {
          console.error("[Admin] Falha ao salvar nova senha:", error);
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível salvar a nova senha no banco. Tente novamente." });
        }
        // Renova o cookie desta sessão com a nova versão; as outras sessões caem na hora.
        const token = await signAdminSession(actor, updated.passwordVersion);
        ctx.res.cookie(ADMIN_COOKIE, token, adminCookieOptions());
        resetRateLimit(`admin-password:${ip}`);
        resetRateLimit(`admin-password:${actor}`);
        await writeAudit({
          actor,
          action: "admin.password_changed",
          detail: "senha alterada pelo painel; outras sessões encerradas",
          ip,
        });
        return { success: true as const, updatedAt: updated.updatedAt.toISOString() };
      }),
    // ===== Verificação em duas etapas (código de 6 dígitos de app autenticador) =====
    twoFactorSetup: adminProcedure.mutation(async ({ ctx }) => {
      const ip = clientIp(ctx.req);
      const actor = ctx.admin.username;
      const ipKey = `admin-2fa-setup:${ip}`;
      if (!rateLimit(ipKey, 10, 15 * 60 * 1000)) {
        await writeAudit({ actor, action: "admin.2fa_setup_blocked", ip });
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas. Aguarde 15 minutos e tente novamente." });
      }
      try {
        const status = await getTwoFactorStatus();
        if (status.enabled) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "A verificação em duas etapas já está ativada. Desative antes de configurar de novo." });
        }
        const setup = await beginTwoFactorSetup(actor);
        resetRateLimit(ipKey);
        await writeAudit({ actor, action: "admin.2fa_setup_started", ip });
        return setup;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("[Admin] Falha ao iniciar 2FA:", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível gerar o QR Code agora. Tente novamente." });
      }
    }),
    twoFactorConfirm: adminProcedure
      .input(z.object({ code: z.string().trim().min(1).max(32) }))
      .mutation(async ({ input, ctx }) => {
        const ip = clientIp(ctx.req);
        const actor = ctx.admin.username;
        const ipKey = `admin-2fa-confirm:${ip}`;
        const actorKey = `admin-2fa-confirm:${actor}`;
        if (!rateLimit(ipKey, 8, 15 * 60 * 1000) || !rateLimit(actorKey, 8, 15 * 60 * 1000)) {
          await writeAudit({ actor, action: "admin.2fa_confirm_blocked", ip });
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas de código. Aguarde 15 minutos e tente novamente." });
        }
        let result: Awaited<ReturnType<typeof confirmTwoFactorSetup>>;
        try {
          result = await confirmTwoFactorSetup(input.code);
        } catch (error) {
          console.error("[Admin] Falha ao ativar 2FA:", error);
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível ativar a verificação em duas etapas agora. Tente novamente." });
        }
        if (!result.ok) {
          await writeAudit({ actor, action: "admin.2fa_enable_failed", detail: result.error, ip });
          throw new TRPCError({ code: "BAD_REQUEST", message: result.error });
        }
        resetRateLimit(ipKey);
        resetRateLimit(actorKey);
        await writeAudit({ actor, action: "admin.2fa_enabled", detail: "verificação em duas etapas ativada; códigos de recuperação gerados", ip });
        return { success: true as const, recoveryCodes: result.recoveryCodes };
      }),
    twoFactorDisable: adminProcedure
      .input(z.object({ password: z.string().min(1).max(ADMIN_PASSWORD_MAX_LENGTH) }))
      .mutation(async ({ input, ctx }) => {
        const ip = clientIp(ctx.req);
        const actor = ctx.admin.username;
        const ipKey = `admin-2fa-disable:${ip}`;
        const actorKey = `admin-2fa-disable:${actor}`;
        if (!rateLimit(ipKey, 5, 15 * 60 * 1000) || !rateLimit(actorKey, 5, 15 * 60 * 1000)) {
          await writeAudit({ actor, action: "admin.2fa_disable_blocked", ip });
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas. Aguarde 15 minutos e tente novamente." });
        }
        try {
          const credential = await getAdminCredentialState();
          if (!(await verifyPassword(input.password, credential.passwordHash))) {
            await writeAudit({ actor, action: "admin.2fa_disable_failed", detail: "senha atual incorreta", ip });
            throw new TRPCError({ code: "BAD_REQUEST", message: "A senha atual está incorreta." });
          }
          await disableTwoFactor();
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          console.error("[Admin] Falha ao desativar 2FA:", error);
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível desativar a verificação em duas etapas agora. Tente novamente." });
        }
        resetRateLimit(ipKey);
        resetRateLimit(actorKey);
        await writeAudit({ actor, action: "admin.2fa_disabled", detail: "verificação em duas etapas desativada pelo painel", ip });
        return { success: true as const };
      }),
    revokeOtherSessions: adminProcedure.mutation(async ({ ctx }) => {
      const ip = clientIp(ctx.req);
      const actor = ctx.admin.username;
      if (!rateLimit(`admin-sessions:${ip}`, 5, 15 * 60 * 1000)) {
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas. Aguarde 15 minutos para tentar de novo." });
      }
      let passwordVersion: string;
      try {
        passwordVersion = await rotateAdminSessionVersion();
      } catch (error) {
        console.error("[Admin] Falha ao encerrar sessões:", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível encerrar as outras sessões. Tente novamente." });
      }
      const token = await signAdminSession(actor, passwordVersion);
      ctx.res.cookie(ADMIN_COOKIE, token, adminCookieOptions());
      resetRateLimit(`admin-sessions:${ip}`);
      await writeAudit({ actor, action: "admin.sessions_revoked", detail: "outras sessões encerradas pelo painel", ip });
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
