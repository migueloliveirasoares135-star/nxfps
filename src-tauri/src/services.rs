//! Serviços do Windows que o painel pode reativar. A lista é uma constante de código: a
//! interface nunca escolhe qual serviço mexer. Não instalamos nada (o Sysmon ficou de fora).
use crate::pwsh;
use std::path::PathBuf;

const SERVICES_SCRIPT: &str = r#"
param([switch]$Fix)
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$names = @('PcaSvc','DPS','DiagTrack','SysMain','SystemEventsBroker','TBS','SecurityHealthService','wscsvc','PlugPlay','EventLog','MpsSvc')
$resultFile = Join-Path $env:TEMP 'nxfps-services.json'

function Get-ServiceRows([bool]$FixNow) {
  $rows = @()
  foreach ($n in $names) {
    $svc = Get-CimInstance Win32_Service -Filter "Name='$n'"
    if (-not $svc) {
      $rows += [pscustomobject]@{ name=$n; displayName=$n; before='Absent'; after='Absent'; result='absent' }
      continue
    }
    $before = [string]$svc.State
    $display = [string]$svc.DisplayName
    if (-not $FixNow) {
      $rows += [pscustomobject]@{ name=$n; displayName=$display; before=$before; after=$before; result='seen' }
      continue
    }
    if ($before -eq 'Running') {
      $rows += [pscustomobject]@{ name=$n; displayName=$display; before=$before; after=$before; result='already-running' }
      continue
    }
    if ($svc.StartMode -eq 'Disabled') { Set-Service -Name $n -StartupType Automatic }
    Start-Service -Name $n
    $after = [string](Get-CimInstance Win32_Service -Filter "Name='$n'").State
    $outcome = if ($after -eq 'Running') { 'started' } else { 'failed' }
    $rows += [pscustomobject]@{ name=$n; displayName=$display; before=$before; after=$after; result=$outcome }
  }
  return $rows
}

if ($Fix) {
  $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  if (-not $isAdmin) {
    Remove-Item -Force -Path $resultFile
    Start-Process -FilePath powershell.exe -Verb RunAs -WindowStyle Hidden -Wait -ArgumentList '-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',('"{0}"' -f $PSCommandPath),'-Fix'
    if (-not (Test-Path -Path $resultFile)) {
      @{ canceled = $true } | ConvertTo-Json -Compress
      exit
    }
    Get-Content -Raw -Path $resultFile
    exit
  }
}

$rows = @(Get-ServiceRows -FixNow ([bool]$Fix))
$json = ConvertTo-Json -Compress -Depth 6 -InputObject @{ canceled = $false; services = $rows }
Set-Content -Path $resultFile -Value $json -Encoding UTF8
$json
"#;

fn script_path() -> PathBuf {
    std::env::temp_dir().join("nxfps-services.ps1")
}

async fn run(fix: bool) -> Result<serde_json::Value, String> {
    let path = script_path();
    let extra: Vec<&str> = if fix { vec!["-Fix"] } else { vec![] };
    tauri::async_runtime::spawn_blocking(move || {
        std::fs::write(&path, SERVICES_SCRIPT)
            .map_err(|_| "Não foi possível preparar a tarefa no Windows".to_string())?;
        pwsh::run_file_json(&path, &extra)
    })
    .await
    .map_err(|_| "Não foi possível consultar os serviços do Windows".to_string())?
}

#[tauri::command]
pub async fn list_services() -> Result<serde_json::Value, String> {
    run(false).await
}

/// Reativa apenas os serviços da lista fixa. Se o usuário fechar o UAC, devolve
/// `{ canceled: true }` para o painel avisar em vez de mostrar uma tela de erro.
#[tauri::command]
pub async fn fix_services() -> Result<serde_json::Value, String> {
    run(true).await
}
