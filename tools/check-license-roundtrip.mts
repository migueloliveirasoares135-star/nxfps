// Prova de ponta a ponta do par de licença, com o código que roda em produção:
// assina com signLicenseToken() do servidor e confere com o mesmo jose/importSPKI + mesmas
// checagens de payload que client/src/lib/licenseToken.ts faz no PC do cliente.
//
//   npx tsx tools/check-license-roundtrip.mts <arquivo-com-a-privada> [<segunda-privada-errada>]
//
// Nunca imprime chave nem token: só comprimentos, fingerprint da pública e veredito.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { importSPKI, jwtVerify } from "jose";

const [caminhoPrivada, caminhoErrada] = process.argv.slice(2);
if (!caminhoPrivada) {
  console.error("uso: npx tsx tools/check-license-roundtrip.mts <privada> [privada-que-nao-deve-bater]");
  process.exit(2);
}

process.env.LICENSE_PRIVATE_KEY = readFileSync(caminhoPrivada, "utf8").trim();
const { signLicenseToken } = await import("../server/_core/licenseToken.ts");

// A pública é a que compila para dentro do instalador (.env.production da raiz do repo).
// O cliente lê import.meta.env, que não existe aqui, então repito a normalização dele byte a byte.
const linha = readFileSync(".env.production", "utf8")
  .split(/\r?\n/)
  .find(l => l.startsWith("VITE_LICENSE_PUBLIC_KEY="));
if (!linha) {
  console.error("FALHOU: .env.production sem VITE_LICENSE_PUBLIC_KEY.");
  process.exit(1);
}
const publica = linha.slice("VITE_LICENSE_PUBLIC_KEY=".length).replace(/\\n/g, "\n").trim();
// O fingerprint é o mesmo que tools/check-license-key.mjs imprime: só o corpo base64, sem os
// cabeçalhos do PEM. Dois scripts com duas bases diferentes já confundiu a leitura aqui.
const corpo = publica
  .split("\n")
  .map(l => l.trim())
  .filter(l => l && !l.startsWith("-----"))
  .join("");
const fp = createHash("sha256").update(corpo).digest("hex").slice(0, 16);
console.log(`pública do .env.production: ${corpo.length} chars base64, fp ${fp}`);

const chave = "NXF9-ROUND-TRIP-TESTE";
const hwid = "HWID-LOCAL-ROUNDTRIP-0001";

async function assinaEConfere(fonte: string) {
  const token = await signLicenseToken({ key: chave, hwid, plan: "lifetime", expiresAt: null });
  if (!token) return console.log(`${fonte}: o servidor devolveu null (sem chave configurada).`);
  let resultado = "assinatura inválida";
  try {
    const { payload } = await jwtVerify(token, await importSPKI(publica, "ES256"), {
      algorithms: ["ES256"],
    });
    const ok = payload.sub === chave && payload.hwid === hwid && typeof payload.plan === "string";
    resultado = ok ? `CONFERE (sub/hwid/plan batem, exp +${Math.round(((payload.exp ?? 0) - Math.floor(Date.now() / 1000)) / 86400)} dias)` : "claims erradas";
  } catch (e) {
    resultado = `rejeitada: ${(e as Error).name}`;
  }
  console.log(`${fonte}: token ${token.length} chars -> ${resultado}`);
  return resultado;
}

const veredito = await assinaEConfere("privada apontada");
if (veredito === "CONFERE (sub/hwid/plan batem, exp +7 dias)")
  console.log("=> este é o par que o app publicado aceita; cole esta privada no servidor.");
else
  console.log("=> com esta privada o cliente ativa e perde a licença na próxima abertura.");

if (caminhoErrada) {
  process.env.LICENSE_PRIVATE_KEY = readFileSync(caminhoErrada, "utf8").trim();
  await assinaEConfere("privada do arquivo extra");
  console.log("=> esta outra privada existe no PC e NÃO valida na pública embutida: é a armadilha.");
}
