# nxFPS - Remover/Desativar recursos de IA do Windows
# Executar como Administrador.
# Windows 11: tenta desativar/remover os recursos de IA suportados e presentes.
# Windows 10: aplica apenas o que existir/for aplicavel.
# O script verifica o estado antes e depois e nao remove componentes criticos compartilhados do Windows.

$ErrorActionPreference = "SilentlyContinue"
$Host.UI.RawUI.WindowTitle = "nxFPS - Remover/Desativar IA do Windows"

function Write-OK($m)   { Write-Host "[OK] $m" -ForegroundColor Green }
function Write-INFO($m) { Write-Host "[INFO] $m" -ForegroundColor Cyan }
function Write-WARN($m) { Write-Host "[AVISO] $m" -ForegroundColor Yellow }
function Write-FAIL($m) { Write-Host "[ERRO] $m" -ForegroundColor Red }

# O painel nxFPS ja abre a rodada elevada e sem janela: este arquivo nao pede elevacao de novo.

Clear-Host
Write-Host "============================================================"
Write-Host "       nxFPS - Remover/Desativar IA do Windows"
Write-Host "============================================================"
Write-Host ""

$build = [Environment]::OSVersion.Version.Build
$isWin11 = $build -ge 22000
$os = Get-CimInstance Win32_OperatingSystem
Write-INFO ("Sistema: {0} | Build: {1}" -f $os.Caption, $build)

if ($isWin11) {
    Write-INFO "Windows 11 detectado: perfil completo sera aplicado."
} else {
    Write-INFO "Windows 10 detectado: somente itens existentes/aplicaveis serao alterados."
}
Write-Host ""

function Set-DwordPolicy {
    param(
        [string]$Path,
        [string]$Name,
        [int64]$Value,
        [string]$Label
    )

    try {
        if (-not (Test-Path $Path)) {
            New-Item -Path $Path -Force | Out-Null
        }

        $old = (Get-ItemProperty -Path $Path -Name $Name -ErrorAction SilentlyContinue).$Name
        if ($null -ne $old -and [int64]$old -eq $Value) {
            Write-OK "$Label ja estava desativado/configurado."
            return
        }

        New-ItemProperty -Path $Path -Name $Name -PropertyType DWord -Value $Value -Force | Out-Null
        $new = (Get-ItemProperty -Path $Path -Name $Name -ErrorAction SilentlyContinue).$Name

        if ($null -ne $new -and [int64]$new -eq $Value) {
            Write-OK "$Label desativado/configurado."
        } else {
            Write-FAIL "Nao foi possivel confirmar: $Label"
        }
    } catch {
        Write-FAIL "$Label - $($_.Exception.Message)"
    }
}

function Remove-AppxByPattern {
    param(
        [string[]]$Patterns,
        [string]$Label
    )

    $found = @()
    foreach ($pattern in $Patterns) {
        $found += Get-AppxPackage -AllUsers | Where-Object {
            $_.Name -like $pattern -or $_.PackageFullName -like $pattern
        }
    }
    $found = $found | Sort-Object PackageFullName -Unique

    if (-not $found) {
        Write-OK "${Label}: nao instalado / ja removido."
        return
    }

    Write-INFO "$Label encontrado: $($found.Count) pacote(s)."
    foreach ($pkg in $found) {
        Write-INFO "Removendo: $($pkg.Name)"
        try {
            Remove-AppxPackage -Package $pkg.PackageFullName -AllUsers -ErrorAction SilentlyContinue
        } catch {}

        # Remove o provisionamento para novos usuarios somente quando for pacote provisionado correspondente.
        $prov = Get-AppxProvisionedPackage -Online | Where-Object {
            $_.DisplayName -eq $pkg.Name -or $_.PackageName -like "*$($pkg.Name)*"
        }
        foreach ($p in $prov) {
            try {
                Remove-AppxProvisionedPackage -Online -PackageName $p.PackageName -AllUsers | Out-Null
            } catch {}
        }
    }

    $remaining = @()
    foreach ($pattern in $Patterns) {
        $remaining += Get-AppxPackage -AllUsers | Where-Object {
            $_.Name -like $pattern -or $_.PackageFullName -like $pattern
        }
    }

    if ($remaining.Count -eq 0) {
        Write-OK "$Label removido."
    } else {
        Write-WARN "$Label ainda possui componente(s) integrado(s) ou protegido(s)."
    }
}

function Disable-RecallFeature {
    if (-not $isWin11) {
        Write-OK "Recall: nao aplicavel ao Windows 10."
        return
    }

    $features = Get-WindowsOptionalFeature -Online | Where-Object {
        $_.FeatureName -match "Recall"
    }

    if (-not $features) {
        Write-OK "Recall: recurso opcional nao encontrado / ja removido."
        return
    }

    foreach ($f in $features) {
        if ($f.State -match "Enabled") {
            Write-INFO "Desativando recurso opcional Recall: $($f.FeatureName)"
            try {
                Disable-WindowsOptionalFeature -Online -FeatureName $f.FeatureName -Remove -NoRestart | Out-Null
            } catch {
                try {
                    Disable-WindowsOptionalFeature -Online -FeatureName $f.FeatureName -NoRestart | Out-Null
                } catch {}
            }
        } else {
            Write-OK "Recall ($($f.FeatureName)): ja estava $($f.State)."
        }
    }

    $check = Get-WindowsOptionalFeature -Online | Where-Object {
        $_.FeatureName -match "Recall"
    }
    if (($check | Where-Object { $_.State -match "Enabled" }).Count -eq 0) {
        Write-OK "Recall desativado."
    } else {
        Write-WARN "Recall ainda aparece habilitado; pode exigir reinicializacao/edicao compatível."
    }
}

function Disable-ServiceIfPresent {
    param([string]$Name,[string]$Label)

    $svc = Get-Service -Name $Name -ErrorAction SilentlyContinue
    if (-not $svc) {
        Write-OK "${Label}: servico nao encontrado / nao instalado."
        return
    }

    try {
        if ($svc.Status -ne "Stopped") {
            Stop-Service -Name $Name -Force -ErrorAction SilentlyContinue
        }
        Set-Service -Name $Name -StartupType Disabled -ErrorAction SilentlyContinue

        $svc2 = Get-CimInstance Win32_Service -Filter "Name='$Name'"
        if ($svc2.StartMode -eq "Disabled") {
            Write-OK "$Label desativado."
        } else {
            Write-WARN "$Label encontrado, mas nao foi possivel confirmar Inicializacao=Desativado."
        }
    } catch {
        Write-FAIL "$Label - $($_.Exception.Message)"
    }
}

Write-Host ""
Write-Host "-------------------- COPILOT --------------------"

# Copilot classico
Set-DwordPolicy `
    "HKCU:\SOFTWARE\Policies\Microsoft\Windows\WindowsCopilot" `
    "TurnOffWindowsCopilot" 1 `
    "Copilot do Windows"

# Politica mais nova do Windows AI
if ($isWin11) {
    Set-DwordPolicy `
        "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsAI" `
        "RemoveMicrosoftCopilotApp" 1 `
        "Politica de remocao do aplicativo Microsoft Copilot"
}

# Remove somente pacotes cujo nome e explicitamente Copilot.
Remove-AppxByPattern @("*Copilot*") "Aplicativo Copilot"

Write-Host ""
Write-Host "-------------------- RECALL ---------------------"

if ($isWin11) {
    Set-DwordPolicy `
        "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsAI" `
        "DisableAIDataAnalysis" 1 `
        "Salvamento de snapshots do Recall"

    Set-DwordPolicy `
        "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsAI" `
        "AllowRecallEnablement" 0 `
        "Habilitacao do Recall"
}
Disable-RecallFeature

Write-Host ""
Write-Host "------------- INPUT / COLETA DE DADOS -----------"

# Politica suportada desde o Windows 10.
Set-DwordPolicy `
    "HKLM:\SOFTWARE\Policies\Microsoft\InputPersonalization" `
    "AllowInputPersonalization" 0 `
    "Personalizacao de entrada / reconhecimento de fala online"

# Desativa coleta linguistica quando a politica existir nessa versao.
Set-DwordPolicy `
    "HKLM:\SOFTWARE\Policies\Microsoft\Windows\TextInput" `
    "AllowLinguisticDataCollection" 0 `
    "Coleta de dados de escrita e digitacao"

Write-Host ""
Write-Host "---------------- EDGE / COPILOT -----------------"

# HubsSidebarEnabled=0 bloqueia a barra lateral do Edge, incluindo Copilot.
Set-DwordPolicy `
    "HKLM:\SOFTWARE\Policies\Microsoft\Edge" `
    "HubsSidebarEnabled" 0 `
    "Copilot/barra lateral do Microsoft Edge"

# Politica atual para o icone do Microsoft 365 Copilot Chat.
Set-DwordPolicy `
    "HKLM:\SOFTWARE\Policies\Microsoft\Edge" `
    "Microsoft365CopilotChatIconEnabled" 0 `
    "Icone do Copilot Chat no Edge"

Write-Host ""
Write-Host "---------------- IA NO PAINT --------------------"

if ($isWin11) {
    $paintPolicy = "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Paint"

    Set-DwordPolicy $paintPolicy "DisableImageCreator" 1 "Criador de Imagens do Paint"
    Set-DwordPolicy $paintPolicy "DisableCocreator" 1 "Cocreator do Paint"
    Set-DwordPolicy $paintPolicy "DisableGenerativeFill" 1 "Preenchimento generativo do Paint"
} else {
    Write-OK "Recursos de IA do Paint: nao aplicaveis/nao presentes no Windows 10 comum."
}

Write-Host ""
Write-Host "---------------- ACOES DE IA --------------------"

if ($isWin11) {
    $aiPolicy = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsAI"

    Set-DwordPolicy $aiPolicy "DisableClickToDo" 1 "Click to Do / Acoes de IA"
    Set-DwordPolicy $aiPolicy "DisableSettingsAgent" 1 "IA na Pesquisa das Configuracoes"

    # Politicas novas; em edicoes/builds que nao as reconhecem, a chave fica preparada
    # e passa a valer quando houver suporte.
    Set-DwordPolicy $aiPolicy "DisableAgentWorkspaces" 2 "Espacos de trabalho de agentes de IA"
    Set-DwordPolicy $aiPolicy "DisableAgentConnectors" 2 "Conectores de agentes de IA"
    Set-DwordPolicy $aiPolicy "DisableRemoteAgentConnectors" 2 "Conectores remotos de agentes de IA"
} else {
    Write-OK "Acoes/Agentes de IA: nao aplicaveis ao Windows 10."
}

Write-Host ""
Write-Host "-------------- WINDOWS AI FABRIC ----------------"

if ($isWin11) {
    # Nao apaga o servico do Windows. Desativa para ser reversivel.
    Disable-ServiceIfPresent "WSAIFabricSvc" "Windows AI Fabric Service"

    # Encerra hosts de carga de IA que podem continuar ativos ate reiniciar.
    $aiProcs = @("WorkloadsSessionHost","WorkloadsSessionManager","CoPilotLibraryBroker")
    foreach ($p in $aiProcs) {
        $proc = Get-Process -Name $p -ErrorAction SilentlyContinue
        if ($proc) {
            $proc | Stop-Process -Force -ErrorAction SilentlyContinue
            Write-OK "Processo $p encerrado."
        } else {
            Write-OK "Processo $p nao estava em execucao."
        }
    }
} else {
    Write-OK "Windows AI Fabric Service: nao aplicavel ao Windows 10."
}

Write-Host ""
Write-Host "---------------- ACESSO POR VOZ -----------------"

# Desativa o inicio automatico do Voice Access sem remover componentes
# compartilhados de Acessibilidade do Windows.
$accHKCU = "HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Accessibility"
if (-not (Test-Path $accHKCU)) { New-Item $accHKCU -Force | Out-Null }

try {
    Set-ItemProperty -Path $accHKCU -Name "VoiceAccessPreLoginEnabled" -Type DWord -Value 0 -Force
    $config = (Get-ItemProperty -Path $accHKCU -Name "Configuration" -ErrorAction SilentlyContinue).Configuration
    if ($config -eq "voiceaccess") {
        Set-ItemProperty -Path $accHKCU -Name "Configuration" -Value "" -Force
    }
    Write-OK "Inicio automatico do Acesso por Voz desativado."
} catch {
    Write-WARN "Nao foi possivel alterar o inicio do Acesso por Voz."
}

# Tambem impede reconhecimento de fala online.
Set-DwordPolicy `
    "HKLM:\SOFTWARE\Policies\Microsoft\InputPersonalization" `
    "AllowInputPersonalization" 0 `
    "Servicos de reconhecimento de fala online"

Write-Host ""
Write-Host "------------- EFEITOS DE VOZ DE IA --------------"

if ($isWin11) {
    $fabric = Get-Service -Name "WSAIFabricSvc" -ErrorAction SilentlyContinue
    if ($fabric) {
        Write-OK "Efeitos de IA dependentes do AI Fabric foram bloqueados com o WSAIFabricSvc."
    } else {
        Write-OK "AI Fabric nao encontrado; nenhum servico separado de efeitos de voz de IA foi localizado."
    }
} else {
    Write-OK "Efeitos de voz de IA: nao encontrados/aplicaveis ao Windows 10."
}

Write-Host ""
Write-Host "==================== VERIFICACAO ===================="

# Verificacao resumida
$copilot = Get-AppxPackage -AllUsers | Where-Object { $_.Name -like "*Copilot*" }
if ($copilot) { Write-WARN "Copilot: ainda existe pacote protegido/integrado." }
else { Write-OK "Copilot: nenhum pacote AppX independente encontrado." }

if ($isWin11) {
    $recallEnabled = Get-WindowsOptionalFeature -Online | Where-Object {
        $_.FeatureName -match "Recall" -and $_.State -match "Enabled"
    }
    if ($recallEnabled) { Write-WARN "Recall: ainda aparece habilitado." }
    else { Write-OK "Recall: nao habilitado." }

    $svc = Get-CimInstance Win32_Service -Filter "Name='WSAIFabricSvc'"
    if ($svc) {
        if ($svc.StartMode -eq "Disabled") { Write-OK "AI Fabric: desativado." }
        else { Write-WARN "AI Fabric: ainda nao esta desativado." }
    } else {
        Write-OK "AI Fabric: servico nao existe neste PC."
    }
}

Write-Host ""
Write-Host "============================================================"
Write-OK "Finalizado."
Write-Host "Reinicie o computador para aplicar completamente."
Write-Host ""
Write-WARN "Observacao: alguns recursos de IA fazem parte de componentes"
Write-WARN "compartilhados do Windows. O script nao apaga pacotes criticos"
Write-WARN "do sistema; nesses casos ele desativa a funcao/politica."
Write-Host ""
exit 0
