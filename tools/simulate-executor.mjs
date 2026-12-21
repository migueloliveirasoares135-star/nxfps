// Testa de verdade o script que o executor gera, extraindo RUNNER_HEAD/RUNNER_TAIL do Rust para
// não testar uma cópia que divergiu. A única diferença é a checagem de administração, trocada por
// $true para não abrir UAC na sua tela: tudo aqui escreve em HKCU, que não precisa de elevação.
// Roda:  node scripts/simulate-executor.mjs   (não aplica nada em chave do sistema)
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const rust = readFileSync(join(ROOT, "src-tauri/src/executor.rs"), "utf8");
const head = /const RUNNER_HEAD: &str = r#"([\s\S]*?)"#;/;
const tail = /const RUNNER_TAIL: &str = r#"([\s\S]*?)"#;/;
const RUNNER_HEAD = rust.match(head)[1];
let RUNNER_TAIL = rust.match(tail)[1];
RUNNER_TAIL = RUNNER_TAIL.replace(
  "$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)",
  "$isAdmin = $true"
);

const sandbox = join(ROOT, ".executor-simulacao");
rmSync(sandbox, { recursive: true, force: true });
mkdirSync(sandbox, { recursive: true });

const KEY = "HKCU\\Software\\NXFPSTest";
const regFile = join(sandbox, "01 - Escreve valor.reg");
// O BOM faz diferença: sem ele o reg.exe recusa o arquivo, e o teste acusaria o executor.
writeFileSync(
  regFile,
  Buffer.concat([
    Buffer.from([0xff, 0xfe]),
    Buffer.from(
      'Windows Registry Editor Version 5.00\r\n\r\n[HKEY_CURRENT_USER\\Software\\NXFPSTest]\r\n"FromReg"=dword:00000001\r\n',
      "utf16le"
    ),
  ])
);
const batFile = join(sandbox, "02 - Escreve com pause.bat");
writeFileSync(
  batFile,
  `@echo off\r\nreg add "${KEY}" /v FromBat /t REG_SZ /d 1 /f >nul\r\npause\r\n`,
  "latin1"
);
const badFile = join(sandbox, "03 - Reg invalido.reg");
writeFileSync(badFile, "isso nao e um arquivo .reg\n", "latin1");

// Mesma linha que o Rust monta:  $jobs += @{ kind = 'reg'; path = 'C:\..'; id = '0' }
const quote = value => `'${value.replace(/'/g, "''")}'`;
const kindOf = path =>
  path.endsWith(".reg") ? "reg" : path.endsWith(".ps1") ? "ps1" : "bat";
const scriptPath = join(sandbox, "nxfps-optimize.ps1");
const resultFile = join(process.env.TEMP, "nxfps-optimize.json");

function round(paths) {
  const jobs = paths
    .map(
      (path, index) =>
        `$jobs += @{ kind = '${kindOf(path)}'; path = ${quote(path)}; cwd = ${quote(sandbox)}; id = '${index}' }\n`
    )
    .join("");
  writeFileSync(
    scriptPath,
    Buffer.concat([
      Buffer.from([0xef, 0xbb, 0xbf]),
      Buffer.from(RUNNER_HEAD + jobs + RUNNER_TAIL, "utf8"),
    ])
  );
  if (existsSync(resultFile)) rmSync(resultFile);
  const stdout = execFileSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-ExecutionPolicy",
      "Bypass",
      "-WindowStyle",
      "Hidden",
      "-File",
      scriptPath,
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
  );
  const text = stdout.trim().replace(/^/, "");
  console.log("SAIDA BRUTA:", text);
  const parsed = JSON.parse(text);
  // O as_array() do Rust so ve as linhas se o PowerShell mantiver a chave results como array.
  console.log(
    "canceled:",
    parsed.canceled,
    "| results e array?",
    Array.isArray(parsed.results)
  );
  return parsed;
}

console.log("--- rodada com 3 arquivos ---");
const many = round([regFile, batFile, badFile]);
console.log("--- rodada com 1 arquivo (risco de virar objeto no PS 5.1) ---");
const one = round([batFile]);

const query = execFileSync("reg.exe", ["query", KEY], { encoding: "latin1" });
console.log("--- registro depois da rodada ---\n" + query.trim());
execFileSync("reg.exe", ["delete", KEY, "/f"], {
  encoding: "latin1",
  stdio: "ignore",
});
console.log("--- chave de teste apagada ---");
rmSync(sandbox, { recursive: true, force: true });

const ok = row => row && row.code === 0;
const find = (parsed, id) =>
  (Array.isArray(parsed.results) ? parsed.results : []).find(
    row => row.id === id
  );
console.log(
  many.canceled === false &&
    ok(find(many, "1")) &&
    !ok(find(many, "2")) &&
    ok(find(one, "0"))
    ? "OK: o script do executor roda, marca falha e mantem results como lista"
    : "PROBLEMA: compare a saida bruta acima com o que o Rust espera"
);
