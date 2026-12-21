$Host.UI.RawUI.WindowTitle = "nxFPS - Prioridade Alta FiveM"
Clear-Host

Write-Host "Procurando processos do FiveM..."
Write-Host ""

$processos = Get-Process -ErrorAction SilentlyContinue | Where-Object {
    $_.ProcessName -like "FiveM*"
}

if (-not $processos) {
    Write-Host "FiveM nao foi encontrado. Abra o FiveM e execute novamente."
} else {
    foreach ($processo in $processos) {
        try {
            $processo.PriorityClass = [System.Diagnostics.ProcessPriorityClass]::High
            Write-Host "$($processo.ProcessName) -> Prioridade Alta"
        }
        catch {
            Write-Host "$($processo.ProcessName) -> Nao foi possivel alterar a prioridade"
        }
    }
}

Write-Host ""
Read-Host "Pressione ENTER para fechar"
