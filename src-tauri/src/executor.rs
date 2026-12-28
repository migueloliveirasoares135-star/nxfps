//! Executor das otimizações aprovadas.
//!
//! Nada aqui recebe caminho digitado na interface: o identificador é procurado no manifesto
//! embutido, o arquivo vem de dentro dos recursos do próprio instalador e o SHA-256 precisa bater
//! antes de qualquer coisa rodar. Antes de aplicar, cada chave de registro que o script escreve é
//! exportada para uma pasta de backup, e é essa pasta que o "desfazer" reimporta.
//!
//! A elevação acontece uma única vez por rodada, não uma por script: todos os .bat/.cmd, .reg e
//! .ps1 aprovados rodam no mesmo processo elevado, inclusive os que originalmente só pedem HKCU.
use crate::progress;
use crate::pwsh;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

const MANIFEST_JSON: &str = include_str!("../resources/optimizations/manifest.json");
const SCRIPT_NAME: &str = "nxfps-optimize.ps1";
const RESULT_NAME: &str = "nxfps-optimize.json";

/// Os perfis de RAM escrevem a mesma chave; em fila, só o último valeria. Na rodada completa
/// entra apenas o perfil que corresponde à memória instalada, e o script automático fecha a rodada
/// com o valor exato em KB (cobre inclusive máquinas acima de 32 GB).
const RAM_VARIANTS: [(&str, u64); 6] = [
    ("1-4gb-ram-reg", 4),
    ("2-6gb-ram-reg", 6),
    ("3-8gb-ram-reg", 8),
    ("4-12gb-ram-reg", 12),
    ("5-16gb-ram-reg", 16),
    ("6-32gb-ram-reg", 32),
];
const RAM_RESET_ID: &str = "8-reset-to-default-reg";
const RAM_PLAN_ID: &str = "instalar-plano-nxfps-bat";
/// Escreve o limite do SvcHost a partir da RAM lida no próprio script. Na rodada completa ele é o
/// último a tocar a chave, para o valor exato da máquina valer sobre o perfil fixo que roda antes.
const SVCHOST_ID: &str = "svchost-automatico-jogos-bat";
/// Ajustes que só fazem sentido no tipo de disco certo; SSD e HDD juntos se anulam.
const SSD_ONLY: [&str; 2] = ["ssd-bat", "habilitar-trim-bat"];
const HDD_ONLY: [&str; 1] = ["hdd-bat"];

#[derive(Clone, Copy)]
enum RamPlan {
    Chosen(&'static str, u64),
    Unknown,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OptimizationAsset {
    pub id: String,
    pub name: String,
    #[serde(rename = "type")]
    pub asset_type: String,
    pub category: String,
    pub requires_admin: bool,
    pub approved: bool,
    pub source_path: String,
    pub sha256: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Manifest {
    #[allow(dead_code)]
    version: u32,
    execution_policy: String,
    items: Vec<OptimizationAsset>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OptimizationPlan {
    pub id: String,
    pub name: String,
    pub category: String,
    pub requires_admin: bool,
    pub source_path: String,
    pub sha256: String,
    pub execution_allowed: bool,
    pub message: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OptimizationOutcome {
    pub id: String,
    pub name: String,
    pub ok: bool,
    pub detail: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OptimizationRun {
    pub results: Vec<OptimizationOutcome>,
    pub skipped: Vec<OptimizationOutcome>,
    pub applied: usize,
    pub backed_up: usize,
    pub backup_dir: String,
    pub canceled: bool,
    pub stopped: bool,
}

/// O que o card "Saúde do PC" relê para dar a nota. Tudo é leitura do próprio Windows: nada
/// aqui eleva, escreve ou depende do backup da rodada.
#[derive(Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TuningState {
    pub scheme: Option<String>,
    pub svchost_kb: Option<u64>,
    pub keyboard_delay: Option<String>,
    pub keyboard_speed: Option<String>,
    pub mouse_speed: Option<String>,
    pub mouse_threshold1: Option<String>,
}

fn manifest() -> Result<Manifest, String> {
    serde_json::from_str(MANIFEST_JSON).map_err(|_| "Manifesto de otimizações inválido".to_string())
}

fn find_asset(data: &Manifest, id: &str) -> Result<OptimizationAsset, String> {
    if id.trim().is_empty() || id.len() > 160 || id.contains('/') || id.contains('\\') || id.contains("..") {
        return Err("Identificador de otimização inválido".to_string());
    }
    data.items
        .iter()
        .find(|item| item.id == id)
        .cloned()
        .ok_or_else(|| "Otimização não está presente no manifesto autorizado".to_string())
}

/// A porta de segurança. Um arquivo só roda se o manifesto o marcou como aprovado E se a
/// política global for de permissão; qualquer outra combinação devolve o motivo do bloqueio.
fn gate(data: &Manifest, asset: &OptimizationAsset) -> Option<String> {
    if data.execution_policy != "allow-approved" {
        return Some("Otimização bloqueada até revisão e aprovação do administrador".to_string());
    }
    if !asset.approved {
        return Some("Este script não passou na revisão de allowlist e continua bloqueado".to_string());
    }
    None
}

#[tauri::command]
pub fn prepare_optimization(id: String) -> Result<OptimizationPlan, String> {
    let data = manifest()?;
    let asset = find_asset(&data, &id)?;
    let blocked = gate(&data, &asset);
    let execution_allowed = blocked.is_none();
    let message = blocked
        .unwrap_or_else(|| "Aprovada; as chaves afetadas são exportadas antes de aplicar".to_string());
    Ok(OptimizationPlan {
        id: asset.id,
        name: asset.name,
        category: asset.category,
        requires_admin: asset.requires_admin,
        source_path: asset.source_path,
        sha256: asset.sha256,
        execution_allowed,
        message,
    })
}

/// Os .reg do Windows são UTF-16 com BOM e os .bat costumam ser ANSI. Sem decodizar, o nome da
/// chave lido de um .reg chega como lixo e o backup sairia vazio sem nenhum erro na tela.
fn decode_text(bytes: &[u8]) -> String {
    if bytes.starts_with(&[0xFF, 0xFE]) {
        let units: Vec<u16> = bytes[2..]
            .chunks_exact(2)
            .map(|pair| u16::from_le_bytes([pair[0], pair[1]]))
            .collect();
        return String::from_utf16_lossy(&units);
    }
    String::from_utf8_lossy(bytes).into_owned()
}

fn hex_sha256(bytes: &[u8]) -> String {
    Sha256::digest(bytes).iter().map(|byte| format!("{byte:02x}")).collect()
}

/// Localiza o recurso dentro do instalador e confere o hash. Caminho fora da raiz ou hash
/// diferente quer dizer arquivo adulterado ou manifesto velho: nesse caso nada roda.
fn verified_file(root: &Path, asset: &OptimizationAsset) -> Result<PathBuf, String> {
    if asset.source_path.contains("..") || asset.source_path.contains(':') || asset.source_path.is_empty() {
        return Err("Caminho de otimização inválido".to_string());
    }
    let base = root
        .canonicalize()
        .map_err(|_| "A pasta de otimizações não está no instalador".to_string())?;
    let resolved = base
        .join(&asset.source_path)
        .canonicalize()
        .map_err(|_| "O arquivo da otimização não está no instalador".to_string())?;
    if !resolved.starts_with(&base) {
        return Err("O arquivo da otimização está fora da pasta autorizada".to_string());
    }
    let bytes = std::fs::read(&resolved).map_err(|_| "Não foi possível ler a otimização".to_string())?;
    if hex_sha256(&bytes) != asset.sha256.to_ascii_lowercase() {
        return Err("O arquivo não bate com o manifesto; mudou depois da revisão".to_string());
    }
    Ok(resolved)
}

fn remember_key(keys: &mut Vec<String>, raw: &str) {
    let clean = raw.trim().trim_matches('"').trim_end_matches('\\').to_string();
    if clean.len() > 4 && !keys.iter().any(|existing| existing == &clean) {
        keys.push(clean);
    }
}

/// As chaves que o script escreve. Exportar a chave-mãe serve de backup porque o `reg import`
/// do arquivo exportado repõe todos os valores daquele ponto, não só o que foi mexido.
fn keys_touched(bytes: &[u8], kind: &str) -> Vec<String> {
    let text = decode_text(bytes);
    let mut keys: Vec<String> = Vec::new();

    if kind == "reg" {
        for line in text.lines() {
            let line = line.trim();
            if let Some(body) = line.strip_prefix('[').and_then(|rest| rest.strip_suffix(']')) {
                remember_key(&mut keys, body.trim_start_matches('-'));
            }
        }
        return keys;
    }

    // Num .bat só interessa o alvo de `reg add "CHAVE" /v ...`.
    let lower = text.to_ascii_lowercase();
    let mut cursor = 0usize;
    while let Some(offset) = lower[cursor..].find("reg add \"") {
        let start = cursor + offset + "reg add \"".len();
        match text[start..].find('"') {
            Some(end) => {
                remember_key(&mut keys, &text[start..start + end]);
                cursor = start + end + 1;
            }
            None => break,
        }
    }
    keys
}

fn safe_name(key: &str) -> String {
    let flattened: String = key
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c.to_ascii_lowercase() } else { '_' })
        .collect();
    let tail: String = flattened.chars().rev().take(64).collect();
    tail.chars().rev().collect::<String>().trim_matches('_').to_string()
}

/// `reg.exe export` com argv, sem shell. Chave que não existe devolve erro e é tratada como
/// "não havia nada para salvar", que é o caso normal quando o valor é novo.
fn export_key(key: &str, dest: &Path) -> bool {
    let target = dest.to_string_lossy().to_string();
    let mut command = Command::new("reg.exe");
    command
        .args(["export", key, target.as_str(), "/y"])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(pwsh::CREATE_NO_WINDOW);
    }
    command
        .spawn()
        .and_then(|mut child| child.wait())
        .map(|status| status.success() && dest.exists())
        .unwrap_or(false)
}

/// Dentro de uma string single-quoted do PowerShell só a própria aspa precisa de escape. Os
/// caminhos aqui vêm do instalador, nunca da interface, e aspa perdida já é recusada antes.
fn ps_quote(value: &str) -> String {
    format!("'{}'", value.replace('\'', "''"))
}

fn write_bom(path: &Path, body: &str) -> Result<(), String> {
    // O BOM é obrigatório: o PowerShell 5.1 lê .ps1 sem BOM como ANSI e um caminho com acento
    // virado de "C:\Usuários\..." chegaria quebrado dentro do script elevado.
    let mut bytes = vec![0xEF, 0xBB, 0xBF];
    bytes.extend_from_slice(body.as_bytes());
    std::fs::write(path, bytes).map_err(|_| "Não foi possível preparar a rodada de otimização".to_string())
}

fn kind_of(path: &Path) -> &'static str {
    match path.extension().and_then(|ext| ext.to_str()).map(|ext| ext.to_ascii_lowercase()) {
        Some(ext) if ext == "reg" => "reg",
        Some(ext) if ext == "ps1" => "ps1",
        _ => "bat",
    }
}

/// Cabeçalho do script que aplica a rodada. Vira constante crua de propósito: é assim que
/// `tools/check-pwsh.ps1` lê o corpo com o parser do Windows antes do build.
const RUNNER_HEAD: &str = r#"
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$resultFile = Join-Path $env:TEMP 'nxfps-optimize.json'
$stopFile = Join-Path $env:TEMP 'nxfps-stop-optimize.flag'
$progressFile = Join-Path $env:TEMP 'nxfps-apply.progress'
$nullFile = Join-Path $env:TEMP 'nxfps-rodada-in.txt'
Set-Content -Path $nullFile -Value '' -Encoding ASCII
$jobs = @()
"#;

/// Cauda compartilhada: eleva uma única vez, roda cada trabalho e grava o JSON de resposta.
/// Os únicos valores interpolados são caminhos já verificados pelo Rust, e eles entram na cabeça.
const RUNNER_TAIL: &str = r#"
$total = $jobs.Count
$done = 0
$stopped = $false
Set-Content -Path $progressFile -Value (@{ done = 0; total = $total; stopped = $false } | ConvertTo-Json -Compress) -Encoding UTF8
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Remove-Item -Force -Path $resultFile
    Start-Process -FilePath powershell.exe -Verb RunAs -WindowStyle Hidden -Wait -ArgumentList '-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',('"{0}"' -f $PSCommandPath)
    if (-not (Test-Path -Path $resultFile)) {
        @{ canceled = $true; stopped = $false; results = @() } | ConvertTo-Json -Compress
        exit
    }
    Get-Content -Raw -Path $resultFile
    exit
}
$results = @()
foreach ($job in $jobs) {
    if (Test-Path -Path $stopFile) {
        $stopped = $true
        break
    }
    $code = $null
    $log = Join-Path $env:TEMP ('nxfps-log-' + $job.id + '.txt')
    Remove-Item -Force -Path $log -ErrorAction SilentlyContinue
    if ($job.kind -eq 'reg') {
        & reg.exe import $job.path *> $log
        $code = $LASTEXITCODE
    } elseif ($job.kind -eq 'ps1') {
        & powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $job.path *> $log
        $code = $LASTEXITCODE
    } else {
        $err = $log + '.err'
        $proc = Start-Process -FilePath $job.path -WorkingDirectory $job.cwd -NoNewWindow -Wait -PassThru `
            -RedirectStandardInput $nullFile -RedirectStandardOutput $log -RedirectStandardError $err
        if ($proc) { $code = $proc.ExitCode } else { $code = -1 }
    }
    $note = ''
    if (Test-Path -Path $log) {
        $note = (@(Get-Content -Path $log -Tail 6 -ErrorAction SilentlyContinue) -join ' ').Trim()
    }
    if ($code -ne 0 -and (Test-Path -Path ($log + '.err'))) {
        $note = (@(Get-Content -Path ($log + '.err') -Tail 6 -ErrorAction SilentlyContinue) -join ' ').Trim()
    }
    if ($note.Length -gt 260) { $note = $note.Substring($note.Length - 260) }
    $results += @{ id = $job.id; code = $code; note = $note }
    $done = $done + 1
    Set-Content -Path $progressFile -Value (@{ done = $done; total = $total; stopped = $false } | ConvertTo-Json -Compress) -Encoding UTF8
}
Set-Content -Path $progressFile -Value (@{ done = $done; total = $total; stopped = $stopped } | ConvertTo-Json -Compress) -Encoding UTF8
@{ canceled = $false; stopped = $stopped; results = $results } | ConvertTo-Json -Compress -Depth 4 | Set-Content -Path $resultFile -Encoding UTF8
Get-Content -Raw -Path $resultFile
"#;

/// `canonicalize` devolve o caminho verbatim (`\\?\C:\...`). O cmd.exe que abre os .bat não aceita
/// esse formato como pasta atual: cai na pasta do Windows e devolve código 1 sem rodar nada.
fn runner_path(path: &Path) -> String {
    let raw = path.to_string_lossy();
    if let Some(rest) = raw.strip_prefix(r"\\?\UNC\") {
        format!(r"\\{rest}")
    } else if let Some(rest) = raw.strip_prefix(r"\\?\") {
        rest.to_string()
    } else {
        raw.into_owned()
    }
}

fn runner_script(paths: &[PathBuf]) -> String {
    let mut jobs = String::new();
    for (index, path) in paths.iter().enumerate() {
        // O id é a posição na lista, não o nome do arquivo: dois recursos podem ter o mesmo nome
        // em pastas diferentes e o resultado precisa voltar para a linha certa da tela.
        // As chaves do hashtable PowerShell precisam dobrar: `format!` lê `{ kind = ...` como
        // placeholder e o build inteiro morre ali se esquecer disso.
        // O diretório do arquivo vira o diretório de trabalho: é o que o duplo clique faz e o que
        // os .bat que chamam arquivos vizinhos esperam.
        let parent = path.parent().map(runner_path).unwrap_or_default();
        jobs.push_str(&format!(
            "$jobs += @{{ kind = '{}'; path = {}; cwd = {}; id = '{}' }}\n",
            kind_of(path),
            ps_quote(&runner_path(path)),
            ps_quote(&parent),
            index
        ));
    }
    format!("{RUNNER_HEAD}{jobs}{RUNNER_TAIL}")
}

fn backup_root(stamp: &str) -> Result<PathBuf, String> {
    let base = std::env::var("LOCALAPPDATA")
        .map(PathBuf::from)
        .map_err(|_| "Não foi possível achar a pasta local do usuário".to_string())?;
    Ok(base.join("NXFPS").join("backups").join(stamp))
}

fn stamp() -> String {
    let seconds = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|since| since.as_secs())
        .unwrap_or_default();
    seconds.to_string()
}

/// Trilha do que foi rodado, para você conferir depois qual cliente aplicou o quê.
fn audit(
    backup_dir: &str,
    applied: usize,
    backed_up: usize,
    canceled: bool,
    results: &[OptimizationOutcome],
    skipped: &[OptimizationOutcome],
) {
    let Ok(stamp_dir) = backup_root(&stamp()) else { return };
    let Some(parent) = stamp_dir.parent() else { return };
    if std::fs::create_dir_all(parent).is_err() {
        return;
    }
    let record = serde_json::json!({
        "quando": std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or_default(),
        "backupDir": backup_dir,
        "aplicados": applied,
        "chavesSalvas": backed_up,
        "pulados": skipped,
        "cancelado": canceled,
        "resultados": results,
    });
    use std::io::Write;
    if let Ok(mut file) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(parent.join("optimize-audit.jsonl"))
    {
        let _ = writeln!(file, "{record}");
    }
}

/// A pasta dos recursos muda de layout entre `tauri dev` e o instalador NSIS, e o nome da trilha
/// (`resources/optimizations`, `optimizations`, `_up_/...`) não é estável entre versões do Tauri.
/// Em vez de adivinhar um caminho, provamos os três e aceitamos o primeiro que tem o manifesto —
/// que é o arquivo que viaja junto com os scripts.
fn resource_root(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    use tauri::Manager;
    for candidate in [
        "resources/optimizations",
        "optimizations",
        "_up_/resources/optimizations",
    ] {
        if let Ok(path) = app.path().resolve(candidate, tauri::path::BaseDirectory::Resource) {
            if path.join("manifest.json").is_file() {
                return Ok(path);
            }
        }
    }
    Err("Não foi possível localizar as otimizações no instalador".to_string())
}

fn outcome(id: &str, name: &str, ok: bool, detail: String) -> OptimizationOutcome {
    OptimizationOutcome { id: id.to_string(), name: name.to_string(), ok, detail }
}

/// Menor perfil que ainda cobre a RAM instalada; acima de 32 GB fica o de 32 GB.
fn pick_ram_id(ram_gb: u64) -> &'static str {
    RAM_VARIANTS
        .iter()
        .find(|(_, capacity)| ram_gb <= *capacity)
        .map(|(id, _)| *id)
        .unwrap_or(RAM_VARIANTS[RAM_VARIANTS.len() - 1].0)
}

/// O script automático do SvcHost precisa ser o último: ele escreve o valor exato da RAM instalada
/// e não pode ser sobrescrito pelo perfil fixo que roda antes.
fn svchost_por_ultimo(ids: &mut Vec<String>) {
    if let Some(position) = ids.iter().position(|id| id.as_str() == SVCHOST_ID) {
        let id = ids.remove(position);
        ids.push(id);
    }
}

fn is_ram_asset(id: &str) -> bool {
    id == RAM_RESET_ID || RAM_VARIANTS.iter().any(|(variant, _)| *variant == id)
}

fn is_disk_asset(id: &str) -> bool {
    SSD_ONLY.contains(&id) || HDD_ONLY.contains(&id)
}

/// O que a rodada em lote pula — e o motivo mostrado na tela. Escolha individual nunca é
/// filtrada: se você marcou aquele arquivo, ele roda.
fn profile_skip(id: &str, bulk: bool, ram: Option<RamPlan>, disk: Option<bool>) -> Option<String> {
    if !bulk {
        return None;
    }
    if id == RAM_RESET_ID {
        return Some("Script de restauração: não entra na rodada automática".to_string());
    }
    if is_ram_asset(id) {
        match ram {
            Some(RamPlan::Chosen(chosen, ram_gb)) => {
                if id != chosen {
                    let capacity = RAM_VARIANTS
                        .iter()
                        .find(|(variant, _)| *variant == id)
                        .map(|(_, capacity)| *capacity)
                        .unwrap_or(0);
                    return Some(format!("Perfil para {capacity} GB; este PC tem {ram_gb} GB"));
                }
            }
            Some(RamPlan::Unknown) => {
                return Some("Não foi possível ler a RAM instalada; perfil pulado".to_string());
            }
            None => {}
        }
    }
    match disk {
        Some(true) if HDD_ONLY.contains(&id) => {
            Some("Ajuste de HDD; o disco do sistema é SSD".to_string())
        }
        Some(false) if SSD_ONLY.contains(&id) => {
            Some("Ajuste de SSD; o disco do sistema é HDD".to_string())
        }
        _ => None,
    }
}

fn total_ram_gb() -> Option<u64> {
    let value = pwsh::run_json(&pwsh::script(
        "$c = Get-CimInstance Win32_ComputerSystem; if ($c) { @{ gb = [int][math]::Round($c.TotalPhysicalMemory / 1GB) } | ConvertTo-Json -Compress }",
    ))
    .ok()?;
    value
        .get("gb")
        .and_then(serde_json::Value::as_i64)
        .filter(|gb| *gb > 0)
        .map(|gb| gb as u64)
}

fn system_disk_is_ssd() -> Option<bool> {
    let value = pwsh::run_json(&pwsh::script(
        "$d = Get-Partition -DriveLetter C -ErrorAction SilentlyContinue | Get-Disk -ErrorAction SilentlyContinue | Get-PhysicalDisk -ErrorAction SilentlyContinue | Select-Object -First 1; if ($d) { @{ media = [string]$d.MediaType; bus = [string]$d.BusType } | ConvertTo-Json -Compress }",
    ))
    .ok()?;
    // A Storage module devolve o tipo como texto ("SSD"/"HDD") nas versões novas e como número
    // em algumas instalações antigas; NVMe às vezes fica "Unspecified" e só o barramento denuncia.
    let media = value
        .get("media")
        .and_then(serde_json::Value::as_str)
        .unwrap_or_default()
        .to_ascii_lowercase();
    let bus = value
        .get("bus")
        .and_then(serde_json::Value::as_str)
        .unwrap_or_default()
        .to_ascii_lowercase();
    match media.as_str() {
        "ssd" | "4" => Some(true),
        "hdd" | "3" => Some(false),
        _ if bus == "nvme" || bus == "17" => Some(true),
        _ => None,
    }
}

fn active_power_scheme() -> Option<String> {
    let value = pwsh::run_json(&pwsh::script(
        "$line = (powercfg.exe /getactivescheme) -join ' '; if ($line) { @{ scheme = $line.Trim() } | ConvertTo-Json -Compress }",
    ))
    .ok()?;
    value.get("scheme").and_then(serde_json::Value::as_str).map(str::to_string)
}

fn svchost_threshold() -> Option<u64> {
    let value = pwsh::run_json(&pwsh::script(
        "$v = (Get-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control' -Name 'SvcHostSplitThresholdInKB' -ErrorAction SilentlyContinue).SvcHostSplitThresholdInKB; if ($null -ne $v) { @{ value = [int64]$v } | ConvertTo-Json -Compress }",
    ))
    .ok()?;
    value.get("value").and_then(serde_json::Value::as_i64).filter(|v| *v >= 0).map(|v| v as u64)
}

/// Uma única consulta ao PowerShell para o card inteiro: cada processo extra custa ~1 s.
fn json_text(value: &serde_json::Value, key: &str) -> Option<String> {
    value
        .get(key)
        .and_then(serde_json::Value::as_str)
        .map(str::trim)
        .filter(|text| !text.is_empty())
        .map(str::to_string)
}

fn read_tuning_state_sync() -> TuningState {
    let value = pwsh::run_json(&pwsh::script(
        r#"
$ctrl = Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control'
$kb = Get-ItemProperty 'HKCU:\Control Panel\Keyboard'
$ms = Get-ItemProperty 'HKCU:\Control Panel\Mouse'
$scheme = (powercfg.exe /getactivescheme) -join ' '
$svc = $null
if ($null -ne $ctrl.SvcHostSplitThresholdInKB) { $svc = [int64]$ctrl.SvcHostSplitThresholdInKB }
@{ scheme = [string]$scheme; svchostKb = $svc; keyboardDelay = [string]$kb.KeyboardDelay; keyboardSpeed = [string]$kb.KeyboardSpeed; mouseSpeed = [string]$ms.MouseSpeed; mouseThreshold1 = [string]$ms.MouseThreshold1 } | ConvertTo-Json -Compress
"#,
    ));
    let Ok(value) = value else {
        return TuningState::default();
    };
    TuningState {
        scheme: json_text(&value, "scheme"),
        svchost_kb: value
            .get("svchostKb")
            .and_then(serde_json::Value::as_i64)
            .filter(|kb| *kb >= 0)
            .map(|kb| kb as u64),
        keyboard_delay: json_text(&value, "keyboardDelay"),
        keyboard_speed: json_text(&value, "keyboardSpeed"),
        mouse_speed: json_text(&value, "mouseSpeed"),
        mouse_threshold1: json_text(&value, "mouseThreshold1"),
    }
}

/// "Plano de energia ... (nxFPS MAXIMO)" vira "nxFPS MAXIMO"; sem parênteses devolve o texto.
fn scheme_name(text: &str) -> String {
    text.split('(')
        .nth(1)
        .and_then(|rest| rest.split(')').next())
        .map(str::trim)
        .filter(|name| !name.is_empty())
        .unwrap_or(text)
        .to_string()
}

fn run_ids(app: tauri::AppHandle, ids: Vec<String>) -> Result<OptimizationRun, String> {
    let data = manifest()?;
    let root = resource_root(&app)?;
    let stop_file = progress::stop_path();
    // Um "Parar" de uma rodada anterior não pode encerrar esta antes de começar.
    progress::clear();
    let moment = stamp();
    let backup_dir = backup_root(&moment)?;
    std::fs::create_dir_all(&backup_dir)
        .map_err(|_| "Não foi possível criar a pasta de backup".to_string())?;

    // Rodada em lote: os perfis de RAM e o par SSD/HDD são mutuamente exclusivos. Rodar os seis
    // perfis em fila deixaria só o último valendo, e o "reset" no fim desfazia o ajuste em silêncio.
    let bulk = ids.len() > 1;
    let ram_plan = if bulk && ids.iter().any(|id| is_ram_asset(id)) {
        Some(match total_ram_gb() {
            Some(gb) => RamPlan::Chosen(pick_ram_id(gb), gb),
            None => RamPlan::Unknown,
        })
    } else {
        None
    };
    let disk = if bulk && ids.iter().any(|id| is_disk_asset(id)) {
        system_disk_is_ssd()
    } else {
        None
    };

    // O valor gravado no fim precisa ser o do script automático, que lê a RAM na hora. Ele existe
    // em qualquer tamanho de memória, inclusive acima de 32 GB, onde o perfil fixo não cobre.
    let mut order = ids;
    if bulk {
        svchost_por_ultimo(&mut order);
    }
    let exact_memory = bulk && order.iter().any(|id| id.as_str() == SVCHOST_ID);

    let mut results: Vec<OptimizationOutcome> = Vec::new();
    let mut skipped: Vec<OptimizationOutcome> = Vec::new();
    let mut paths: Vec<PathBuf> = Vec::new();
    let mut names: Vec<(String, String)> = Vec::new();
    let mut backed_up = 0usize;
    let mut expected_memory: Option<(String, u64)> = None;

    for (position, id) in order.iter().enumerate() {
        let asset = match find_asset(&data, id) {
            Ok(asset) => asset,
            Err(error) => {
                results.push(outcome(id, id, false, error));
                continue;
            }
        };
        if let Some(reason) = gate(&data, &asset) {
            results.push(outcome(&asset.id, &asset.name, false, reason));
            continue;
        }
        if let Some(reason) = profile_skip(&asset.id, bulk, ram_plan, disk) {
            skipped.push(outcome(&asset.id, &asset.name, false, reason));
            continue;
        }
        let path = match verified_file(&root, &asset) {
            Ok(path) => path,
            Err(error) => {
                results.push(outcome(&asset.id, &asset.name, false, error));
                continue;
            }
        };

        if let Some(RamPlan::Chosen(chosen, ram_gb)) = ram_plan {
            let expected = ram_gb * 1024 * 1024;
            if asset.id == SVCHOST_ID {
                expected_memory = Some((SVCHOST_ID.to_string(), expected));
            } else if asset.id == chosen && !exact_memory {
                expected_memory = Some((chosen.to_string(), expected));
            }
        }

        let bytes = std::fs::read(&path).unwrap_or_default();
        for (index, key) in keys_touched(&bytes, &asset.asset_type).into_iter().enumerate() {
            // A posição na rodada entra no nome: dois arquivos diferentes podem escrever a mesma
            // chave, e um backup por cima do outro jogaria fora o estado anterior de um deles.
            let target = backup_dir.join(format!("{position:02}-{index:02}-{}.reg", safe_name(&key)));
            if export_key(&key, &target) {
                backed_up += 1;
            }
        }
        paths.push(path);
        names.push((asset.id.clone(), asset.name.clone()));
    }

    if paths.is_empty() {
        return Ok(OptimizationRun {
            results,
            skipped,
            applied: 0,
            backed_up,
            backup_dir: String::new(),
            canceled: false,
            stopped: false,
        });
    }

    let script = std::env::temp_dir().join(SCRIPT_NAME);
    let result_file = std::env::temp_dir().join(RESULT_NAME);
    let _ = std::fs::remove_file(&result_file);
    write_bom(&script, &runner_script(&paths))?;
    let output = if stop_file.exists() {
        serde_json::json!({ "canceled": false, "stopped": true, "results": [] })
    } else {
        pwsh::run_file_json(&script, &[])
            .unwrap_or_else(|_| serde_json::json!({ "canceled": true, "stopped": false, "results": [] }))
    };
    let _ = std::fs::remove_file(&stop_file);
    let canceled = output.get("canceled").and_then(serde_json::Value::as_bool).unwrap_or(true);
    let stopped = output.get("stopped").and_then(serde_json::Value::as_bool).unwrap_or(false);
    let rows = output.get("results").and_then(serde_json::Value::as_array).cloned().unwrap_or_default();

    // O plano de energia é o único ajuste que dá para conferir de fora: ou o Windows está com o
    // nxFPS ativo, ou o script não chegou lá — não basta o .bat ter devolvido zero.
    let plan_requested = names.iter().any(|(id, _)| id == RAM_PLAN_ID);
    let scheme = if plan_requested && !canceled { active_power_scheme() } else { None };

    let mut applied = 0usize;
    for (index, (id, name)) in names.iter().enumerate() {
        let wanted = index.to_string();
        let row = rows
            .iter()
            .find(|row| row.get("id").and_then(serde_json::Value::as_str) == Some(wanted.as_str()));
        let code = row.and_then(|row| row.get("code")).and_then(serde_json::Value::as_i64);
        let note = row
            .and_then(|row| row.get("note"))
            .and_then(serde_json::Value::as_str)
            .map(|text| text.split_whitespace().collect::<Vec<_>>().join(" "))
            .unwrap_or_default();

        let mut ok = !canceled && code == Some(0);
        let mut detail = if canceled {
            "Você não autorizou o administrador do Windows, então nada foi aplicado.".to_string()
        } else if stopped && code.is_none() {
            "Você parou a rodada antes deste ajuste.".to_string()
        } else if code.is_none() {
            "O Windows não confirmou esta otimização".to_string()
        } else if ok {
            "Aplicado".to_string()
        } else if note.is_empty() {
            format!("O Windows devolveu o código {}", code.unwrap_or(-1))
        } else {
            format!("O Windows devolveu o código {}: {note}", code.unwrap_or(-1))
        };

        if ok && id == RAM_PLAN_ID {
            match scheme.as_deref() {
                Some(text) if text.to_ascii_lowercase().contains("nxfps") => {
                    detail = format!("Plano de energia ativo: {}", scheme_name(text));
                }
                Some(text) => {
                    ok = false;
                    detail = format!("O script terminou, mas o plano ativo continua {}", scheme_name(text));
                }
                None => detail = "Aplicado; não foi possível reler o plano ativo".to_string(),
            }
        }

        if ok {
            applied += 1;
        }
        results.push(outcome(id, name, ok, detail));
    }

    // Prova de que a chave entrou: relê o valor que a rodada acabou de escrever e compara com a RAM.
    if let Some((ram_id, expected_kb)) = expected_memory {
        if !canceled {
            if let Some(row) = results.iter_mut().find(|row| row.id == ram_id && row.ok) {
                match svchost_threshold() {
                    Some(actual) if actual != expected_kb => {
                        row.ok = false;
                        row.detail =
                            format!("O registro ficou em {actual} KB; a RAM pede {expected_kb} KB.");
                        applied = applied.saturating_sub(1);
                    }
                    Some(actual) => {
                        let gb = actual / (1024 * 1024);
                        row.detail = format!("SvcHost ajustado para {gb} GB e conferido no registro.");
                    }
                    None => {
                        row.detail = "Aplicado; não foi possível reler a chave para conferir.".to_string();
                    }
                }
            }
        }
    }

    // Uma rodada que não escreveu chave de registro nenhuma não tem o que reimportar: o que o painel
    // libera hoje é plano de energia, flag de disco e prioridade de processo, e nada disso deixa
    // chave para exportar. Sem backup de verdade, o botão "Desfazer" só existiria para devolver um
    // erro.
    let kept = if applied > 0 && backed_up > 0 {
        backup_dir.to_string_lossy().to_string()
    } else {
        String::new()
    };
    let run = OptimizationRun {
        results,
        skipped,
        applied,
        backed_up,
        backup_dir: kept.clone(),
        canceled,
        stopped,
    };
    audit(&kept, applied, backed_up, canceled, &run.results, &run.skipped);
    Ok(run)
}

#[tauri::command]
pub async fn apply_optimizations(app: tauri::AppHandle, ids: Vec<String>) -> Result<OptimizationRun, String> {
    if ids.is_empty() {
        return Err("Nenhuma otimização foi escolhida".to_string());
    }
    if ids.len() > 154 {
        return Err("Otimizações demais para uma rodada".to_string());
    }
    tauri::async_runtime::spawn_blocking(move || run_ids(app, ids))
        .await
        .map_err(|_| "A rodada de otimização não pôde ser terminada".to_string())?
}

/// Botão "Parar": grava o sinal que o lote elevado confere antes de cada ajuste.
#[tauri::command]
pub fn cancel_optimization() {
    progress::request_stop();
}

/// Desfazer: reimporta cada backup da rodada indicada. Volta o registro ao estado anterior,
/// porque o arquivo exportado contém a chave inteira e não só o valor alterado.
#[tauri::command]
pub async fn undo_optimizations(backup_dir: String) -> Result<usize, String> {
    if backup_dir.trim().is_empty() || !backup_dir.contains("NXFPS") || backup_dir.contains('"') {
        return Err("Pasta de backup inválida".to_string());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let dir = PathBuf::from(&backup_dir);
        let entries = std::fs::read_dir(&dir).map_err(|_| "A pasta de backup não existe mais".to_string())?;
        let mut files: Vec<PathBuf> = entries
            .flatten()
            .map(|entry| entry.path())
            .filter(|path| path.extension().and_then(|ext| ext.to_str()) == Some("reg"))
            .collect();
        if files.is_empty() {
            return Err("Não havia backup para desfazer".to_string());
        }
        files.sort();
        let script = std::env::temp_dir().join("nxfps-desfazer.ps1");
        // O resultado antigo da última rodada precisa sair do caminho: sem ele, um `Get-Content`
        // do filho elevado poderia devolver o JSON da otimização anterior em vez do desfazer.
        let _ = std::fs::remove_file(std::env::temp_dir().join(RESULT_NAME));
        progress::clear();
        write_bom(&script, &runner_script(&files))?;
        let output = pwsh::run_file_json(&script, &[])
            .unwrap_or_else(|_| serde_json::json!({ "canceled": true, "results": [] }));
        progress::clear_stop();
        if output.get("canceled").and_then(serde_json::Value::as_bool).unwrap_or(true) {
            return Ok(0);
        }
        let rows = output.get("results").and_then(serde_json::Value::as_array).cloned().unwrap_or_default();
        Ok(rows.iter().filter(|row| row.get("code").and_then(serde_json::Value::as_i64) == Some(0)).count())
    })
    .await
    .map_err(|_| "Não foi possível desfazer as otimizações".to_string())?
}

/// Serve para a interface saber quantos módulos estão liberados hoje, sem contar a mão.
#[tauri::command]
pub fn count_approved_optimizations() -> usize {
    manifest()
        .map(|data| {
            if data.execution_policy != "allow-approved" {
                return 0;
            }
            data.items.iter().filter(|item| item.approved).count()
        })
        .unwrap_or_default()
}

/// Leitura para o card "Saúde do PC": plano ativo, limite do SvcHost e os valores de input lag.
/// Se o Windows não responder, devolve tudo vazio e a tela mostra os itens como "sem leitura".
#[tauri::command]
pub async fn read_tuning_state() -> TuningState {
    tauri::async_runtime::spawn_blocking(read_tuning_state_sync)
        .await
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::{Path, PathBuf};

    #[test]
    fn manifesto_tem_aprovados_e_bloqueados() {
        let data = manifest().expect("manifest.json deve ser lido sem erro");
        assert_eq!(data.execution_policy, "allow-approved");
        assert!(data.items.iter().any(|item| item.approved));
        assert!(data.items.iter().any(|item| !item.approved));
    }

    fn usa_comando(text: &str, comando: &str) -> bool {
        // Substring pura acusaria `reg_dword /d` como se fosse `rd /`, e
        // "ClearPageFileAtShutdown" como se fosse `shutdown`. O comando proibido só vale quando
        // começa no início do texto ou depois de um separador, igual à allowlist da ferramenta.
        text.match_indices(comando).any(|(index, _)| {
            match text.as_bytes().get(index.wrapping_sub(1)) {
                None => true,
                Some(&byte) => {
                    !matches!(byte, b'a'..=b'z' | b'A'..=b'Z' | b'0'..=b'9' | b'_' | b'.')
                }
            }
        })
    }

    #[test]
    fn aprovado_nao_pode_conter_comando_de_risco() {
        // A allowlist mora em tools/build-optimization-manifest.mjs. Este teste é a rede de
        // proteção: se alguém aprovar um script com bcdedit/del/rd na mão, a build quebra aqui.
        let data = manifest().expect("manifest.json valido");
        for item in data.items.iter().filter(|item| item.approved) {
            let path = Path::new(env!("CARGO_MANIFEST_DIR"))
                .join("resources/optimizations")
                .join(&item.source_path);
            let text = decode_text(&std::fs::read(&path).expect("recurso aprovado deve existir na build"))
                .to_ascii_lowercase();
            for bad in [
                "bcdedit", "del /", "rd /", "rmdir", "takeown", "icacls", "reg delete", "netsh",
                "dism", "diskpart", "shutdown", "taskkill", "sc config",
            ] {
                assert!(!usa_comando(&text, bad), "{} deveria estar bloqueado por usar {}", item.name, bad);
            }
        }
    }

    #[test]
    fn fronteira_de_comando_nao_confunde_valor_do_registry() {
        let texto = "reg add \"hkcu\\x\" /v flags /t reg_dword /d 0 /f\npause\n";
        assert!(!usa_comando(texto, "rd /"));
        assert!(!usa_comando(texto, "del /"));
        assert!(usa_comando("rd /s /q c:\\pasta", "rd /"));
        assert!(usa_comando("@echo off\nshutdown /s", "shutdown"));
    }

    #[test]
    fn gate_bloqua_quem_nao_foi_aprovado() {
        let data = manifest().unwrap();
        let negado = data.items.iter().find(|item| !item.approved).unwrap();
        assert!(gate(&data, negado).is_some());
        assert!(!prepare_optimization(negado.id.clone()).unwrap().execution_allowed);
    }

    #[test]
    fn id_com_caminho_e_rejeitado() {
        let data = manifest().unwrap();
        assert!(find_asset(&data, "../segredo").is_err());
        assert!(find_asset(&data, "a/b").is_err());
        assert!(find_asset(&data, "").is_err());
    }

    #[test]
    fn sha256_confere_com_o_vetor_oficial() {
        assert_eq!(
            hex_sha256(b"abc"),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
    }

    #[test]
    fn chaves_lidas_de_um_reg_utf16() {
        let text = "[HKEY_CURRENT_USER\\Control Panel\\Mouse]\r\n\"MouseSpeed\"=dword:00000000\r\n";
        let mut bytes = vec![0xFF, 0xFE];
        for unit in text.encode_utf16() {
            bytes.extend_from_slice(&unit.to_le_bytes());
        }
        assert_eq!(keys_touched(&bytes, "reg"), vec!["HKEY_CURRENT_USER\\Control Panel\\Mouse".to_string()]);
    }

    #[test]
    fn chaves_lidas_de_um_bat() {
        let text = "@echo off\r\nreg add \"HKCU\\Software\\Microsoft\\Windows\\DWM\" /v DisableAeroLite /t REG_DWORD /d 1 /f\r\npause\r\n";
        assert_eq!(keys_touched(text.as_bytes(), "bat"), vec!["HKCU\\Software\\Microsoft\\Windows\\DWM".to_string()]);
    }

    #[test]
    fn aspas_sao_escapadas_para_o_powerShell() {
        assert_eq!(ps_quote(r"C:\pasta\it's.bat"), r"'C:\pasta\it''s.bat'");
    }

    #[test]
    fn script_do_executor_e_ascii_para_o_powerShell5() {
        // O PowerShell 5.1 lê .ps1 sem BOM como ANSI, então o corpo gerado não pode ter acento:
        // só os caminhos, que são ASCII na prática, e mesmo assim vão entre aspas simples.
        let body = runner_script(&[PathBuf::from(r"C:\Recursos\01 - Mouse Acceleration OFF.reg")]);
        assert!(body.is_ascii(), "o script gerado tem caractere fora do ASCII");
        assert!(body.contains("$jobs += @{ kind = 'reg';"));
        assert!(body.contains("-Verb RunAs"));
        assert!(body.contains("cwd = 'C:\\Recursos'"));
        // A elevação vem antes do laço: nenhum .bat/.reg/.ps1 roda fora do processo elevado.
        let elevation = body.find("-Verb RunAs").expect("elevacao no runner");
        let loop_pos = body.find("foreach ($job in $jobs)").expect("laco de jobs no runner");
        let bat_exec = body
            .find("Start-Process -FilePath $job.path")
            .expect("execucao de .bat no runner");
        assert!(elevation < loop_pos && loop_pos < bat_exec);
    }

    #[test]
    fn todo_bat_aprovado_aparece_como_administrador() {
        let data = manifest().expect("manifest.json valido");
        for item in data
            .items
            .iter()
            .filter(|item| item.approved && item.asset_type == "bat")
        {
            assert!(item.requires_admin, "{} deveria aparecer como administrador", item.name);
        }
    }

    #[test]
    fn caminho_do_runner_perde_o_prefixo_verbatim() {
        // O cmd.exe do .bat não aceita `\\?\` como pasta atual e devolve código 1 sem rodar.
        assert_eq!(runner_path(Path::new(r"\\?\C:\Recursos\nxFPS")), r"C:\Recursos\nxFPS");
        assert_eq!(runner_path(Path::new(r"\\?\UNC\servidor\share")), r"\\servidor\share");
        assert_eq!(runner_path(Path::new(r"C:\Recursos\nxFPS")), r"C:\Recursos\nxFPS");
        let script = runner_script(&[PathBuf::from(r"\\?\C:\Recursos\HDD.bat")]);
        assert!(script.contains("path = 'C:\\Recursos\\HDD.bat'"));
        assert!(!script.contains(r"\\?\"));
    }

    #[test]
    fn perfil_de_ram_segue_a_memoria_instalada() {
        assert_eq!(pick_ram_id(2), "1-4gb-ram-reg");
        assert_eq!(pick_ram_id(4), "1-4gb-ram-reg");
        assert_eq!(pick_ram_id(7), "3-8gb-ram-reg");
        assert_eq!(pick_ram_id(12), "4-12gb-ram-reg");
        assert_eq!(pick_ram_id(16), "5-16gb-ram-reg");
        assert_eq!(pick_ram_id(24), "6-32gb-ram-reg");
        assert_eq!(pick_ram_id(64), "6-32gb-ram-reg");
    }

    #[test]
    fn script_do_svchost_vai_para_o_fim_da_rodada() {
        let mut ids = vec![
            "ssd-bat".to_string(),
            SVCHOST_ID.to_string(),
            "5-16gb-ram-reg".to_string(),
        ];
        svchost_por_ultimo(&mut ids);
        assert_eq!(
            ids,
            vec!["ssd-bat".to_string(), "5-16gb-ram-reg".to_string(), SVCHOST_ID.to_string()]
        );

        let mut sem_svchost = vec!["ssd-bat".to_string(), "5-16gb-ram-reg".to_string()];
        svchost_por_ultimo(&mut sem_svchost);
        assert_eq!(sem_svchost, vec!["ssd-bat".to_string(), "5-16gb-ram-reg".to_string()]);
    }

    #[test]
    fn rodada_em_lote_pula_perfis_que_nao_sao_do_pc() {
        let ram = Some(RamPlan::Chosen("5-16gb-ram-reg", 16));
        assert!(profile_skip("1-4gb-ram-reg", true, ram, None).is_some());
        assert!(profile_skip("6-32gb-ram-reg", true, ram, None).is_some());
        assert!(profile_skip("5-16gb-ram-reg", true, ram, None).is_none());
        assert!(profile_skip(RAM_RESET_ID, true, ram, None).is_some());
        // Escolha individual não é filtrada: o reset continua disponível para quem marcar.
        assert!(profile_skip(RAM_RESET_ID, false, ram, None).is_none());
        assert!(profile_skip("1-4gb-ram-reg", false, ram, None).is_none());
    }

    #[test]
    fn rodada_em_lote_respeita_o_disco_do_sistema() {
        assert!(profile_skip("ssd-bat", true, None, Some(true)).is_none());
        assert!(profile_skip("habilitar-trim-bat", true, None, Some(true)).is_none());
        assert!(profile_skip("hdd-bat", true, None, Some(true)).is_some());
        assert!(profile_skip("hdd-bat", true, None, Some(false)).is_none());
        assert!(profile_skip("ssd-bat", true, None, Some(false)).is_some());
        assert!(profile_skip("hdd-bat", false, None, Some(true)).is_none());
    }

    #[test]
    fn ram_desconhecida_pula_so_os_perfis() {
        let ram = Some(RamPlan::Unknown);
        assert!(profile_skip("3-8gb-ram-reg", true, ram, None).is_some());
        assert!(profile_skip("15-clear-dns-cache-ping-improve-cmd", true, ram, None).is_none());
    }

    #[test]
    fn nome_do_plano_sai_dos_parenteses() {
        assert_eq!(
            scheme_name("Power Scheme GUID: 381b4222-f694-41f0-9685-ff5bb260df2e  (nxFPS MAXIMO)"),
            "nxFPS MAXIMO"
        );
        assert_eq!(scheme_name("texto sem parenteses"), "texto sem parenteses");
    }
}
