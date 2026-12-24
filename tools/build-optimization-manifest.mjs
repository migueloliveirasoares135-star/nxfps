// Fonte de verdade do manifesto de otimizações.
//
// A regra é allowlist, não blacklist: um script só é aprovado se CADA comando que ele invoca
// estiver na lista de permitidos. Comando desconhecido = bloqueado, porque foi assim que os
// pacotes de "FPS booster" que circulam pela internet costumam esconder o que fazem de fato.
// Rodar:  node tools/build-optimization-manifest.mjs  (e depois commitar o manifest.json)
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const ROOT = resolve("src-tauri/resources/optimizations");
const MANIFEST = join(ROOT, "manifest.json");

const COMMANDS = new Set([
  "reg",
  "regedit",
  "echo",
  "set",
  "setlocal",
  "endlocal",
  "title",
  "color",
  "cls",
  "cd",
  "chdir",
  "cd..",
  "pushd",
  "popd",
  "dir",
  "type",
  "find",
  "findstr",
  "more",
  "sort",
  "timeout",
  "ping",
  "ipconfig",
  "flushdns",
  "nbtstat",
  "arp",
  "netstat",
  "getmac",
  "systeminfo",
  "ver",
  "whoami",
  "vol",
  "path",
  "prompt",
  "setx",
  "label",
  "exit",
  "if",
  "for",
  "call",
  "pause",
  "rem",
  "md",
  "mkdir",
  "cmd",
  "wmic",
  "nslookup",
  "tracert",
  "driverquery",
  "tasklist",
  "chcp",
  "goto",
  "else",
]);

// Padroes de duas palavras que a allowlist de verbo nao pega sozinha: `reg` esta liberado por
// causa de `reg add`, mas `reg delete` apaga valor e `reg restore` sobrescreve uma hive inteira.
const PHRASES = [
  /reg\s+delete/i,
  /reg\s+restore/i,
  /reg\s+save/i,
  /reg\s+load/i,
  /set\s+\/p\s+%?\w*=/i,
  /currentcontrolset\\services\\[^"]*"start"/i,
];

// Bloqueados mesmo se aparecessem em uma lista maior: apagam dados, mexem na inicialização,
// em serviço ou no armazenamento. Nada aqui é "talvez".
const FORBIDDEN = [
  "bcdedit",
  "diskpart",
  "format",
  "cipher",
  "takeown",
  "icacls",
  "vssadmin",
  "sfc",
  "dism",
  "pnputel",
  "pnputil",
  "devcon",
  "shutdown",
  "restart",
  "del",
  "erase",
  "rd",
  "rmdir",
  "move",
  "xcopy",
  "robocopy",
  "sc",
  "net",
  "schtasks",
  "taskkill",
  "powercfg",
  "msconfig",
  "reagentc",
  "wevtutil",
  "lodctr",
  "rundll32",
  "msiexec",
  "gpupdate",
  "remove-appxpackage",
  "deltree",
  "attrib",
  "cacls",
  "vss",
  "defrag",
  "chkdsk",
];

// O executor tem uma rede de proteção escrita em Rust (aprovado_nao_pode_conter_comando_de_risco,
// src-tauri/src/executor.rs): arquivo aprovado não pode apagar, desinstalar app, mexer em serviço
// ou na inicialização. A liberação nominal é revisão arquivo por arquivo, não uma regra nova de
// comando, então ela não passa por cima deste veto. A lista é a mesma do teste, com a mesma
// fronteira de palavra, para as duas travas discordarem nunca.
//
// `remove-appxpackage` saiu daqui em 2026-10-27 por decisão do dono ("deblotar os app do win",
// "tirar as ia"): os .bat de debloat e o .ps1 de IA já tinham pino de revisão e hash conferido,
// e eram os únicos segurados por este veto. O que apaga arquivo (del /, rd /), mexe na inicialização
// (bcdedit), troca permissão (takeown, icacls) ou desliga serviço à força (sc config) continua
// barrado mesmo com pino.
const VETOS = [
  "bcdedit",
  "del /",
  "rd /",
  "rmdir",
  "takeown",
  "icacls",
  "reg delete",
  "netsh",
  "dism",
  "diskpart",
  "shutdown",
  "taskkill",
  "sc config",
];

// `reg_dword /d` não é `rd /` e "ClearPageFileAtShutdown" não é `shutdown`: o verbo só conta no
// início do texto ou depois de byte que não é letra, dígito, underscore ou ponto.
const usaVeto = (text, comando) => {
  const body = text.toLowerCase();
  let index = body.indexOf(comando);
  while (index !== -1) {
    if (index === 0) return true;
    const byte = body.charCodeAt(index - 1);
    const dentroDePalavra =
      (byte >= 97 && byte <= 122) ||
      (byte >= 65 && byte <= 90) ||
      (byte >= 48 && byte <= 57) ||
      byte === 95 ||
      byte === 46;
    if (!dentroDePalavra) return true;
    index = body.indexOf(comando, index + 1);
  }
  return false;
};

// Palavras que aparecem no meio de redirecionamento e variável e não são comandos.
const NOISE =
  /^(?:\d*.?\d*|nul|&|eof|on|off|errorlevel|undefined|tmp|temp|result|value)$/i;
const decode = buffer => {
  const body =
    buffer[0] === 0xff && buffer[1] === 0xfe
      ? buffer.subarray(2).toString("utf16le")
      : buffer.toString("latin1");
  return body.replace(/^/, "");
};

const statements = text => {
  const found = [];
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.replace(/\r/g, "").trim().replace(/^@/, "");
    if (
      !line ||
      line.startsWith("::") ||
      /^rem\b/i.test(line) ||
      /^:[\w-]+$/.test(line)
    )
      continue;
    for (let piece of line.split(/\s*(?:&&|\|\||[|&])\s*|\(/)) {
      piece = piece
        .replace(/^[(){}\s]+/, "")
        .replace(/\d*[<>]\s*\S+/g, "")
        .replace(/".*?"/g, "")
        .trim();
      if (!piece) continue;
      const head = piece
        .split(/\s+/)[0]
        .replace(/^["']+/, "")
        .replace(/\.exe$/i, "")
        .replace(/[.:]$/, "")
        .split("\\")
        .pop();
      if (
        !head ||
        NOISE.test(head) ||
        /^%.+%$/.test(head) ||
        /^[a-z]:$/i.test(head) ||
        /^\d/.test(head)
      )
        continue;
      found.push(head.toLowerCase());
    }
  }
  return found;
};

// Os proibidos varrem o TEXTO TODO, nao só o inicio da linha: um `del` escondido dentro de um
// `if exist x (del /q x)` ou de um `for %%v in ('bcdedit')` tambem precisa travar o script.
const forbiddenInText = text => {
  const hits = [];
  for (const bad of FORBIDDEN) {
    const pattern = new RegExp(
      `(^|[^\\w.~%-])${bad.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
      "i"
    );
    const body = text
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line && !line.startsWith("::") && !/^rem\b/i.test(line))
      .join("\n");
    if (pattern.test(body)) hits.push(bad);
  }
  return hits;
};

function reviewScript(text) {
  const reasons = forbiddenInText(text).map(verb => `usa ${verb}`);
  for (const pattern of PHRASES) {
    if (pattern.test(text)) reasons.push(`usa ${pattern.source.slice(0, 28)}`);
  }
  for (const verb of statements(text)) {
    if (!COMMANDS.has(verb) && !FORBIDDEN.includes(verb))
      reasons.push(`comando nao conhecido: ${verb}`);
  }
  return [...new Set(reasons)];
}

function reviewRegistry(text) {
  const reasons = [];
  if (!text.includes("Windows Registry"))
    return ["nao e um arquivo .reg valido"];
  let hasKey = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    // `reg import` aceita valor solto antes de qualquer [HKEY...] com codigo 0 e nao grava nada
    // (foi o caso do 14 - Escalonamento de Baixa Latencia). Sem chave-mae o arquivo e inutil.
    if (/^\[hkey/i.test(line)) hasKey = true;
    else if (/^"/.test(line) && !hasKey)
      reasons.push(
        "valor de registro sem chave-mae (o Windows ignora o arquivo)"
      );
    if (/^\[-hkey/i.test(line))
      reasons.push("apaga uma chave inteira do registro");
    else if (/^"[^"]+"-\s*?=/.test(line))
      reasons.push("apaga um valor do registro");
    else if (/hklm\\system\\currentcontrolset\\services\\/i.test(line))
      reasons.push("desativa um servico do Windows");
    else if (/currentversion\\run\b/i.test(line))
      reasons.push("mexe em programas que iniciam com o Windows");
    else if (
      /hklm\\software\\microsoft\\windows nt\\currentversion\\(imagefileexecutionoptions|drivers32)/i.test(
        line
      )
    ) {
      reasons.push("mexe em mecanismo de inicializacao do Windows");
    }
  }
  return [...new Set(reasons)];
}

const previous = JSON.parse(readFileSync(MANIFEST, "utf8"));

// Liberação nominal assinada pelo dono em 2026-10-21 ("libera os 33 scripts aprovados"): o lote
// APROVAR da auditoria dos 84 bloqueados. Em 2026-10-27 o dono pediu a rodada completa com debloat
// e remoção de IA, e por isso `Remove-AppxPackage` deixou de ser veto: os 12 .bat de app e o .ps1
// de IA que já tinham pino passaram a liberar. Ela mora em tools/, ao lado desta ferramenta, e não
// na pasta de recursos, porque é decisão de revisão e não arquivo que o instalador leva para o PC
// do cliente. A trava é o SHA-256 de cada arquivo conferido, então isto é decisão por arquivo,
// nunca por comando: `del /`, `rd /`, `bcdedit` e `sc config` seguem proibidos para todo o resto do
// catálogo. Faltou o arquivo, a revisão para em erro em vez de liberar branco.
//
// Nenhum pino passa por cima da lista VETOS acima: os que apagam arquivo continuam bloqueados
// exatamente como o teste em Rust faz. Reler o hash como "o dono aprovou, então passa" foi o erro
// que derrubou o v1.0.3-rc14.
const REVIEWED = new Map(
  Object.entries(
    JSON.parse(
      readFileSync(resolve("tools/reviewed-optimizations.json"), "utf8")
    ).items
  )
);

// Id fora do catálogo é id digitado errado, e hash que não bate é arquivo mudado depois da
// auditoria: nos dois casos a revisão para, com o motivo na tela, nunca um aval silencioso.
const catalogIds = new Set(previous.items.map(item => item.id));
for (const id of REVIEWED.keys()) {
  if (!catalogIds.has(id))
    throw new Error(`reviewed-optimizations.json: id fora do catálogo: ${id}`);
}

const registryBacked = new Set();

const items = previous.items.map(item => {
  const buffer = readFileSync(join(ROOT, item.sourcePath));
  // O reg.exe recusa .reg com BOM UTF-8 ("não é um arquivo do Registro") e a rodada inteira
  // marcaria falha. UTF-16LE e ANSI passam; o guarda evita publicar um arquivo que só quebra
  // na máquina do cliente.
  if (
    item.type === "reg" &&
    buffer[0] === 0xef &&
    buffer[1] === 0xbb &&
    buffer[2] === 0xbf
  )
    throw new Error(
      `${item.sourcePath}: .reg com BOM UTF-8; salve em UTF-16LE ou ANSI`
    );
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  const text = decode(buffer);
  const reasons =
    item.type === "reg" ? reviewRegistry(text) : reviewScript(text);
  const pin = REVIEWED.get(item.id);
  // Varrido no texto inteiro, igual ao teste em Rust: um `del` dentro de um `if (del /q x)` também
  // vetoa, e pino nenhum salva.
  const vetos = VETOS.filter(bad => usaVeto(text, bad));
  const nominal =
    pin !== undefined && pin.sha256 === sha256 && vetos.length === 0;
  if (pin !== undefined && vetos.length)
    reasons.push(
      `veto do executor: usa ${vetos.join(", ")} (liberacao nominal nao cobre)`
    );
  if (pin !== undefined && pin.sha256 !== sha256 && !nominal)
    reasons.push(
      "liberacao nominal nao bate: o arquivo mudou depois da auditoria"
    );
  // Só existe backup onde há chave de registro: o executor exporta antes de aplicar, e um .bat que
  // roda powercfg ou apaga temp não tem chave nenhuma para exportar.
  if (item.type === "reg" || /reg\s+add|regedit\s/i.test(text))
    registryBacked.add(item.id);
  return {
    ...item,
    // Todo .bat/.cmd aprovado roda no bloco elevado do executor, mesmo quando só mexe em HKCU:
    // a ficha mostra "Administrador" para o cliente entender a confirmação do Windows.
    requiresAdmin: item.type === "bat" ? true : item.requiresAdmin,
    sha256,
    approved: nominal || reasons.length === 0,
    blockReasons: reasons,
    nominal,
  };
});

const approved = items.filter(item => item.approved);
const blocked = items.filter(item => !item.approved);

// A tela de inventário lê o mesmo arquivo que o executor confere. Se a listagem fosse mantida na
// mão, o cliente veria um hash aprovado enquanto o Rust recusava o arquivo por causa de outro.
const CLIENT_DATA = resolve("client/src/data/optimizationManifest.ts");

function humanBlockReasons(reasons) {
  // O cliente não precisa ler o lixo do parser (`comando nao conhecido: %admintest%)==`).
  // Interessa saber o que o script faz de arriscado e que existe comando fora da lista.
  const verbs = reasons
    .map(reason => /^usa ([\w\\-]+)$/.exec(reason)?.[1])
    .filter(Boolean);
  const out = [];
  if (verbs.length)
    out.push(
      `Usa ${verbs.slice(0, 4).join(", ")}${verbs.length > 4 ? " e outros" : ""}, que o painel não aplica sem revisão.`
    );
  if (reasons.some(reason => reason.startsWith("comando nao conhecido")))
    out.push("Contém comandos que o painel não reconhece.");
  if (
    reasons.some(
      reason =>
        reason.startsWith("usa /") ||
        reason.startsWith("usa reg") ||
        reason.startsWith("usa currentcontrolset")
    )
  )
    out.push("Toca em inicialização ou em chaves sensíveis do Windows.");
  return out.length ? out : ["Ainda não passou na revisão automática."];
}

function writeClientManifest() {
  const source = readFileSync(CLIENT_DATA, "utf8");
  const marker = source.indexOf("OptimizationAsset[] = [");
  const start = marker + "OptimizationAsset[] = [".length - 1;
  const previousItems = JSON.parse(
    source.slice(start, source.lastIndexOf("]") + 1)
  );
  const notes = new Map(previousItems.map(item => [item.id, item]));

  const rows = items.map(item => {
    const meta = notes.get(item.id) ?? {};
    // Notas antigas diziam "aguardando revisão humana". Num arquivo já aprovado isso é
    // mentira na tela, então a nota velha sai e entra uma frase do estado real. As frases que esta
    // própria ferramenta escreve para bloqueado entram no corte: elas não podem sobreviver ao
    // arquivo quando ele passa para aprovado.
    const stale =
      /aguardando|revis[ãa]o humana|permanece em revis|bloquead|em an[áa]lise|Revis[ãa]o necess|n[ãa]o aplica sem revis|que o painel n[ãa]o reconhece|Toca em inicializa|Ainda n[ãa]o passou/i;
    const keptNotes = (meta.notes ?? []).filter(note => !stale.test(note));
    // Ressalva da auditoria (crash dump, câmera, cache do Windows Update) vai na frente: o cliente
    // lê o efeito colateral antes de clicar, não depois.
    const pin = REVIEWED.get(item.id);
    // A tela mostra esta frase em negrito, então ela tem de valer para o arquivo: backup só existe
    // onde há chave de registro. reviewed-optimizations.json pode detalhar o que de fato volta.
    const restoreLine =
      pin?.restore ??
      (registryBacked.has(item.id)
        ? "Backup das chaves afetadas é criado antes de aplicar"
        : "Ajuste de configuração: não escreve chave de registro, então não há backup para desfazer.");
    return {
      id: item.id,
      name: item.name,
      type: item.type,
      category: item.category,
      summary:
        item.summary ??
        meta.summary ??
        "Ajuste catalogado pelo painel; conteúdo ainda sem resumo.",
      risk: item.risk ?? meta.risk ?? "revisar",
      status: item.approved ? "live" : "review",
      approved: item.approved,
      requiresAdmin: item.requiresAdmin,
      restore: item.approved ? restoreLine : "Revisão necessária",
      notes: item.approved
        ? [
            ...new Set([
              ...(pin?.note ? [pin.note] : []),
              ...(keptNotes.length
                ? keptNotes
                : [
                    "Cada comando deste arquivo foi conferido um por um antes desta versão.",
                  ]),
            ]),
          ]
        : humanBlockReasons(item.blockReasons),
      sourcePath: item.sourcePath,
      sha256: item.sha256,
    };
  });

  const body = rows
    .map(row => {
      const fields = Object.entries(row).map(
        ([key, value]) => `    ${JSON.stringify(key)}: ${JSON.stringify(value)}`
      );
      return `  {\n${fields.join(",\n")}\n  }`;
    })
    .join(",\n");

  const typeLine =
    'export type OptimizationAsset = { id: string; name: string; type: "bat" | "reg" | "ps1"; category: string; summary: string; risk: "alto" | "revisar"; status: "live" | "review"; approved: boolean; requiresAdmin: boolean; restore: string; notes: string[]; sourcePath: string; sha256: string };';
  writeFileSync(
    CLIENT_DATA,
    `${typeLine}\n\n// Gerado por tools/build-optimization-manifest.mjs a partir de src-tauri/resources/optimizations/manifest.json.\n// Não edite este arquivo na mão: mude a allowlist da ferramenta e rode a revisão.\n\nexport const optimizationManifest: OptimizationAsset[] = [\n${body}\n];\n`,
    "utf8"
  );
  console.log(
    `optimizationManifest.ts: ${rows.length} arquivos, ${approved.length} marcados como ligados`
  );
}

if (process.argv.includes("--report")) {
  console.log(`APROVADOS (${approved.length}):`);
  for (const item of approved)
    console.log(
      `  ${item.type.padEnd(4)} ${item.name}${item.nominal ? "  [liberacao nominal]" : ""}`
    );
  console.log(`\nBLOQUEADOS (${blocked.length}):`);
  for (const item of blocked)
    console.log(
      `  ${item.type.padEnd(4)} ${item.name.slice(0, 44).padEnd(46)} ${item.blockReasons.slice(0, 3).join("; ")}`
    );
  // Um id na tabela que não chegou a aprovado tem dois motivos possíveis: o arquivo mudou desde a
  // auditoria ou o veto do executor segurou ele. Gritar aqui, porque o contrário é o dono achar que
  // liberou e o cliente ver a otimização bloqueada.
  const semValor = [...REVIEWED.keys()].filter(
    id => !items.find(item => item.id === id)?.nominal
  );
  if (semValor.length)
    console.log(
      `\nLIBERACAO NOMINAL SEM VALOR (${semValor.length}, veto do executor ou arquivo mudou): ${semValor.join(", ")}`
    );
} else {
  const clean = items.map(({ blockReasons, nominal, ...item }) => item);
  const unchanged = JSON.stringify(clean) === JSON.stringify(previous.items);
  const output = {
    version: unchanged ? previous.version : (previous.version ?? 2) + 1,
    executionPolicy: "allow-approved",
    items: clean,
  };
  writeFileSync(MANIFEST, `${JSON.stringify(output, null, 2)}\n`, "utf8");
  const nominalCount = items.filter(item => item.nominal).length;
  console.log(
    `manifest.json: ${approved.length} aprovados (${nominalCount} por liberacao nominal), ${blocked.length} bloqueados (v${output.version}${unchanged ? ", sem mudança" : ""})`
  );
  writeClientManifest();
}
