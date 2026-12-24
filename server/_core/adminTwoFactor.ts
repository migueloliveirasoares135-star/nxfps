import { createHash } from "node:crypto";
import { deleteAdminSettings, readAdminSettings, writeAdminSettings } from "../db";
import { ENV } from "./env";
import {
  buildOtpauthUri,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  isRecoveryCodeFormat,
  renderQrCodeSvg,
  verifyRecoveryCodeHash,
  verifyTotpCode,
} from "./adminTotp";

const TOTP_ENABLED = "totpEnabled";
const TOTP_SECRET = "totpSecret";
const TOTP_PENDING = "totpPendingSecret";
const TOTP_LAST_STEP = "totpLastStep";
const TOTP_RECOVERY = "totpRecoveryCodes";
const TOTP_ENV_FINGERPRINT = "totpEnvFingerprint";
const TOTP_ALL_KEYS = [
  TOTP_ENABLED,
  TOTP_SECRET,
  TOTP_PENDING,
  TOTP_LAST_STEP,
  TOTP_RECOVERY,
  TOTP_ENV_FINGERPRINT,
];

export type TwoFactorStatus = { enabled: boolean; recoveryCodesRemaining: number };

type ResolvedState =
  | { enabled: false; recoveryCodesRemaining: number }
  | { enabled: true; secret: string; recoveryCodesRemaining: number };

function envHashFingerprint(): string {
  return createHash("sha256").update(ENV.adminPasswordHash).digest("hex").slice(0, 24);
}

function parseRecoveryHashes(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Resolve o estado do 2FA a partir das configurações lidas do banco.
 * Se o ADMIN_PASSWORD_HASH do servidor mudar (recuperação pelo Render), a 2FA é
 * resetada automaticamente — mesmo mecanismo de recuperação da senha do painel.
 */
async function resolveState(settings: Record<string, string>): Promise<ResolvedState> {
  const recoveryHashes = parseRecoveryHashes(settings[TOTP_RECOVERY]);
  if (settings[TOTP_ENABLED] !== "1" || !settings[TOTP_SECRET]) {
    return { enabled: false, recoveryCodesRemaining: recoveryHashes.length };
  }
  const storedFingerprint = settings[TOTP_ENV_FINGERPRINT];
  if (storedFingerprint && storedFingerprint !== envHashFingerprint()) {
    try {
      await deleteAdminSettings(TOTP_ALL_KEYS);
    } catch (error) {
      console.error("[Admin] ADMIN_PASSWORD_HASH mudou, mas falhou ao limpar 2FA antiga:", error);
    }
    return { enabled: false, recoveryCodesRemaining: 0 };
  }
  return { enabled: true, secret: settings[TOTP_SECRET], recoveryCodesRemaining: recoveryHashes.length };
}

/** Estado atual do 2FA (para a tela de Configurações e para decidir o login em duas etapas). */
export async function getTwoFactorStatus(): Promise<TwoFactorStatus> {
  const state = await resolveState(await readAdminSettings());
  return { enabled: state.enabled, recoveryCodesRemaining: state.recoveryCodesRemaining };
}

export function isTwoFactorEnabled(status: TwoFactorStatus): boolean {
  return status.enabled;
}

export type BeginTwoFactorSetupResult = { secret: string; otpauthUri: string; qrSvg: string };

/** Gera um segredo pendente e o QR Code; só passa a valer depois de confirmar com um código. */
export async function beginTwoFactorSetup(username: string): Promise<BeginTwoFactorSetupResult> {
  const secret = generateTotpSecret();
  await writeAdminSettings({ [TOTP_PENDING]: secret });
  const otpauthUri = buildOtpauthUri(secret, username);
  return { secret, otpauthUri, qrSvg: renderQrCodeSvg(otpauthUri) };
}

export type ConfirmTwoFactorResult =
  | { ok: true; recoveryCodes: string[] }
  | { ok: false; error: string };

export async function confirmTwoFactorSetup(code: string): Promise<ConfirmTwoFactorResult> {
  const settings = await readAdminSettings();
  if (settings[TOTP_ENABLED] === "1" && settings[TOTP_SECRET]) {
    return { ok: false, error: "A verificação em duas etapas já está ativada." };
  }
  const pendingSecret = settings[TOTP_PENDING];
  if (!pendingSecret) {
    return { ok: false, error: "A configuração expirou. Clique em ativar novamente para gerar outro QR Code." };
  }
  const verified = verifyTotpCode(pendingSecret, code);
  if (!verified.ok) {
    if (verified.reason === "replay") return { ok: false, error: "Esse código já foi usado. Use o próximo código que aparecer no app." };
    if (verified.reason === "format") return { ok: false, error: "Digite os 6 números do código que aparece no app." };
    return { ok: false, error: "Código incorreto. Confira se o horário do celular está automático e tente o código atual." };
  }
  const recoveryCodes = generateRecoveryCodes();
  const recoveryHashes = recoveryCodes.map((recoveryCode) => hashRecoveryCode(recoveryCode));
  await writeAdminSettings({
    [TOTP_ENABLED]: "1",
    [TOTP_SECRET]: pendingSecret,
    [TOTP_LAST_STEP]: String(verified.step),
    [TOTP_RECOVERY]: JSON.stringify(recoveryHashes),
    [TOTP_ENV_FINGERPRINT]: envHashFingerprint(),
  });
  await deleteAdminSettings([TOTP_PENDING]);
  return { ok: true, recoveryCodes };
}

/** Desativa o 2FA e apaga segredo, códigos de recuperação e pendências. */
export async function disableTwoFactor(): Promise<void> {
  await deleteAdminSettings(TOTP_ALL_KEYS);
}

export type VerifyTwoFactorResult =
  | { ok: true; method: "totp" }
  | { ok: true; method: "recovery"; remaining: number }
  | { ok: false; reason: "not_enabled" | "format" | "replay" | "mismatch" };

/**
 * Confere o código no login: aceita o código TOTP de 6 dígitos (uso único por janela)
 * ou um código de recuperação (que é consumido e removido do banco).
 */
export async function verifyTwoFactorLogin(code: string): Promise<VerifyTwoFactorResult> {
  const settings = await readAdminSettings();
  const state = await resolveState(settings);
  if (!state.enabled) return { ok: false, reason: "not_enabled" };

  const cleaned = code.trim();
  if (/^\d{6}$/.test(cleaned.replace(/\s+/g, ""))) {
    const parsedLastStep = Number.parseInt(settings[TOTP_LAST_STEP] ?? "", 10);
    const verified = verifyTotpCode(state.secret, cleaned, {
      lastUsedStep: Number.isFinite(parsedLastStep) ? parsedLastStep : undefined,
    });
    if (!verified.ok) return { ok: false, reason: verified.reason };
    await writeAdminSettings({ [TOTP_LAST_STEP]: String(verified.step) });
    return { ok: true, method: "totp" };
  }

  if (isRecoveryCodeFormat(cleaned)) {
    const hashes = parseRecoveryHashes(settings[TOTP_RECOVERY]);
    const index = hashes.findIndex((storedHash) => verifyRecoveryCodeHash(cleaned, storedHash));
    if (index < 0) return { ok: false, reason: "mismatch" };
    const remainingHashes = hashes.filter((_, position) => position !== index);
    await writeAdminSettings({ [TOTP_RECOVERY]: JSON.stringify(remainingHashes) });
    return { ok: true, method: "recovery", remaining: remainingHashes.length };
  }

  return { ok: false, reason: "mismatch" };
}
