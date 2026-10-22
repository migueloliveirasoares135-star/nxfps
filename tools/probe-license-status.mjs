// Sonda o servidor em produção e responde a única pergunta que importa antes de distribuir key:
// o LICENSE_PRIVATE_KEY que está lá forma par com a pública embutida neste build?
//
//   node tools/probe-license-status.mjs                  # produção
//   NXFPS_API=http://127.0.0.1:3210 node tools/probe-license-status.mjs
//
// Só circula fingerprint. O servidor nunca devolve chave, e o valor local é lido do
// .env.production da raiz (a mesma fonte que compilou o instalador), não digitado na mão.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const BASE = process.env.NXFPS_API ?? "https://nxfps.onrender.com";

const linha = readFileSync(resolve(".env.production"), "utf8")
  .split(/\r?\n/)
  .find(l => l.startsWith("VITE_LICENSE_PUBLIC_KEY="));
if (!linha) {
  console.error("FALHOU: .env.production sem VITE_LICENSE_PUBLIC_KEY (rode da raiz do repositório).");
  process.exit(1);
}
const corpo = linha
  .slice("VITE_LICENSE_PUBLIC_KEY=".length)
  .replace(/\\+n/g, "\n")
  .replace(/[\\'"]/g, "")
  .split("\n")
  .map(l => l.trim())
  .filter(l => l && !l.startsWith("-----"))
  .join("");
const fpLocal = createHash("sha256").update(corpo).digest("hex").slice(0, 16);
console.log(`pública deste build: ${corpo.length} chars base64, fp ${fpLocal}`);

const url = `${BASE}/api/trpc/license.status`;
const r = await fetch(url, { headers: { Accept: "application/json" } });
const texto = await r.text();
if (!r.ok) {
  console.log(`HTTP ${r.status} em ${url}`);
  console.log(texto.slice(0, 300));
  console.log("=> o servidor alvo ainda não tem license.status (commit mais novo que o deploy dele).");
  process.exit(1);
}
const json = JSON.parse(texto)?.result?.data?.json ?? {};
console.log(`servidor ${BASE}:`, JSON.stringify(json));
const fp = json.publicKeyFingerprint;
if (fp == null)
  console.log("=> sem LICENSE_PRIVATE_KEY no environment: ativação cai em PRECONDITION_FAILED.");
else if (fp === "invalid")
  console.log("=> há valor no environment, mas ele não parseia como chave privada ES256.");
else if (fp === fpLocal)
  console.log("=> PAR CORRETO no ar: os tokens deste servidor validam no app deste build.");
else
  console.log(`=> PAR ERRADO no ar: servidor assina com ${fp}, app aceita ${fpLocal}. Cole a privada certa.`);
process.exit(fp === fpLocal ? 0 : 1);
