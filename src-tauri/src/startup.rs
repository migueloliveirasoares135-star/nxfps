//! Aplicativos que abrem junto com o Windows. A lista junta as chaves Run do usuário e do
//! computador com as pastas de Inicialização; para ligar/desligar usamos o mesmo controle
//! do Gerenciador de Tarefas (StartupApproved), sem apagar o registro do aplicativo.
//! Nada aqui recebe caminho digitado na interface: o identificador vem da própria leitura.
use crate::pwsh;

const LIST_SCRIPT: &str = r#"
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8

function Get-ApprovedState([string]$key, [string]$name) {
  $bytes = $null
  try {
    $bytes = Get-ItemPropertyValue -LiteralPath $key -Name $name -ErrorAction Stop
  } catch {
    return 'enabled'
  }
  if ($bytes -is [byte[]] -and $bytes.Length -gt 0) {
    if (([int]$bytes[0] -band 1) -eq 1) { return 'disabled' }
  }
  return 'enabled'
}

$apps = @()
$runSources = @(
  @{ Prefix = 'hkcu-run'; Key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'; Approved = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run'; Location = 'user'; Admin = $false },
  @{ Prefix = 'hklm-run'; Key = 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Run'; Approved = 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run'; Location = 'machine'; Admin = $true },
  @{ Prefix = 'hklm-run32'; Key = 'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Run'; Approved = 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run32'; Location = 'machine'; Admin = $true }
)

foreach ($src in $runSources) {
  $key = Get-Item -LiteralPath $src.Key -ErrorAction SilentlyContinue
  if (-not $key) { continue }
  foreach ($name in @($key.GetValueNames())) {
    if (-not $name -or $name.Trim().Length -eq 0) { continue }
    $value = $key.GetValue($name)
    $command = ''
    if ($null -ne $value) { $command = [string]$value }
    $state = Get-ApprovedState $src.Approved $name
    $apps += [pscustomobject]@{
      id = "$($src.Prefix):$name"
      name = [string]$name
      command = $command
      location = [string]$src.Location
      enabled = ($state -eq 'enabled')
      requiresAdmin = [bool]$src.Admin
    }
  }
}

$shell = $null
try { $shell = New-Object -ComObject WScript.Shell } catch { $shell = $null }
$folderSources = @(
  @{ Prefix = 'startup-user'; Folder = [Environment]::GetFolderPath('Startup'); Approved = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\StartupFolder'; Location = 'startup-user'; Admin = $false },
  @{ Prefix = 'startup-machine'; Folder = [Environment]::GetFolderPath('CommonStartup'); Approved = 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\StartupFolder'; Location = 'startup-machine'; Admin = $true }
)

foreach ($src in $folderSources) {
  $folder = [string]$src.Folder
  if (-not $folder -or -not (Test-Path -LiteralPath $folder)) { continue }
  foreach ($file in @(Get-ChildItem -LiteralPath $folder -File -ErrorAction SilentlyContinue)) {
    if (-not $file -or $file.Name -ieq 'desktop.ini') { continue }
    $display = [IO.Path]::GetFileNameWithoutExtension($file.Name)
    $command = $file.FullName
    if ($file.Extension -ieq '.lnk' -and $shell) {
      try {
        $shortcut = $shell.CreateShortcut($file.FullName)
        if ($shortcut.TargetPath) {
          $command = [string]$shortcut.TargetPath
          if ($shortcut.Arguments) { $command = "$command $($shortcut.Arguments)" }
        }
      } catch { $null = $_ }
    }
    $state = Get-ApprovedState $src.Approved $file.Name
    $apps += [pscustomobject]@{
      id = "$($src.Prefix):$($file.Name)"
      name = $display
      command = $command
      location = [string]$src.Location
      enabled = ($state -eq 'enabled')
      requiresAdmin = [bool]$src.Admin
    }
  }
}

$json = ConvertTo-Json -Compress -Depth 5 -InputObject @{ apps = @($apps) }
$json
"#;

const TOGGLE_SCRIPT: &str = r#"
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$payload = '__PAYLOAD__'
$resultFile = Join-Path $env:TEMP '__RESULT__'

function Out-Result($ok, $canceled, $message) {
  $json = ConvertTo-Json -Compress -InputObject @{ ok = [bool]$ok; canceled = [bool]$canceled; message = [string]$message }
  Set-Content -LiteralPath $resultFile -Value $json -Encoding UTF8
  return $json
}

$data = $null
try {
  $raw = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([string]$payload))
  $data = $raw | ConvertFrom-Json
} catch {
  $data = $null
}
if (-not $data) {
  Out-Result $false $false 'invalid'
  exit
}

if ([bool]$data.requiresAdmin) {
  $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  if (-not $isAdmin) {
    Remove-Item -Force -LiteralPath $resultFile -ErrorAction SilentlyContinue
    Start-Process -FilePath powershell.exe -Verb RunAs -WindowStyle Hidden -Wait -ArgumentList '-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',('"{0}"' -f $PSCommandPath)
    Start-Sleep -Milliseconds 300
    if (-not (Test-Path -LiteralPath $resultFile)) {
      Out-Result $false $true 'uac'
      exit
    }
    Get-Content -Raw -LiteralPath $resultFile
    exit
  }
}

$key = [string]$data.key
$name = [string]$data.name
if (-not $key -or -not $name) {
  Out-Result $false $false 'invalid'
  exit
}

try {
  New-Item -Path $key -Force -ErrorAction Stop | Out-Null
  $bytes = New-Object byte[] 12
  if ([bool]$data.enabled) {
    $bytes[0] = 2
  } else {
    $bytes[0] = 3
    $stamp = [BitConverter]::GetBytes([DateTime]::UtcNow.ToFileTimeUtc())
    [Array]::Copy($stamp, 0, $bytes, 4, 8)
  }
  New-ItemProperty -LiteralPath $key -Name $name -PropertyType Binary -Value $bytes -Force -ErrorAction Stop | Out-Null
  $check = Get-ItemPropertyValue -LiteralPath $key -Name $name -ErrorAction Stop
  if ($check -is [byte[]] -and $check.Length -gt 0 -and $check[0] -eq $bytes[0]) {
    Out-Result $true $false 'ok'
  } else {
    Out-Result $false $false 'failed'
  }
} catch {
  Out-Result $false $false 'failed'
}
"#;

struct ApprovedTarget {
    key: &'static str,
    requires_admin: bool,
}

/// O prefixo do identificador escolhe a chave StartupApproved que guarda o estado.
/// Só estes cinco destinos existem: nada vindo da interface vira caminho de registro.
fn approved_target(prefix: &str) -> Option<ApprovedTarget> {
    match prefix {
        "hkcu-run" => Some(ApprovedTarget {
            key: r"HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run",
            requires_admin: false,
        }),
        "hklm-run" => Some(ApprovedTarget {
            key: r"HKLM:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run",
            requires_admin: true,
        }),
        "hklm-run32" => Some(ApprovedTarget {
            key: r"HKLM:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run32",
            requires_admin: true,
        }),
        "startup-user" => Some(ApprovedTarget {
            key: r"HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\StartupFolder",
            requires_admin: false,
        }),
        "startup-machine" => Some(ApprovedTarget {
            key: r"HKLM:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\StartupFolder",
            requires_admin: true,
        }),
        _ => None,
    }
}

fn split_id(id: &str) -> Result<(String, ApprovedTarget), String> {
    let (prefix, name) = id
        .split_once(':')
        .ok_or_else(|| "Aplicativo de inicialização inválido".to_string())?;
    let target = approved_target(prefix)
        .ok_or_else(|| "Aplicativo de inicialização inválido".to_string())?;
    if name.trim().is_empty()
        || name.len() > 512
        || name.contains('\0')
        || name.contains('\r')
        || name.contains('\n')
    {
        return Err("Aplicativo de inicialização inválido".to_string());
    }
    Ok((name.to_string(), target))
}

fn base64_encode(input: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::new();
    for chunk in input.chunks(3) {
        let first = chunk[0] as u32;
        let second = chunk.get(1).copied().unwrap_or(0) as u32;
        let third = chunk.get(2).copied().unwrap_or(0) as u32;
        let group = (first << 16) | (second << 8) | third;
        out.push(TABLE[((group >> 18) & 0x3f) as usize] as char);
        out.push(TABLE[((group >> 12) & 0x3f) as usize] as char);
        out.push(if chunk.len() > 1 {
            TABLE[((group >> 6) & 0x3f) as usize] as char
        } else {
            '='
        });
        out.push(if chunk.len() > 2 {
            TABLE[(group & 0x3f) as usize] as char
        } else {
            '='
        });
    }
    out
}

fn stamp() -> u128 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_nanos())
        .unwrap_or(0)
}

#[tauri::command]
pub async fn list_startup_apps() -> Result<serde_json::Value, String> {
    let path = std::env::temp_dir().join(format!(
        "nxfps-startup-list-{}-{}.ps1",
        std::process::id(),
        stamp()
    ));
    tauri::async_runtime::spawn_blocking(move || {
        std::fs::write(&path, LIST_SCRIPT)
            .map_err(|_| "Não foi possível ler os aplicativos de inicialização".to_string())?;
        let output = pwsh::run_file_json(&path, &[]);
        let _ = std::fs::remove_file(&path);
        output
    })
    .await
    .map_err(|_| "Não foi possível consultar os aplicativos de inicialização".to_string())?
}

/// Liga/desliga um aplicativo da lista sem desinstalar nada. Entradas do computador inteiro
/// (HKLM e pasta comum) pedem UAC uma vez; se o usuário fechar, devolve `canceled: true`.
#[tauri::command]
pub async fn set_startup_app(id: String, enabled: bool) -> Result<serde_json::Value, String> {
    let (name, target) = split_id(&id)?;
    let payload = serde_json::json!({
        "key": target.key,
        "name": name,
        "enabled": enabled,
        "requiresAdmin": target.requires_admin,
    })
    .to_string();
    let nonce = format!("{}-{}", std::process::id(), stamp());
    let result_name = format!("nxfps-startup-apply-{nonce}.json");
    let script = TOGGLE_SCRIPT
        .replace("__RESULT__", &result_name)
        .replace("__PAYLOAD__", &base64_encode(payload.as_bytes()));
    let script_path = std::env::temp_dir().join(format!("nxfps-startup-apply-{nonce}.ps1"));
    let result_path = std::env::temp_dir().join(&result_name);

    tauri::async_runtime::spawn_blocking(move || {
        std::fs::write(&script_path, script)
            .map_err(|_| "Não foi possível preparar o ajuste no Windows".to_string())?;
        let output = pwsh::run_file_json(&script_path, &[]);
        let _ = std::fs::remove_file(&script_path);
        let _ = std::fs::remove_file(&result_path);
        output
    })
    .await
    .map_err(|_| "Não foi possível alterar a inicialização do Windows".to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn base64_bate_com_vetor_conhecido() {
        assert_eq!(base64_encode(b"NXFPS"), "TlhGUFM=");
        assert_eq!(base64_encode(b"abc"), "YWJj");
        assert_eq!(base64_encode(b"a"), "YQ==");
    }

    #[test]
    fn ids_desconhecidos_e_vazios_sao_rejeitados() {
        assert!(split_id("hkcu-run:Discord").is_ok());
        assert!(split_id("startup-user:Spotify.lnk").is_ok());
        assert!(split_id("hkcu-run:").is_err());
        assert!(split_id("hkcu-run:   ").is_err());
        assert!(split_id("outro:Discord").is_err());
        assert!(split_id("sem-prefixo").is_err());
        assert!(split_id("hkcu-run:a\nb").is_err());
    }

    #[test]
    fn chaves_do_computador_pedem_administrador() {
        assert!(!split_id("hkcu-run:Discord").unwrap().1.requires_admin);
        assert!(!split_id("startup-user:Atalho.lnk").unwrap().1.requires_admin);
        assert!(split_id("hklm-run:Steam").unwrap().1.requires_admin);
        assert!(split_id("hklm-run32:Old").unwrap().1.requires_admin);
        assert!(split_id("startup-machine:All.lnk").unwrap().1.requires_admin);
    }

    #[test]
    fn scripts_embutidos_sao_ascii() {
        assert!(LIST_SCRIPT.is_ascii());
        assert!(TOGGLE_SCRIPT.is_ascii());
    }
}
