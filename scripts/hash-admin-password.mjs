// Gera ADMIN_PASSWORD_HASH (scrypt) e um ADMIN_JWT_SECRET aleatório.
// Uso: pnpm admin:hash            (pergunta a senha)
//      pnpm admin:hash "minha senha"
import { randomBytes, scrypt } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

let password = process.argv[2];
if (!password) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  password = await rl.question("Senha do admin (mín. 12 caracteres): ");
  rl.close();
}
if (!password || password.length < 12) {
  console.error("Use uma senha com pelo menos 12 caracteres.");
  process.exit(1);
}

const salt = randomBytes(16);
const hash = await scryptAsync(password, salt, 64);

console.log("\nCole no .env do servidor:\n");
console.log("ADMIN_USERNAME=admin");
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString("hex")}:${hash.toString("hex")}`);
console.log(`ADMIN_JWT_SECRET=${randomBytes(48).toString("hex")}`);
