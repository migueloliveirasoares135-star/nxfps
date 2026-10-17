// Gera o par de chaves ES256 que assina/valida o token de licença.
//  - LICENSE_PRIVATE_KEY  -> só no servidor (segredo!)
//  - VITE_LICENSE_PUBLIC_KEY -> embutida no app do cliente (pública)
import { generateKeyPairSync } from "node:crypto";

const { privateKey, publicKey } = generateKeyPairSync("ec", {
  namedCurve: "P-256",
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

const oneLine = (pem) => pem.trim().replace(/\n/g, "\\n");

console.log("\nServidor (.env) — NÃO compartilhe:\n");
console.log(`LICENSE_PRIVATE_KEY="${oneLine(privateKey)}"`);
console.log("\nApp do cliente (build do desktop):\n");
console.log(`VITE_LICENSE_PUBLIC_KEY="${oneLine(publicKey)}"`);
