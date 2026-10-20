//! FiveM: onde está instalado, quanto pesa o cache e como abrir pelo painel.
//! Os caminhos saem do próprio Windows (variáveis de ambiente do usuário), nunca da interface.
use crate::pwsh;
use serde::Deserialize;

const FIVEM_PROBE: &str = r#"
$root = Join-Path $env:LOCALAPPDATA 'FiveM'
$data = Join-Path $root 'FiveM.app\data'
$exe = ''
if (Test-Path -Path $root) {
  $exe = (Get-ChildItem -LiteralPath $root -Filter '*.exe' -Recurse -Depth 2 -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -match '^(fivem|FiveM Launcher|cfxgo)' } |
    Sort-Object Length -Descending | Select-Object -First 1).FullName
}
if (-not $exe) {
  $cmd = (Get-ItemProperty -Path 'Registry::HKEY_CLASSES_ROOT\fivem\shell\open\command' -ErrorAction SilentlyContinue).'(default')
  if ($cmd -and $cmd -match '"([^"]+\.exe)"') { $exe = $Matches[1] }
}
$folders = @('cache','server-cache','server-cache-priv','blob_cache_1','blob_files_1','tmp')
$items = @()
$total = [int64]0
foreach ($f in $folders) {
  $p = Join-Path $data $f
  if (-not (Test-Path -Path $p)) { continue }
  $files = @(Get-ChildItem -LiteralPath $p -Recurse -File -Force -ErrorAction SilentlyContinue)
  $bytes = [int64](($files | Measure-Object -Property Length -Sum).Sum)
  if (-not $bytes) { $bytes = [int64]0 }
  $total += $bytes
  $items += [pscustomobject]@{ name=$f; path=$p; files=[int]$files.Count; bytes=$bytes }
}
[pscustomobject]@{
  installed = (Test-Path -Path $root)
  rootPath = $root
  dataPath = $data
  exePath = $exe
  cacheBytes = $total
  caches = $items
} | ConvertTo-Json -Compress -Depth 4
"#;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FiveMTarget {
    pub id: String,
    #[serde(default)]
    pub connect: Option<String>,
}

fn connectable(value: &str) -> bool {
    !value.is_empty()
        && value.len() <= 96
        && value
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | ':' | '-' | '_'))
}

#[tauri::command]
pub async fn get_fivem_info() -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(|| pwsh::run_json(&pwsh::script(FIVEM_PROBE)))
        .await
        .map_err(|_| "Não foi possível procurar o FiveM".to_string())?
}

/// Abre o FiveM (opcionalmente já conectado a um servidor). Sem shell no meio: o executável
/// e os argumentos vão direto para CreateProcess.
#[tauri::command]
pub async fn launch_fivem(target: FiveMTarget) -> Result<(), String> {
    let connect = match target.connect.as_deref() {
        Some(value) if connectable(value) => Some(value.to_string()),
        Some(_) => return Err("Endereço de servidor inválido".to_string()),
        None => None,
    };
    tauri::async_runtime::spawn_blocking(move || {
        let probe = pwsh::run_json(&pwsh::script(FIVEM_PROBE))?;
        let exe = probe
            .get("exePath")
            .and_then(serde_json::Value::as_str)
            .filter(|value| !value.is_empty())
            .ok_or_else(|| "FiveM não foi encontrado neste PC".to_string())?;
        if exe.starts_with(r"\\") || !exe.to_ascii_lowercase().ends_with(".exe") {
            return Err("Caminho do FiveM inesperado".to_string());
        }
        match &connect {
            Some(address) => pwsh::spawn_detached(exe, &["connect", address.as_str()]),
            None => pwsh::spawn_detached(exe, &[]),
        }
    })
    .await
    .map_err(|_| "Não foi possível abrir o FiveM".to_string())?
}

/// Apaga o conteúdo das pastas de cache conhecidas do FiveM. A lista de pastas é fixa:
/// `targetId` só escolhe um item dela, nunca um caminho livre.
#[tauri::command]
pub async fn clear_fivem_cache(target: FiveMTarget) -> Result<serde_json::Value, String> {
    let id = target.id;
    tauri::async_runtime::spawn_blocking(move || {
        let probe = pwsh::run_json(&pwsh::script(FIVEM_PROBE))?;
        if !probe
            .get("installed")
            .and_then(serde_json::Value::as_bool)
            .unwrap_or(false)
        {
            return Err("FiveM não está instalado neste PC".to_string());
        }
        let data_path = probe
            .get("dataPath")
            .and_then(serde_json::Value::as_str)
            .unwrap_or_default()
            .to_string();
        let folder = match id.as_str() {
            "all" => String::new(),
            "cache" => "cache".to_string(),
            "server-cache" => "server-cache".to_string(),
            "server-cache-priv" => "server-cache-priv".to_string(),
            "blob" => "blob".to_string(),
            "tmp" => "tmp".to_string(),
            _ => return Err("Cache desconhecido".to_string()),
        };
        if data_path.is_empty() {
            return Err("Pasta de dados do FiveM não encontrada".to_string());
        }
        let script = five_m_clean_script(&data_path, &folder);
        pwsh::run_json(&script)
    })
    .await
    .map_err(|_| "Não foi possível limpar o cache do FiveM".to_string())?
}

/// O script só anda dentro de `<dataPath>\<pasta permitida>`. `blob` cobre as duas pastas
/// de blob; `all` cobre todas. Nada aqui aceita caminho digitado pelo usuário.
fn five_m_clean_script(data_path: &str, folder: &str) -> String {
    let groups: Vec<&str> = match folder {
        "" => vec!["cache", "server-cache", "server-cache-priv", "blob_cache_1", "blob_files_1", "tmp"],
        "blob" => vec!["blob_cache_1", "blob_files_1"],
        other => vec![other],
    };
    let mut body = String::from("$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;$data='");
    body.push_str(&data_path.replace('\'', "''"));
    body.push_str("';$report=@();foreach($name in @(");
    let names: Vec<String> = groups.iter().map(|g| format!("'{g}'")).collect();
    body.push_str(&names.join(","));
    body.push_str(
        r#")){
  $p = Join-Path $data $name
  if (-not (Test-Path -LiteralPath $p)) { continue }
  $before = @(Get-ChildItem -LiteralPath $p -Recurse -File -Force -ErrorAction SilentlyContinue)
  $bytes = [int64](($before | Measure-Object -Property Length -Sum).Sum)
  if (-not $bytes) { $bytes = [int64]0 }
  Get-ChildItem -LiteralPath $p -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
  $after = @(Get-ChildItem -LiteralPath $p -Recurse -File -Force -ErrorAction SilentlyContinue)
  $kept = [int64](($after | Measure-Object -Property Length -Sum).Sum)
  if (-not $kept) { $kept = [int64]0 }
  $report += [pscustomobject]@{ name=$name; removed=[int]($before.Count - $after.Count); freedBytes=[int64]($bytes - $kept) }
}
[pscustomobject]@{ freedBytes=(($report | Measure-Object -Property freedBytes -Sum).Sum); groups=$report } | ConvertTo-Json -Compress -Depth 4
"#,
    );
    body
}
