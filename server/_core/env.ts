// Chave privada ES256 (PKCS8 PEM) que assina os tokens de licença
function decodePrivateKey(raw: string) {
  const value = raw.trim();
  if (!value || value.startsWith("-----BEGIN")) return value.replace(/\\n/g, "\n");
  // Na hora de colar num painel web, traços e quebras de linha do PEM se perdem; base64 não.
  return Buffer.from(value.replace(/\s+/g, ""), "base64").toString("utf8");
}

export const ENV = {
  get appId() { return process.env.MANUS_PROJECT_ID ?? ""; },
  get cookieSecret() { return process.env.MANUS_JWT_SECRET ?? ""; },
  get databaseUrl() { return process.env.DATABASE_URL ?? ""; },
  get oAuthServerUrl() { return process.env.MANUS_OAUTH_API_URL ?? ""; },
  // Preserve the legacy hint when supplied; otherwise roles remain application data.
  get ownerOpenId() { return process.env.OWNER_OPEN_ID ?? ""; },
  get isProduction() { return process.env.NODE_ENV === "production"; },
  get forgeApiUrl() { return process.env.MANUS_API_URL ?? ""; },
  get forgeApiKey() { return process.env.MANUS_API_KEY ?? ""; },
  // Admin (app separado de gerenciamento de keys)
  get adminUsername() { return process.env.ADMIN_USERNAME ?? ""; },
  get adminPasswordHash() { return process.env.ADMIN_PASSWORD_HASH ?? ""; },
  get adminJwtSecret() { return process.env.ADMIN_JWT_SECRET ?? ""; },
  // Chave privada ES256 (PKCS8 PEM) que assina os tokens de licença
  get licensePrivateKey() { return decodePrivateKey(process.env.LICENSE_PRIVATE_KEY ?? ""); },
  // Origens extras liberadas no CORS (separadas por vírgula)
  get corsOrigins() { return (process.env.CORS_ORIGINS ?? "").split(",").map((value) => value.trim()).filter(Boolean); },
};
