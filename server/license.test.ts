import { generateKeyPairSync } from "node:crypto";
import { importSPKI, jwtVerify } from "jose";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hashPassword, verifyPassword } from "./_core/adminAuth";
import { signLicenseToken } from "./_core/licenseToken";
import { rateLimit, resetRateLimit } from "./_core/rateLimit";
import { makeLicenseKey } from "./db";

afterEach(() => { vi.unstubAllEnvs(); });

describe("senha do admin", () => {
  it("aceita a senha certa e rejeita a errada", async () => {
    const stored = await hashPassword("uma-senha-bem-longa");
    expect(stored.startsWith("scrypt:")).toBe(true);
    expect(await verifyPassword("uma-senha-bem-longa", stored)).toBe(true);
    expect(await verifyPassword("outra-senha", stored)).toBe(false);
  });

  it("rejeita hash malformado", async () => {
    expect(await verifyPassword("x", "")).toBe(false);
    expect(await verifyPassword("x", "md5:aa:bb")).toBe(false);
  });
});

describe("rate limit", () => {
  it("bloqueia depois do limite e libera ao resetar", () => {
    const key = "teste-rate-limit";
    resetRateLimit(key);
    expect(rateLimit(key, 2, 60_000)).toBe(true);
    expect(rateLimit(key, 2, 60_000)).toBe(true);
    expect(rateLimit(key, 2, 60_000)).toBe(false);
    resetRateLimit(key);
    expect(rateLimit(key, 2, 60_000)).toBe(true);
  });
});

describe("key de licença", () => {
  it("segue o formato NXFn-XXXX-XXXX-XXXX", () => {
    for (let i = 0; i < 50; i++) expect(makeLicenseKey()).toMatch(/^NXF[1-9]-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  });
});

describe("token de licença", () => {
  const pair = () => generateKeyPairSync("ec", {
    namedCurve: "P-256",
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });

  it("é assinado com ES256 e confere com a chave pública", async () => {
    const { privateKey, publicKey } = pair();
    vi.stubEnv("LICENSE_PRIVATE_KEY", privateKey);
    const token = await signLicenseToken({ key: "NXF1-AAAA-BBBB-CCCC", hwid: "NXF-123", plan: "Pro", expiresAt: null });
    expect(token).toBeTruthy();
    const { payload } = await jwtVerify(token!, await importSPKI(publicKey, "ES256"), { algorithms: ["ES256"] });
    expect(payload.sub).toBe("NXF1-AAAA-BBBB-CCCC");
    expect(payload.hwid).toBe("NXF-123");
    expect(payload.plan).toBe("Pro");
  });

  it("expira junto com a licença quando ela vence antes dos 7 dias", async () => {
    const { privateKey, publicKey } = pair();
    vi.stubEnv("LICENSE_PRIVATE_KEY", privateKey);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    const token = await signLicenseToken({ key: "NXF1-AAAA-BBBB-CCCC", hwid: "NXF-123", plan: "Pro", expiresAt });
    const { payload } = await jwtVerify(token!, await importSPKI(publicKey, "ES256"));
    expect(payload.exp).toBe(Math.floor(expiresAt.getTime() / 1000));
  });

  it("não assina nada sem chave privada configurada", async () => {
    vi.stubEnv("LICENSE_PRIVATE_KEY", "");
    expect(await signLicenseToken({ key: "k", hwid: "h", plan: "Pro", expiresAt: null })).toBeNull();
  });
});
