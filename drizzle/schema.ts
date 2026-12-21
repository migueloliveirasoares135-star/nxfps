import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const licenses = mysqlTable("licenses", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 32 }).notNull().unique(),
  plan: mysqlEnum("plan", ["Essencial", "Pro", "Ultimate"]).default("Pro").notNull(),
  status: mysqlEnum("status", ["Pendente", "Ativa", "Revogada", "Expirada"]).default("Pendente").notNull(),
  hwid: varchar("hwid", { length: 128 }),
  activatedAt: timestamp("activatedAt"),
  /** Data final. Para keys novas é calculada na primeira ativação (activatedAt + durationDays). */
  expiresAt: timestamp("expiresAt"),
  /** Duração em dias contada a partir da ativação. null + expiresAt null = Lifetime. */
  durationDays: int("durationDays"),
  lastSeenAt: timestamp("lastSeenAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type License = typeof licenses.$inferSelect;
export type InsertLicense = typeof licenses.$inferInsert;

/** Registro de auditoria das ações administrativas e tentativas de login. */
export const auditLogs = mysqlTable("auditLogs", {
  id: int("id").autoincrement().primaryKey(),
  actor: varchar("actor", { length: 64 }).notNull(),
  action: varchar("action", { length: 64 }).notNull(),
  licenseId: int("licenseId"),
  licenseKey: varchar("licenseKey", { length: 32 }),
  detail: text("detail"),
  ip: varchar("ip", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;

/**
 * Configurações internas do admin (senha alterada pelo painel e versão de sessão).
 * A tabela também é criada automaticamente pelo servidor na primeira leitura.
 */
export const adminSettings = mysqlTable("adminSettings", {
  k: varchar("k", { length: 64 }).primaryKey(),
  v: text("v").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
