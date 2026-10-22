// Trava de build: o app falha fechado se a pública embutida não for a contraparte da privada que
// assina o token, então publicar um instalador com a chave errada = todo cliente perde a licença na
// segunda abertura. Este check lê o bundle compilado (nunca um .env solto), imprime o fingerprint da
// chave que foi para o cliente e, se uma privada for apontada, exige que ela seja a contraparte.
//
//   node tools/check-license-key.mjs
//   LICENSE_PRIVATE_KEY_FILE=C:\caminho\license.pem node tools/check-license-key.mjs
//
// O arquivo apontado por LICENSE_PRIVATE_KEY_FILE é só lido para derivar a pública: o valor nunca é
// impresso. Saída são comprimentos e SHA-256 truncado.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash, createPrivateKey, createPublicKey } from "node:crypto";
import { resolve } from "node:path";

const DIST = resolve("dist");
const ENV_PROD = resolve(".env.production");

// O bundle carrega o PEM com "\\n" (Vite escapa a contra-barra do .env), então aqui um \n pode ser
// 1 ou 2 contra-barras. Troca por quebra de linha real e joga fora as que sobrarem: se sobrar uma
// colada na base64, a linha deixa de ser base64 e a chave some do check — foi assim que ele falhou
// uma vez por motivo errado.
const corpo = texto =>
  texto
    .replace(/\\+n/g, "\n")
    .replace(/[\\'"]/g, "")
    .replace(/\r/g, "")
    .split("\n")
    .map(l => l.trim())
    .filter(l => /^[A-Za-z0-9+/]+={0,2}$/.test(l))
    .join("");

const fp = b64 => createHash("sha256").update(b64).digest("hex").slice(0, 16);

function* arquivos(dir, ext) {
  let entradas;
  try {
    entradas = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entradas) {
    const full = `${dir}/${e.name}`;
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) yield* arquivos(full, ext);
    else if (st.isFile() && e.name.endsWith(ext)) yield full;
  }
}

const publicaDoBundle = (() => {
  const achadas = new Set();
  for (const file of arquivos(DIST, ".js")) {
    const texto = readFileSync(file, "utf8");
    for (const m of texto.matchAll(
      /-----BEGIN PUBLIC KEY-----[\s\S]{0,600}?-----END PUBLIC KEY-----/g
    ))
      achadas.add(corpo(m[0]));
  }
  return [...achadas].filter(Boolean);
})();

if (publicaDoBundle.length === 0) {
  console.error(
    "FALHOU: nenhum VITE_LICENSE_PUBLIC_KEY chegou ao bundle (dist/ vazio ou build não rodou). " +
      "Sem ela o app falha fechado e nenhuma licença fica ativa depois da segunda abertura " +
      "(client/src/lib/license.ts)."
  );
  process.exit(1);
}
if (publicaDoBundle.length > 1) {
  console.error(
    `FALHOU: o bundle tem ${publicaDoBundle.length} chaves públicas diferentes (build sujo?):\n  ` +
      publicaDoBundle.map(k => fp(k)).join("\n  ")
  );
  process.exit(1);
}

const embutida = publicaDoBundle[0];
console.log(`pública embutida no bundle: ${embutida.length} chars base64, fp ${fp(embutida)}`);

// O mesmo valor em .env.production tem de ser o que compilou: se divergir, o build usou outro env.
const linha = readFileSync(ENV_PROD, "utf8")
  .split(/\r?\n/)
  .find(l => l.startsWith("VITE_LICENSE_PUBLIC_KEY="));
const doEnv = corpo((linha ?? "").slice("VITE_LICENSE_PUBLIC_KEY=".length));
if (doEnv !== embutida) {
  console.error(
    `FALHOU: .env.production diz fp ${fp(doEnv || "vazio")} mas o bundle foi compilado com fp ${fp(embutida)}.`
  );
  process.exit(1);
}

const caminhoPrivada = process.env.LICENSE_PRIVATE_KEY_FILE;
if (!caminhoPrivada) {
  console.log("sem LICENSE_PRIVATE_KEY_FILE: não dá para conferir o par neste ambiente (CI).");
  console.log("Para conferir em casa: LICENSE_PRIVATE_KEY_FILE=<arquivo> node tools/check-license-key.mjs");
  process.exit(0);
}

const privada = readFileSync(caminhoPrivada, "utf8");
let derivada;
try {
  const pem = privada.replace(/\\+n/g, "\n").replace(/^["']|["'],?$/gm, "").trim();
  const base64 = pem.includes("-----BEGIN") ? pem : Buffer.from(privada.replace(/\s+/g, ""), "base64").toString("utf8");
  derivada = corpo(
    createPublicKey(createPrivateKey(base64)).export({ type: "spki", format: "pem" }).toString()
  );
} catch (e) {
  console.error(`FALHOU: LICENSE_PRIVATE_KEY_FILE não parseia como chave privada (${e.message.slice(0, 40)}).`);
  process.exit(1);
}

console.log(`pública derivada da privada apontada: fp ${fp(derivada)}`);
if (derivada !== embutida) {
  console.error(
    "\nFALHOU: a privada NÃO é a contraparte da pública embutida no app. Com esta combinação o " +
      "cliente ativa, abre de novo e perde a licença, porque verifyLicenseToken() falha e " +
      "validateStoredLicense() devolve null.\n" +
      "Ou cole esta privada no Render, ou embuta a pública correspondente e rebuilde."
  );
  process.exit(1);
}
console.log("par confere: o app do cliente aceita os tokens que esta privada assina.");
