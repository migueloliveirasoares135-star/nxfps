import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { store } = vi.hoisted(() => ({ store: new Map<string, string>() }));

vi.mock("./db", () => ({
  readAdminSettings: vi.fn(async () => {
    const result: Record<string, string> = {};
    for (const [key, value] of store) result[key] = value;
    return result;
  }),
  writeAdminSettings: vi.fn(async (values: Record<string, string>) => {
    for (const [key, value] of Object.entries(values)) store.set(key, value);
  }),
  deleteAdminSettings: vi.fn(async (keys: string[]) => {
    for (const key of keys) store.delete(key);
  }),
}));

import { generateTotpCode } from "./_core/adminTotp";
import {
  beginTwoFactorSetup,
  confirmTwoFactorSetup,
  disableTwoFactor,
  getTwoFactorStatus,
  verifyTwoFactorLogin,
} from "./_core/adminTwoFactor";

const NOW = new Date("2026-12-21T12:00:00.000Z");

async function enableTwoFactor() {
  const setup = await beginTwoFactorSetup("admin");
  const code = generateTotpCode(setup.secret, NOW.getTime());
  const confirmed = await confirmTwoFactorSetup(code);
  if (!confirmed.ok) throw new Error(confirmed.error);
  return { secret: setup.secret, recoveryCodes: confirmed.recoveryCodes };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv("ADMIN_PASSWORD_HASH", "hash-do-servidor-v1");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  store.clear();
});

describe("verificação em duas etapas (TOTP)", () => {
  it("só ativa depois de confirmar com um código válido do app", async () => {
    expect(await getTwoFactorStatus()).toEqual({ enabled: false, recoveryCodesRemaining: 0 });

    const setup = await beginTwoFactorSetup("admin");
    expect(setup.secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(setup.qrSvg.startsWith("<svg")).toBe(true);
    expect(await getTwoFactorStatus()).toEqual({ enabled: false, recoveryCodesRemaining: 0 });

    const wrong = await confirmTwoFactorSetup("000000");
    expect(wrong.ok).toBe(false);
    expect(await getTwoFactorStatus()).toEqual({ enabled: false, recoveryCodesRemaining: 0 });

    const code = generateTotpCode(setup.secret, NOW.getTime());
    const confirmed = await confirmTwoFactorSetup(code);
    expect(confirmed.ok).toBe(true);
    if (!confirmed.ok) return;
    expect(confirmed.recoveryCodes).toHaveLength(8);
    expect(await getTwoFactorStatus()).toEqual({ enabled: true, recoveryCodesRemaining: 8 });
    expect(store.has("totpPendingSecret")).toBe(false);
    expect(store.get("totpEnabled")).toBe("1");
    expect(store.get("totpSecret")).toBe(setup.secret);
    // O código usado na ativação não pode ser reutilizado no login.
    expect(await verifyTwoFactorLogin(code)).toEqual({ ok: false, reason: "replay" });
  });

  it("confere o código no login, bloqueia reuso e aceita o próximo após 30 s", async () => {
    const { secret } = await enableTwoFactor();
    // A ativação consumiu o código da janela atual; o próximo login usa o código seguinte.
    vi.setSystemTime(new Date(NOW.getTime() + 30_000));
    const code = generateTotpCode(secret, Date.now());

    expect(await verifyTwoFactorLogin(code)).toEqual({ ok: true, method: "totp" });
    expect(await verifyTwoFactorLogin(code)).toEqual({ ok: false, reason: "replay" });
    expect(await verifyTwoFactorLogin("abc")).toEqual({ ok: false, reason: "mismatch" });

    vi.setSystemTime(new Date(NOW.getTime() + 60_000));
    const nextCode = generateTotpCode(secret, Date.now());
    expect(nextCode).not.toBe(code);
    expect(await verifyTwoFactorLogin(nextCode)).toEqual({ ok: true, method: "totp" });
  });

  it("aceita código de recuperação uma única vez e reduz a contagem", async () => {
    const { recoveryCodes } = await enableTwoFactor();
    const chosen = recoveryCodes[0];
    const typed = chosen.toLowerCase().replace("-", " ");

    expect(await verifyTwoFactorLogin(typed)).toEqual({ ok: true, method: "recovery", remaining: 7 });
    expect(await verifyTwoFactorLogin(chosen)).toEqual({ ok: false, reason: "mismatch" });
    expect(await verifyTwoFactorLogin(recoveryCodes[1])).toEqual({ ok: true, method: "recovery", remaining: 6 });
    expect((await getTwoFactorStatus()).recoveryCodesRemaining).toBe(6);
  });

  it("desativar apaga segredo, códigos e volta o login para só senha", async () => {
    const { secret } = await enableTwoFactor();
    await disableTwoFactor();
    expect(await getTwoFactorStatus()).toEqual({ enabled: false, recoveryCodesRemaining: 0 });
    expect(await verifyTwoFactorLogin(generateTotpCode(secret, NOW.getTime()))).toEqual({ ok: false, reason: "not_enabled" });
    expect([...store.keys()].filter((key) => key.startsWith("totp"))).toEqual([]);
  });

  it("trocar ADMIN_PASSWORD_HASH no servidor reseta a 2FA (recuperação pelo Render)", async () => {
    const { secret } = await enableTwoFactor();
    vi.stubEnv("ADMIN_PASSWORD_HASH", "hash-do-servidor-v2");
    expect(await getTwoFactorStatus()).toEqual({ enabled: false, recoveryCodesRemaining: 0 });
    expect(await verifyTwoFactorLogin(generateTotpCode(secret, NOW.getTime()))).toEqual({ ok: false, reason: "not_enabled" });
    expect([...store.keys()].filter((key) => key.startsWith("totp"))).toEqual([]);
    // Configura de novo com o hash novo.
    await enableTwoFactor();
    expect(await getTwoFactorStatus()).toEqual({ enabled: true, recoveryCodesRemaining: 8 });
  });

  it("confirmar sem ter iniciado e confirmar duas vezes dão erro claro", async () => {
    const first = await confirmTwoFactorSetup("123456");
    expect(first).toEqual({ ok: false, error: expect.stringContaining("expirou") });
    await enableTwoFactor();
    const second = await confirmTwoFactorSetup("123456");
    expect(second).toEqual({ ok: false, error: expect.stringContaining("já está ativada") });
  });
});
