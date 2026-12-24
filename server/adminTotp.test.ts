import { describe, expect, it } from "vitest";
import {
  base32Decode,
  base32Encode,
  buildOtpauthUri,
  generateRecoveryCodes,
  generateTotpCode,
  generateTotpSecret,
  hashRecoveryCode,
  hotp,
  isRecoveryCodeFormat,
  renderQrCodeSvg,
  verifyRecoveryCodeHash,
  verifyTotpCode,
} from "./_core/adminTotp";

describe("TOTP (RFC 6238 / RFC 4226)", () => {
  it("confere com os vetores oficiais e com o Base32", () => {
    const secret = Buffer.from("12345678901234567890", "ascii");
    expect(base32Encode(secret)).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    expect(base32Decode("gezd gnbv gy3t qojq gezd gnbv gy3t qojq").equals(secret)).toBe(true);
    expect(hotp(secret, 1, 8)).toBe("94287082");
    expect(hotp(secret, 1, 6)).toBe("287082");
    expect(generateTotpCode("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", 59_000)).toBe("287082");
  });

  it("gera segredo aleatório em Base32 com 32 caracteres", () => {
    const first = generateTotpSecret();
    const second = generateTotpSecret();
    expect(first).toMatch(/^[A-Z2-7]{32}$/);
    expect(second).not.toBe(first);
  });

  it("aceita a janela de 30 s e recusa reuso e código errado", () => {
    const secret = generateTotpSecret();
    const time = 1_800_000_000_000;
    const step = Math.floor(time / 1000 / 30);
    const code = generateTotpCode(secret, time);

    expect(verifyTotpCode(secret, code, { timeMs: time })).toEqual({ ok: true, step });
    expect(verifyTotpCode(secret, code, { timeMs: time + 30_000 })).toEqual({ ok: true, step });
    expect(verifyTotpCode(secret, code, { timeMs: time, lastUsedStep: step })).toEqual({ ok: false, reason: "replay" });
    expect(verifyTotpCode(secret, code, { timeMs: time + 90_000 })).toEqual({ ok: false, reason: "mismatch" });
    expect(verifyTotpCode(secret, "12ab56", { timeMs: time })).toEqual({ ok: false, reason: "format" });
    expect(verifyTotpCode(secret, "000000", { timeMs: time }).ok).toBe(false);
  });

  it("monta a URI otpauth e o SVG do QR Code sem serviço externo", () => {
    const secret = generateTotpSecret();
    const uri = buildOtpauthUri(secret, "admin");
    expect(uri).toContain("otpauth://totp/NXFPS%20Admin%3Aadmin?");
    expect(uri).toContain(`secret=${secret}`);
    expect(uri).toContain("issuer=NXFPS+Admin");
    expect(uri).toContain("algorithm=SHA1");
    expect(uri).toContain("digits=6");
    expect(uri).toContain("period=30");
    const svg = renderQrCodeSvg(uri);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("</svg>");
  });
});

describe("códigos de recuperação", () => {
  it("gera 8 códigos distintos no formato XXXXX-XXXXX", () => {
    const codes = generateRecoveryCodes();
    expect(codes).toHaveLength(8);
    expect(new Set(codes).size).toBe(8);
    for (const code of codes) {
      expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{5}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{5}$/);
      expect(isRecoveryCodeFormat(code)).toBe(true);
    }
    expect(isRecoveryCodeFormat("curto")).toBe(false);
  });

  it("salva só o hash com sal e aceita o código com ou sem hífen", () => {
    const [code] = generateRecoveryCodes(1);
    const stored = hashRecoveryCode(code);
    expect(stored).not.toContain(code);
    expect(stored).not.toContain(code.replace("-", ""));
    expect(verifyRecoveryCodeHash(code, stored)).toBe(true);
    expect(verifyRecoveryCodeHash(code.toLowerCase().replace("-", " "), stored)).toBe(true);
    expect(verifyRecoveryCodeHash("AAAAA-BBBBB", stored)).toBe(false);
    expect(verifyRecoveryCodeHash(code, "sem-formato")).toBe(false);
    expect(hashRecoveryCode(code)).not.toBe(stored);
  });
});
