import { afterEach, describe, expect, it, vi } from "vitest";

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

import {
  checkAdminCredentials,
  getAdminCredentialState,
  hashPassword,
  invalidateAdminCredentialCache,
  rotateAdminSessionVersion,
  signAdminSession,
  signTwoFactorChallenge,
  updateAdminPassword,
  verifyAdminSessionToken,
  verifyTwoFactorChallenge,
} from "./_core/adminAuth";

const ENV_PASSWORD = "SenhaDoServidor123";
const PANEL_PASSWORD = "SenhaDoPainel456";
const NEXT_PASSWORD = "OutraSenhaForte789";

async function setEnvPassword(password: string) {
  vi.stubEnv("ADMIN_USERNAME", "admin");
  vi.stubEnv("ADMIN_PASSWORD_HASH", await hashPassword(password));
  vi.stubEnv("ADMIN_JWT_SECRET", "k".repeat(64));
  invalidateAdminCredentialCache();
}

afterEach(() => {
  vi.unstubAllEnvs();
  invalidateAdminCredentialCache();
  store.clear();
});

describe("desafio de duas etapas", () => {
  it("o token de desafio não vira sessão e deixa de valer quando a senha muda", async () => {
    await setEnvPassword(ENV_PASSWORD);
    const cred = await getAdminCredentialState();
    const challenge = await signTwoFactorChallenge(cred.username, cred.passwordVersion);

    expect(await verifyTwoFactorChallenge(challenge)).toEqual({ username: "admin", passwordVersion: cred.passwordVersion });
    expect(await verifyAdminSessionToken(challenge)).toBeNull();
    expect(await verifyTwoFactorChallenge(`${challenge}x`)).toBeNull();

    // Trocar a senha invalida desafios pendentes.
    const changed = await updateAdminPassword(NEXT_PASSWORD);
    expect(changed.passwordVersion).not.toBe(cred.passwordVersion);
    expect(await verifyTwoFactorChallenge(challenge)).toBeNull();
    expect(await verifyTwoFactorChallenge(await signTwoFactorChallenge("admin", changed.passwordVersion))).not.toBeNull();
  });
});

describe("troca de senha pelo painel", () => {
  it("salva a nova senha, invalida as sessões antigas e mantém a nova após recarregar o cache", async () => {
    await setEnvPassword(ENV_PASSWORD);
    const initial = await getAdminCredentialState();
    expect(initial.source).toBe("env");
    const oldToken = await signAdminSession(initial.username, initial.passwordVersion);
    expect(await verifyAdminSessionToken(oldToken)).not.toBeNull();

    const changed = await updateAdminPassword(PANEL_PASSWORD);
    expect(changed.passwordVersion).not.toBe(initial.passwordVersion);
    expect(store.get("passwordHash")?.startsWith("scrypt:")).toBe(true);
    expect(store.has("envHashFingerprint")).toBe(true);

    const after = await getAdminCredentialState();
    expect(after.source).toBe("db");
    expect(after.passwordUpdatedAt).toBeInstanceOf(Date);
    expect(await checkAdminCredentials("admin", PANEL_PASSWORD)).toBe(true);
    expect(await checkAdminCredentials("admin", ENV_PASSWORD)).toBe(false);
    expect(await verifyAdminSessionToken(oldToken)).toBeNull();

    // Recarrega do "banco" (cache em memória zerado): a senha do painel continua valendo.
    invalidateAdminCredentialCache();
    const reloaded = await getAdminCredentialState();
    expect(reloaded.source).toBe("db");
    expect(reloaded.passwordVersion).toBe(changed.passwordVersion);
    expect(await checkAdminCredentials("admin", PANEL_PASSWORD)).toBe(true);

    const newToken = await signAdminSession(reloaded.username, reloaded.passwordVersion);
    expect(await verifyAdminSessionToken(newToken)).not.toBeNull();
  });

  it("volta a valer o ADMIN_PASSWORD_HASH do servidor quando o operador troca o .env", async () => {
    await setEnvPassword(ENV_PASSWORD);
    await updateAdminPassword(PANEL_PASSWORD);
    const panelToken = await signAdminSession("admin", (await getAdminCredentialState()).passwordVersion);

    // Operador troca o hash no Render/.env para recuperar o acesso.
    await setEnvPassword(NEXT_PASSWORD);
    const recovered = await getAdminCredentialState();
    expect(recovered.source).toBe("env");
    expect(await checkAdminCredentials("admin", NEXT_PASSWORD)).toBe(true);
    expect(await checkAdminCredentials("admin", PANEL_PASSWORD)).toBe(false);
    expect(await verifyAdminSessionToken(panelToken)).toBeNull();

    // O override antigo é apagado em segundo plano.
    await vi.waitFor(() => expect(store.has("passwordHash")).toBe(false));
    expect(store.has("passwordVersion")).toBe(false);
    expect(store.has("envHashFingerprint")).toBe(false);
  });

  it("encerrar outras sessões gira a versão sem mudar a senha", async () => {
    await setEnvPassword(ENV_PASSWORD);
    const envCred = await getAdminCredentialState();
    const first = await signAdminSession("admin", envCred.passwordVersion);
    const rotatedEnv = await rotateAdminSessionVersion();
    expect(rotatedEnv).not.toBe(envCred.passwordVersion);
    expect(await verifyAdminSessionToken(first)).toBeNull();
    expect(await getAdminCredentialState()).toMatchObject({ source: "env", passwordVersion: rotatedEnv });
    expect(await checkAdminCredentials("admin", ENV_PASSWORD)).toBe(true);

    // Com senha do painel ativa, gira a versão da senha sem trocá-la.
    const changed = await updateAdminPassword(PANEL_PASSWORD);
    const panelToken = await signAdminSession("admin", changed.passwordVersion);
    const rotatedPanel = await rotateAdminSessionVersion();
    expect(rotatedPanel).not.toBe(changed.passwordVersion);
    expect(await verifyAdminSessionToken(panelToken)).toBeNull();
    const cred = await getAdminCredentialState();
    expect(cred).toMatchObject({ source: "db", passwordVersion: rotatedPanel });
    expect(await checkAdminCredentials("admin", PANEL_PASSWORD)).toBe(true);
    expect(await verifyAdminSessionToken(await signAdminSession("admin", rotatedPanel))).not.toBeNull();
  });
});
