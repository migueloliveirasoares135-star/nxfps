# Os scripts PowerShell vivem dentro de constantes r#"..."# no Rust. O compilador não olha o
# conteúdo, e um erro de sintaxe só aparece em tempo de execução, na máquina do cliente.
# Este script parseia cada bloco com o parser AST do próprio Windows e falha antes do build.
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\check-pwsh.ps1
#
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$src = Join-Path $PSScriptRoot '..\src-tauri\src'
$failures = 0
$checked = 0

function Convert-RustTemplate([string]$body) {
  # Um template de format! não é PowerShell até o Rust preencher. Devolve as chaves de escape
  # ao tamanho real e troca cada {campo} por um valor qualquer, só para o parser conseguir ler.
  $text = $body -replace '\{\{', [char]1 -replace '\}\}', [char]2
  $text = [regex]::Replace($text, '\{[A-Za-z0-9_:.]*\}', '0')
  return $text.Replace([string][char]1, '{').Replace([string][char]2, '}')
}

foreach ($file in Get-ChildItem -LiteralPath $src -Filter *.rs) {
  $text = Get-Content -LiteralPath $file.FullName -Raw
  foreach ($block in [regex]::Matches($text, 'r#"(.*?)"#', 'Singleline')) {
    $body = (Convert-RustTemplate $block.Groups[1].Value).Trim()
    # Fragmento que começa no meio de uma expressão (ex.: ")){") não fecha sozinho: só o
    # script completo, já montado pelo Rust, faz sentido. Só avaliamos blocos que começam um script.
    if ($body -notmatch '^[$@(\[]' -and $body -notmatch '^(Get-|Set-|Remove-|ConvertTo-|Clear-|if|foreach)') { continue }
    $checked++
    $line = 1 + ($text.Substring(0, $block.Index) -split "`n").Count
    $errors = $null
    [void][System.Management.Automation.Language.Parser]::ParseInput($body, [ref]$null, [ref]$errors)
    foreach ($seen in ($errors | Select-Object -Unique Message, Extent)) {
      $failures++
      Write-Host "$($file.Name):$line -> $($seen.Message.Trim())" -ForegroundColor Red
    }
  }
}

# O script do executor nasce montado em tempo de execução: cabeça + uma linha por arquivo +
# cauda. Parsear as metades soltas não prova que o arquivo inteiro fecha, então montamos aqui
# uma rodada fictícia e avaliamos o texto completo, do jeito que o PowerShell elevado vai ler.
$executorPath = Join-Path $src 'executor.rs'
if (Test-Path -LiteralPath $executorPath) {
  $text = Get-Content -LiteralPath $executorPath -Raw
  $head = [regex]::Match($text, 'const RUNNER_HEAD: &str = r#"(.*?)"#', 'Singleline')
  $tail = [regex]::Match($text, 'const RUNNER_TAIL: &str = r#"(.*?)"#', 'Singleline')
  if ($head.Success -and $tail.Success) {
    $jobs = "`$jobs += @{ kind = 'reg'; path = 'C:\rec\01.reg'; id = '0' }`n"
    $jobs += "`$jobs += @{ kind = 'bat'; path = 'C:\rec\02.bat'; id = '1' }`n"
    $body = $head.Groups[1].Value + $jobs + $tail.Groups[1].Value
    # O arquivo é escrito com BOM UTF-8, mas corpo ASCII continua sendo o seguro: o PowerShell 5.1
    # lê .ps1 sem BOM como ANSI e um acento viraria outro caractere no meio do comando.
    if ($body -match '[^\x00-\x7F]') {
      $failures++
      Write-Host 'executor.rs (rodada montada) tem caractere fora do ASCII.' -ForegroundColor Red
    }
    $checked++
    $errors = $null
    [void][System.Management.Automation.Language.Parser]::ParseInput($body, [ref]$null, [ref]$errors)
    foreach ($seen in ($errors | Select-Object -Unique Message)) {
      $failures++
      Write-Host "executor.rs (rodada montada) -> $($seen.Message.Trim())" -ForegroundColor Red
    }
  } else {
    $failures++
    Write-Host 'executor.rs não expõe RUNNER_HEAD/RUNNER_TAIL como constantes cruas.' -ForegroundColor Red
  }
}

if ($failures -gt 0) {
  Write-Host "ERRO: $failures problema(s) de sintaxe em $checked script(s)." -ForegroundColor Red
  exit 1
}
Write-Host "OK: $checked script(s) PowerShell embutido(s) parseiam sem erro." -ForegroundColor Green
