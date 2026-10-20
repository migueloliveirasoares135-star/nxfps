//! Preferências que alteram o Windows de verdade: iniciar com o sistema e ponto de restauração.
//! Nada aqui recebe caminho digitado na interface. A chave de autoinício é fixa e aponta para
//! o próprio executável; o ponto de restauração é criado pelo Windows, sem script nosso.
use crate::pwsh;
use std::path::PathBuf;
use std::process::Command;

const RUN_KEY: &str = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
const RUN_VALUE: &str = "NXFPS";

fn reg(args: &[&str]) -> Result<bool, String> {
    let mut command = Command::new("reg.exe");
    command
        .args(args)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(pwsh::CREATE_NO_WINDOW);
    }
    // O reg.exe devolve código de saída: 0 é sucesso, qualquer outra coisa é "não está lá".
    let status = command
        .spawn()
        .map_err(|_| "Não foi possível falar com o registro do Windows".to_string())?
        .wait()
        .map_err(|_| "Não foi possível falar com o registro do Windows".to_string())?;
    Ok(status.success())
}

fn own_exe() -> Result<String, String> {
    let exe = std::env::current_exe().map_err(|_| "Não foi possível achar o próprio NXFPS".to_string())?;
    let path = exe.to_string_lossy().to_string();
    if path.contains('"') || !path.to_ascii_lowercase().ends_with(".exe") {
        return Err("Caminho do NXFPS inesperado".to_string());
    }
    Ok(path)
}

#[tauri::command]
pub async fn get_autostart() -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(|| {
        reg(&["query", RUN_KEY, "/v", RUN_VALUE])
    })
    .await
    .map_err(|_| "Não foi possível ler a inicialização do Windows".to_string())?
}

/// Liga/desliga o "iniciar com o Windows" escrevendo na Run do próprio usuário: não pede
/// administrador e some se o painel for desinstalado pelo instalador.
#[tauri::command]
pub async fn set_autostart(enabled: bool) -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(move || {
        if !enabled {
            return reg(&["delete", RUN_KEY, "/v", RUN_VALUE, "/f"]);
        }
        let path = own_exe()?;
        reg(&[
            "add", RUN_KEY, "/v", RUN_VALUE, "/t", "REG_SZ", "/d", &path, "/f",
        ])
    })
    .await
    .map_err(|_| "Não foi possível mudar a inicialização do Windows".to_string())?
}

/// O texto do ponto fica em ASCII de propósito: o PowerShell 5.1 lê .ps1 sem BOM como ANSI
/// e acento viraria lixo no nome do ponto criado no Windows.
const RESTORE_SCRIPT: &str = r#"
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$resultFile = Join-Path $env:TEMP 'nxfps-restore.json'

function Out-Result($created, $canceled, $detail) {
  $json = ConvertTo-Json -Compress -InputObject @{ created = $created; canceled = $canceled; detail = $detail }
  Set-Content -Path $resultFile -Value $json -Encoding UTF8
  $json
}

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
  Remove-Item -Force -Path $resultFile
  Start-Process -FilePath powershell.exe -Verb RunAs -WindowStyle Hidden -Wait -ArgumentList '-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',('"{0}"' -f $PSCommandPath)
  Start-Sleep -Milliseconds 400
  if (-not (Test-Path -Path $resultFile)) {
    Remove-Item -Force -Path $resultFile
    @{ created = $false; canceled = $true; detail = 'uac' } | ConvertTo-Json -Compress
    exit
  }
  Get-Content -Raw -Path $resultFile
  exit
}

$drive = $env:SystemDrive
if (-not $drive) { $drive = 'C:' }
Enable-ComputerRestore -Drive ($drive + '\')
try {
  Checkpoint-Computer -Description 'NXFPS antes das otimizacoes' -RestorePointType MODIFY_SETTINGS -ErrorAction Stop
  Out-Result $true $false 'ok'
} catch {
  Out-Result $false $false 'protection'
}
"#;

fn restore_script_path() -> PathBuf {
    std::env::temp_dir().join("nxfps-restore.ps1")
}

/// Cria um ponto de restauração antes das otimizações. Se o usuário fechar o UAC, devolve
/// `{ canceled: true }` e a interface avisa em vez de mostrar tela de erro.
#[tauri::command]
pub async fn create_restore_point() -> Result<serde_json::Value, String> {
    let path = restore_script_path();
    tauri::async_runtime::spawn_blocking(move || {
        std::fs::write(&path, RESTORE_SCRIPT)
            .map_err(|_| "Não foi possível preparar a tarefa no Windows".to_string())?;
        pwsh::run_file_json(&path, &[])
    })
    .await
    .map_err(|_| "Não foi possível criar o ponto de restauração".to_string())?
}
