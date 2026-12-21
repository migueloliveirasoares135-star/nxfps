import { and, desc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { randomInt } from "node:crypto";
import { drizzle } from "drizzle-orm/mysql2";
import { LICENSE_LOGOUT_LOCK_HWID } from "@shared/const";
import { InsertUser, adminSettings, auditLogs, licenses, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
// Bancos que exigem TLS (TiDB Cloud) recebem o parametro ssl na propria DATABASE_URL.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export type License = typeof licenses.$inferSelect;

export type ActivationResult =
  | { ok: true; license: License; released: string[] }
  | { ok: false; code: "DATABASE_UNAVAILABLE" | "NOT_FOUND" | "REVOKED" | "EXPIRED" | "HWID_MISMATCH" | "RESET_REQUIRED" };

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Ativa (ou revalida) uma key para um HWID.
 * O vínculo é feito num único UPDATE condicional (hwid vazio OU igual), então dois
 * dispositivos ativando ao mesmo tempo não conseguem ficar com a mesma key.
 * A validade de keys novas começa a contar na primeira ativação.
 */
export async function activateLicense(rawKey: string, hwid: string): Promise<ActivationResult> {
  const db = await getDb();
  if (!db) return { ok: false, code: "DATABASE_UNAVAILABLE" };

  const normalizedKey = rawKey.trim().toUpperCase();
  const normalizedHwid = hwid.trim().slice(0, 128);
  const [license] = await db.select().from(licenses).where(eq(licenses.key, normalizedKey)).limit(1);

  if (!license) return { ok: false, code: "NOT_FOUND" };
  if (license.status === "Revogada") return { ok: false, code: "REVOKED" };

  const now = new Date();
  if (license.expiresAt && license.expiresAt.getTime() <= now.getTime()) {
    await db.update(licenses).set({ status: "Expirada", lastSeenAt: now })
      .where(and(eq(licenses.id, license.id), ne(licenses.status, "Revogada")));
    return { ok: false, code: "EXPIRED" };
  }

  // Depois de "Sair da key", nem o mesmo PC volta a entrar sozinho: só o reset do admin libera.
  if (license.hwid === LICENSE_LOGOUT_LOCK_HWID) return { ok: false, code: "RESET_REQUIRED" };
  if (license.hwid && license.hwid !== normalizedHwid) return { ok: false, code: "HWID_MISMATCH" };

  const expiresAt = license.expiresAt
    ?? (license.durationDays ? new Date(now.getTime() + license.durationDays * DAY_MS) : null);

  await db.update(licenses).set({
    status: "Ativa",
    hwid: normalizedHwid,
    activatedAt: license.activatedAt ?? now,
    expiresAt,
    lastSeenAt: now,
  }).where(and(
    eq(licenses.id, license.id),
    ne(licenses.status, "Revogada"),
    or(isNull(licenses.hwid), eq(licenses.hwid, normalizedHwid)),
  ));

  // Relê para saber quem realmente ficou com a key (outro dispositivo pode ter ganhado a corrida).
  const [updated] = await db.select().from(licenses).where(eq(licenses.id, license.id)).limit(1);
  if (!updated) return { ok: false, code: "NOT_FOUND" };
  if (updated.status === "Revogada") return { ok: false, code: "REVOKED" };
  if (updated.hwid !== normalizedHwid) return { ok: false, code: "HWID_MISMATCH" };

  // Um painel, uma key: qualquer outra key ativa nesse mesmo HWID volta a Pendente.
  // expiresAt é preservado para não reiniciar o prazo de keys cobradas por tempo.
  const others = await db.select({ key: licenses.key }).from(licenses).where(and(
    eq(licenses.hwid, normalizedHwid),
    ne(licenses.id, updated.id),
    eq(licenses.status, "Ativa"),
  ));
  if (others.length > 0) {
    await db.update(licenses).set({ status: "Pendente", hwid: null, lastSeenAt: now }).where(and(
      eq(licenses.hwid, normalizedHwid),
      ne(licenses.id, updated.id),
      eq(licenses.status, "Ativa"),
    ));
  }

  // Confere de novo: em ativações simultâneas de keys diferentes no mesmo HWID,
  // a liberação de um lado pode ter desfeito o vínculo recém-criado do outro.
  const [finalLicense] = await db.select().from(licenses).where(eq(licenses.id, updated.id)).limit(1);
  if (!finalLicense) return { ok: false, code: "NOT_FOUND" };
  if (finalLicense.status === "Revogada") return { ok: false, code: "REVOKED" };
  if (finalLicense.status !== "Ativa" || finalLicense.hwid !== normalizedHwid) {
    return { ok: false, code: "HWID_MISMATCH" };
  }

  return { ok: true, license: finalLicense, released: others.map((other) => other.key) };
}

export type DeactivationResult =
  | { ok: true }
  | { ok: false; code: "DATABASE_UNAVAILABLE" | "NOT_FOUND" | "REVOKED" | "HWID_MISMATCH" };

/**
 * Compatibilidade com clientes antigos ("sair da key" no painel).
 * O logout agora é só local: o HWID continua vinculado e apenas o reset do admin
 * move a key para outro PC. Mantido para não quebrar quem ainda chama a rota.
 */
export async function deactivateLicense(rawKey: string, hwid: string): Promise<DeactivationResult> {
  const db = await getDb();
  if (!db) return { ok: false, code: "DATABASE_UNAVAILABLE" };

  const normalizedKey = rawKey.trim().toUpperCase();
  const normalizedHwid = hwid.trim().slice(0, 128);
  const [license] = await db.select().from(licenses).where(eq(licenses.key, normalizedKey)).limit(1);

  if (!license) return { ok: false, code: "NOT_FOUND" };
  if (license.status === "Revogada") return { ok: false, code: "REVOKED" };
  if (!license.hwid || license.hwid !== normalizedHwid) return { ok: false, code: "HWID_MISMATCH" };

  await db.update(licenses).set({ lastSeenAt: new Date() })
    .where(and(eq(licenses.id, license.id), eq(licenses.hwid, normalizedHwid)));

  return { ok: true };
}

export type LogoutLockResult =
  | { ok: true }
  | { ok: false; code: "DATABASE_UNAVAILABLE" | "NOT_FOUND" | "REVOKED" | "EXPIRED" | "HWID_MISMATCH" };

/**
 * "Sair da key" de verdade: trava a key para login mesmo neste PC.
 * O HWID original é trocado pela marca de reset pendente e o status volta a Pendente;
 * a partir daí `activateLicense` responde RESET_REQUIRED até o admin resetar o HWID.
 */
export async function lockLicenseOnLogout(rawKey: string, hwid: string): Promise<LogoutLockResult> {
  const db = await getDb();
  if (!db) return { ok: false, code: "DATABASE_UNAVAILABLE" };

  const normalizedKey = rawKey.trim().toUpperCase();
  const normalizedHwid = hwid.trim().slice(0, 128);
  const [license] = await db.select().from(licenses).where(eq(licenses.key, normalizedKey)).limit(1);

  if (!license) return { ok: false, code: "NOT_FOUND" };
  if (license.status === "Revogada") return { ok: false, code: "REVOKED" };

  const now = new Date();
  if (license.expiresAt && license.expiresAt.getTime() <= now.getTime()) {
    await db.update(licenses).set({ status: "Expirada", lastSeenAt: now })
      .where(and(eq(licenses.id, license.id), ne(licenses.status, "Revogada")));
    return { ok: false, code: "EXPIRED" };
  }

  // Já travada por um clique anterior: idempotente.
  if (license.hwid === LICENSE_LOGOUT_LOCK_HWID) return { ok: true };
  // Só o PC que está com a key pode sair dela. Sem HWID (key resetada pelo admin) também trava.
  if (license.hwid && license.hwid !== normalizedHwid) return { ok: false, code: "HWID_MISMATCH" };

  await db.update(licenses).set({
    status: "Pendente",
    hwid: LICENSE_LOGOUT_LOCK_HWID,
    lastSeenAt: now,
  }).where(and(
    eq(licenses.id, license.id),
    ne(licenses.status, "Revogada"),
    or(isNull(licenses.hwid), eq(licenses.hwid, normalizedHwid), eq(licenses.hwid, LICENSE_LOGOUT_LOCK_HWID)),
  ));

  const [updated] = await db.select().from(licenses).where(eq(licenses.id, license.id)).limit(1);
  if (!updated) return { ok: false, code: "NOT_FOUND" };
  if (updated.hwid !== LICENSE_LOGOUT_LOCK_HWID) return { ok: false, code: "HWID_MISMATCH" };
  return { ok: true };
}

const keyAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeLicenseKey() {
  const segment = () => Array.from({ length: 4 }, () => keyAlphabet[randomInt(0, keyAlphabet.length)]).join("");
  return `NXF${randomInt(1, 10)}-${segment()}-${segment()}-${segment()}`;
}

/** Lista as licenças já com o status efetivo (uma key vencida aparece como Expirada). */
export async function listLicenses() {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const rows = await db.select().from(licenses).orderBy(desc(licenses.createdAt));
  const now = Date.now();
  return rows.map((row) =>
    row.expiresAt && row.expiresAt.getTime() <= now && row.status !== "Revogada"
      ? { ...row, status: "Expirada" as const }
      : row,
  );
}

function isDuplicateKeyError(error: unknown) {
  const code = (error as { code?: string; cause?: { code?: string } } | null);
  return code?.code === "ER_DUP_ENTRY" || code?.cause?.code === "ER_DUP_ENTRY";
}

export async function createLicense(plan: "Essencial" | "Pro" | "Ultimate", durationDays: number | null) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");

  for (let attempt = 0; attempt < 5; attempt++) {
    const key = makeLicenseKey();
    try {
      await db.insert(licenses).values({ key, plan, status: "Pendente", durationDays });
    } catch (error) {
      if (isDuplicateKeyError(error)) continue;
      throw error;
    }
    const [created] = await db.select().from(licenses).where(eq(licenses.key, key)).limit(1);
    return created;
  }
  throw new Error("Não foi possível gerar uma key única");
}

export async function resetLicenseHwid(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const [license] = await db.select().from(licenses).where(eq(licenses.id, id)).limit(1);
  if (!license) return undefined;
  const expired = Boolean(license.expiresAt && license.expiresAt.getTime() <= Date.now());
  await db.update(licenses).set({
    hwid: null,
    lastSeenAt: null,
    status: license.status === "Revogada" ? "Revogada" : expired ? "Expirada" : "Pendente",
  }).where(eq(licenses.id, id));
  const [row] = await db.select().from(licenses).where(eq(licenses.id, id)).limit(1);
  return row;
}

/** Consulta mínima para o serviço externo de reset; não retorna HWID nem credenciais. */
export async function findLicenseForReset(rawKey: string) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  // O banco guarda a key com hífen (NXF1-ABCD-EFGH-IJKL). Aceita com ou sem hífen.
  const digits = rawKey.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const normalizedKey = digits.length === 16 ? digits.replace(/(.{4})(?=.)/g, "$1-") : rawKey.trim().toUpperCase();
  const [license] = await db.select({
    id: licenses.id,
    key: licenses.key,
    status: licenses.status,
    expiresAt: licenses.expiresAt,
  }).from(licenses).where(eq(licenses.key, normalizedKey)).limit(1);
  if (!license) return undefined;
  const expired = Boolean(license.expiresAt && license.expiresAt.getTime() <= Date.now());
  return {
    id: license.id,
    key: license.key,
    status: expired && license.status !== "Revogada" ? "Expirada" as const : license.status,
    eligible: license.status !== "Revogada" && !expired,
  };
}

/** Reset por key para uma ponte server-to-server autenticada; mantém a operação idempotente. */
export async function resetLicenseHwidByKey(rawKey: string) {
  const license = await findLicenseForReset(rawKey);
  if (!license) return undefined;
  return resetLicenseHwid(license.id);
}

export async function revokeLicense(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.update(licenses).set({ status: "Revogada" }).where(eq(licenses.id, id));
  const [row] = await db.select().from(licenses).where(eq(licenses.id, id)).limit(1);
  return row;
}

export async function writeAudit(entry: {
  actor: string;
  action: string;
  licenseId?: number | null;
  licenseKey?: string | null;
  detail?: string | null;
  ip?: string | null;
}) {
  try {
    const db = await getDb();
    if (!db) return;
    await db.insert(auditLogs).values({
      actor: entry.actor.slice(0, 64),
      action: entry.action.slice(0, 64),
      licenseId: entry.licenseId ?? null,
      licenseKey: entry.licenseKey ?? null,
      detail: entry.detail ?? null,
      ip: entry.ip?.slice(0, 64) ?? null,
    });
  } catch (error) {
    // Auditoria nunca deve derrubar a ação principal.
    console.error("[Audit] Falha ao registrar:", error);
  }
}

export async function listAudit(limit = 100) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt), desc(auditLogs.id)).limit(limit);
}

// ===== Configurações do admin (tabela adminSettings) =====

let adminSettingsTableReady: Promise<void> | null = null;

function errorCode(error: unknown): string | undefined {
  const value = error as { code?: string; cause?: { code?: string } } | null;
  return value?.code ?? value?.cause?.code;
}

async function adminSettingsTableExists(db: NonNullable<Awaited<ReturnType<typeof getDb>>>) {
  try {
    await db.select({ k: adminSettings.k }).from(adminSettings).limit(1);
    return true;
  } catch (error) {
    const code = errorCode(error);
    if (code === "ER_NO_SUCH_TABLE" || code === "42S02") return false;
    throw error;
  }
}

/** Cria a tabela adminSettings na primeira utilização; idempotente e repetida se falhar. */
async function ensureAdminSettingsTable() {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  if (!adminSettingsTableReady) {
    adminSettingsTableReady = db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`adminSettings\` (
        \`k\` varchar(64) NOT NULL,
        \`v\` text NOT NULL,
        \`updatedAt\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (\`k\`)
      )
    `).then(() => undefined).catch(async (createError) => {
      adminSettingsTableReady = null;
      // Sem permissão de CREATE, mas a tabela pode já existir de um deploy anterior.
      if (await adminSettingsTableExists(db)) return;
      throw createError;
    });
  }
  await adminSettingsTableReady;
}

/**
 * Lê as configurações do admin.
 * Sem DATABASE_URL (dev/testes locais) devolve vazio; com banco configurado, qualquer
 * falha é propagada para o login falhar fechado em vez de aceitar o hash antigo do .env.
 * Única exceção: banco sem permissão de CREATE e sem a tabela (nunca houve senha salva
 * pelo painel) — aí o hash do .env continua sendo a única fonte possível.
 */
export async function readAdminSettings(): Promise<Record<string, string>> {
  const db = await getDb();
  if (!db) {
    if (process.env.DATABASE_URL) throw new Error("Database is not available");
    return {};
  }
  try {
    await ensureAdminSettingsTable();
  } catch (error) {
    if (!(await adminSettingsTableExists(db))) {
      const code = errorCode(error);
      const denied = code === "ER_TABLEACCESS_DENIED_ERROR"
        || code === "ER_DBACCESS_DENIED_ERROR"
        || code === "ER_SPECIFIC_ACCESS_DENIED_ERROR";
      if (denied) {
        console.error("[Admin] Banco não permitiu criar adminSettings; usando ADMIN_PASSWORD_HASH do .env:", error);
        return {};
      }
      throw error;
    }
  }
  const rows = await db.select().from(adminSettings);
  return Object.fromEntries(rows.map((row) => [row.k, row.v]));
}

/** Grava (ou substitui) várias chaves de adminSettings numa transação. */
export async function writeAdminSettings(values: Record<string, string>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await ensureAdminSettingsTable();
  const entries = Object.entries(values);
  if (entries.length === 0) return;
  await db.transaction(async (tx) => {
    for (const [k, v] of entries) {
      await tx.insert(adminSettings).values({ k, v }).onDuplicateKeyUpdate({ set: { v } });
    }
  });
}

/** Remove chaves de adminSettings. */
export async function deleteAdminSettings(keys: string[]): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  if (keys.length === 0) return;
  await ensureAdminSettingsTable();
  await db.delete(adminSettings).where(inArray(adminSettings.k, keys));
}
