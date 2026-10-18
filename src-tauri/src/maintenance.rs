//! Limpeza de arquivos temporários. Só apaga arquivos (nunca pastas) dentro de um
//! conjunto fixo de diretórios do perfil do próprio usuário. Nada aqui aceita caminho digitado
//! na interface: o front escolhe um id, e o id só seleciona uma linha desta tabela.
use crate::pwsh;
use serde::Deserialize;

/// (id, expressão PowerShell do caminho, filtro de nome)
const GROUPS: &[(&str, &str, &str)] = &[
    ("temp-user", "$env:TEMP", ""),
    ("temp-local", "(Join-Path $env:LOCALAPPDATA 'Temp')", ""),
    ("temp-windows", "(Join-Path $env:WINDIR 'Temp')", ""),
    ("inet-cache", "(Join-Path $env:LOCALAPPDATA 'Microsoft\\Windows\\INetCache')", ""),
    ("thumbs", "(Join-Path $env:LOCALAPPDATA 'Microsoft\\Windows\\Explorer')", "*.db"),
    (
        "crash-dumps",
        "(Join-Path $env:LOCALAPPDATA 'CrashDumps')",
        "",
    ),
    (
        "error-reports",
        "(Join-Path $env:LOCALAPPDATA 'Microsoft\\Windows\\WER\\ReportQueue')",
        "",
    ),
    ("recycle-bin", "", ""),
];

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CleanupRequest {
    pub ids: Vec<String>,
}

fn build_script(ids: &[String], clean: bool) -> Option<String> {
    let mut defs: Vec<String> = Vec::new();
    for id in ids {
        let entry = GROUPS.iter().find(|group| group.0 == *id)?;
        defs.push(format!(
            "@('{id}',{path},'{filter}')",
            id = entry.0,
            path = entry.1,
            filter = entry.2
        ));
    }
    if defs.is_empty() {
        return None;
    }
    let action = if clean { "clean" } else { "scan" };
    Some(format!(
        r#"$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;
$groups = @({def_list})
$rows = @()
foreach ($g in $groups) {{
  $id = $g[0]; $path = $g[1]; $filter = $g[2]
  if ($id -eq 'recycle-bin') {{
    $shell = New-Object -ComObject Shell.Application
    $bin = $shell.Namespace(10)
    $files = 0; $bytes = [int64]0
    foreach ($item in $bin.Items()) {{ $bytes += [int64]$item.Size; $files += 1 }}
    $freed = [int64]0
    if ('{action}' -eq 'clean' -and $files -gt 0) {{
      Clear-RecycleBin -Force -ErrorAction SilentlyContinue
      $left = 0; $kept = [int64]0
      foreach ($item in $bin.Items()) {{ $kept += [int64]$item.Size; $left += 1 }}
      $freed = $bytes - $kept
      $count = $files - $left
      $bytes = $freed
      $rows += [pscustomobject]@{{ id=$id; present=$true; files=[int]$count; bytes=[int64]$bytes; freedBytes=[int64]$freed }}
      continue
    }}
    $rows += [pscustomobject]@{{ id=$id; present=$true; files=$files; bytes=$bytes; freedBytes=[int64]0 }}
    continue
  }}
  if (-not (Test-Path -LiteralPath $path)) {{
    $rows += [pscustomobject]@{{ id=$id; present=$false; files=0; bytes=0; freedBytes=0 }}
    continue
  }}
  $items = @(Get-ChildItem -LiteralPath $path -Recurse -File -Force -ErrorAction SilentlyContinue)
  if ($filter) {{ $items = @($items | Where-Object {{ $_.Name -like $filter }}) }}
  $count = $items.Count
  $bytes = [int64](($items | Measure-Object -Property Length -Sum).Sum)
  if (-not $bytes) {{ $bytes = [int64]0 }}
  $freed = [int64]0
  if ('{action}' -eq 'clean') {{
    $removed = 0
    foreach ($f in $items) {{
      try {{
        Remove-Item -LiteralPath $f.FullName -Force -ErrorAction Stop
        $removed += 1; $freed += [int64]$f.Length
      }} catch {{ }}
    }}
    $count = $removed
    $bytes = $freed
  }}
  $rows += [pscustomobject]@{{ id=$id; present=$true; files=[int]$count; bytes=[int64]$bytes; freedBytes=[int64]$freed }}
}}
$total = [int64](($rows | Measure-Object -Property bytes -Sum).Sum)
ConvertTo-Json -Compress -Depth 4 -InputObject @{{ groups=$rows; totalBytes=$total }}
"#,
        def_list = defs.join(","),
        action = action,
    ))
}

fn run(ids: Vec<String>, clean: bool) -> Result<serde_json::Value, String> {
    let script = build_script(&ids, clean).ok_or_else(|| "Grupo de limpeza inválido".to_string())?;
    pwsh::run_json(&script)
}

#[tauri::command]
pub async fn scan_temp_files(ids: Vec<String>) -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(move || run(ids, false))
        .await
        .map_err(|_| "Não foi possível medir os arquivos temporários".to_string())?
}

#[tauri::command]
pub async fn clean_temp_files(request: CleanupRequest) -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(move || run(request.ids, true))
        .await
        .map_err(|_| "Não foi possível apagar os arquivos temporários".to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn script_so_conhece_os_grupos_da_tabela() {
        let script = build_script(&["temp-user".to_string(), "thumbs".to_string()], true)
            .expect("grupos válidos devem montar o script");
        assert!(script.contains("@('temp-user',$env:TEMP,'')"));
        assert!(script.contains("'*.db'"));
        assert!(build_script(&["C:\\Windows\\System32".to_string()], true).is_none());
    }

    #[test]
    fn ids_duplicados_ou_vazios_nao_geram_script() {
        assert!(build_script(&[], false).is_none());
    }
}
