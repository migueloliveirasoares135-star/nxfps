import { afterEach, describe, expect, it, vi } from "vitest";
import {
  adminCookieOptions,
  checkAdminCredentials,
  clearAdminCookies,
  getAdminCredentialState,
  hashPassword,
  invalidateAdminCredentialCache,
  revokeAdminSessionToken,
  signAdminSession,
  validateNewAdminPassword,
  verifyAdminSessionToken,
} from "./_core/adminAuth";
import { ADMIN_CSP, adminSecurityHeaders, checkAdminMutation } from "./_core/adminSecurity";

afterEach(() => {
  vi.unstubAllEnvs();
  invalidateAdminCredentialCache();
});

async function configureAdmin(password = "SenhaSegura123") {
  const hash = await hashPassword(password);
  vi.stubEnv("ADMIN_USERNAME", "admin");
  vi.stubEnv("ADMIN_PASSWORD_HASH", hash);
  vi.stubEnv("ADMIN_JWT_SECRET", "s".repeat(64));
  vi.stubEnv("DATABASE_URL", "");
  invalidateAdminCredentialCache();
  return hash;
}

describe("política da senha nova", () => {
  it("exige mínimo, letras e números e recusa senha igual ao usuário", () => {
    expect(validateNewAdminPassword("curta123", "admin")).toMatch(/12 caracteres/);
    expect(validateNewAdminPassword("somenteletraslongas", "admin")).toMatch(/letra e um número/);
    expect(validateNewAdminPassword("1234567890123", "admin")).toMatch(/letra e um número/);
    expect(validateNewAdminPassword("admin", "admin")).not.toBeNull();
    expect(validateNewAdminPassword(" SenhaForte2026", "admin")).toMatch(/espaços/);
    expect(validateNewAdminPassword("aaaaaaaaaaaa1", "admin")).toMatch(/simples demais/);
    expect(validateNewAdminPassword("SenhaForte2026!", "admin")).toBeNull();
  });

  it("aceita letras acentuadas e números", () => {
    expect(validateNewAdminPassword("CoraçãoAzul2026", "admin")).toBeNull();
  });
});

describe("credenciais do admin sem banco (fallback .env)", () => {
  it("usa o hash do .env e confere usuário e senha", async () => {
    await configureAdmin("SenhaSegura123");
    const cred = await getAdminCredentialState();
    expect(cred.source).toBe("env");
    expect(cred.username).toBe("admin");
    expect(cred.passwordVersion.startsWith("env:")).toBe(true);
    expect(await checkAdminCredentials("admin", "SenhaSegura123")).toBe(true);
    expect(await checkAdminCredentials("admin", "SenhaErrada123")).toBe(false);
    expect(await checkAdminCredentials("outro", "SenhaSegura123")).toBe(false);
  });
});

describe("sessão do admin", () => {
  it("aceita token assinado com a versão atual e recusa versão errada", async () => {
    await configureAdmin();
    const cred = await getAdminCredentialState();
    const token = await signAdminSession(cred.username, cred.passwordVersion);
    const session = await verifyAdminSessionToken(token);
    expect(session?.username).toBe("admin");
    expect(session?.expiresAt).toBeGreaterThan(Date.now());

    const oldVersion = await signAdminSession(cred.username, "env:versao-antiga");
    expect(await verifyAdminSessionToken(oldVersion)).toBeNull();
    expect(await verifyAdminSessionToken(`${token}x`)).toBeNull();
  });

  it("recusa token depois do logout (jti revogado)", async () => {
    await configureAdmin();
    const cred = await getAdminCredentialState();
    const token = await signAdminSession(cred.username, cred.passwordVersion);
    expect(await verifyAdminSessionToken(token)).not.toBeNull();
    await revokeAdminSessionToken(token);
    expect(await verifyAdminSessionToken(token)).toBeNull();
  });

  it("cookie é httpOnly, sameSite strict, path / e Secure em produção", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(adminCookieOptions()).toMatchObject({ httpOnly: true, sameSite: "strict", path: "/", secure: false });
    vi.stubEnv("NODE_ENV", "production");
    expect(adminCookieOptions()).toMatchObject({ httpOnly: true, sameSite: "strict", path: "/", secure: true });
  });

  it("logout apaga o cookie", () => {
    const clearCookie = vi.fn();
    clearAdminCookies({ clearCookie } as never);
    expect(clearCookie).toHaveBeenCalled();
    expect(clearCookie.mock.calls[0][0]).toContain("nxfps_admin");
  });
});

describe("cabeçalhos do painel /admin", () => {
  function runHeaders() {
    const setHeader = vi.fn();
    adminSecurityHeaders({} as never, { setHeader } as never, vi.fn());
    return Object.fromEntries(setHeader.mock.calls.map(([name, value]) => [name, value]));
  }

  it("aplica CSP restritiva, X-Frame-Options DENY e noindex", () => {
    vi.stubEnv("NODE_ENV", "production");
    const headers = runHeaders();
    expect(ADMIN_CSP).toContain("frame-ancestors 'none'");
    expect(ADMIN_CSP).toContain("object-src 'none'");
    expect(headers["Content-Security-Policy"]).toBe(ADMIN_CSP);
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Robots-Tag"]).toContain("noindex");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Strict-Transport-Security"]).toContain("max-age=");
  });

  it("não envia HSTS fora de produção", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(runHeaders()["Strict-Transport-Security"]).toBeUndefined();
  });
});

describe("proteção CSRF das mutações com cookie do admin", () => {
  const baseHeaders = {
    cookie: "nxfps_admin=token",
    host: "nxfps.onrender.com",
    origin: "https://nxfps.onrender.com",
    "content-type": "application/json",
    "sec-fetch-site": "same-origin",
  };

  it("deixa passar mutação JSON da mesma origem", () => {
    expect(checkAdminMutation({ method: "POST", headers: baseHeaders })).toEqual({ ok: true });
  });

  it("bloqueia origem diferente, formulário e cross-site", () => {
    expect(checkAdminMutation({ method: "POST", headers: { ...baseHeaders, origin: "https://evil.example" } }))
      .toEqual({ ok: false, reason: "csrf_origin_mismatch" });
    expect(checkAdminMutation({ method: "POST", headers: { ...baseHeaders, origin: undefined, referer: "https://evil.example/x" } }))
      .toEqual({ ok: false, reason: "csrf_origin_mismatch" });
    expect(checkAdminMutation({ method: "POST", headers: { ...baseHeaders, "content-type": "application/x-www-form-urlencoded" } }))
      .toEqual({ ok: false, reason: "csrf_content_type" });
    expect(checkAdminMutation({ method: "POST", headers: { ...baseHeaders, "sec-fetch-site": "cross-site" } }))
      .toEqual({ ok: false, reason: "csrf_fetch_site" });
  });

  it("respeita x-forwarded-host do proxy", () => {
    expect(checkAdminMutation({
      method: "POST",
      headers: { ...baseHeaders, host: "localhost:3000", "x-forwarded-host": "nxfps.onrender.com" },
    })).toEqual({ ok: true });
  });

  it("não interfere em GET nem em chamadas sem cookie do admin (app desktop)", () => {
    expect(checkAdminMutation({ method: "GET", headers: baseHeaders })).toEqual({ ok: true });
    expect(checkAdminMutation({
      method: "POST",
      headers: { host: "nxfps.onrender.com", origin: "http://tauri.localhost", "content-type": "application/json" },
    })).toEqual({ ok: true });
  });
});
