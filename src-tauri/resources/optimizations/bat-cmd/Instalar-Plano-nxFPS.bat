@echo off
setlocal EnableExtensions EnableDelayedExpansion
rem Aplicado pelo painel nxFPS como parte da otimizacao completa.
rem Cria e ativa somente o primeiro plano, "nxFPS MAXIMO" (o personalizado do dono).
rem O painel ja abre a rodada elevada: nao abre outra janela e nao espera tecla.

set "NXGUID="
for /f "usebackq delims=" %%G in (`powershell.exe -NoProfile -NonInteractive -Command "$s = @((powercfg.exe /list) -match 'nxFPS MAXIMO')[0]; if ($s -match '([0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12})') { $matches[1] }"`) do if not defined NXGUID set "NXGUID=%%G"

if defined NXGUID goto aplicar

for /f %%G in ('powershell.exe -NoProfile -NonInteractive -Command "[guid]::NewGuid().ToString()"') do set "NXGUID=%%G"
if not defined NXGUID exit /b 1

powercfg.exe /duplicatescheme 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c !NXGUID! >nul 2>&1
if errorlevel 1 exit /b 1

powercfg.exe /changename !NXGUID! "nxFPS MAXIMO" "Desempenho total para jogos" >nul 2>&1

:aplicar
rem Sem suspensao, hibernacao, tela ou disco desligando durante jogos
powercfg.exe /setacvalueindex !NXGUID! SUB_DISK DISKIDLE 0 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_SLEEP STANDBYIDLE 0 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_SLEEP HIBERNATEIDLE 0 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_VIDEO VIDEOIDLE 0 >nul 2>&1

rem Desativa economias que podem aumentar latencia
powercfg.exe /setacvalueindex !NXGUID! SUB_PCIEXPRESS ASPM 0 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_USB USBSELECTIVE 0 >nul 2>&1

rem Adaptador Wi-Fi em desempenho maximo
powercfg.exe /setacvalueindex !NXGUID! 19cbb8fa-5279-450e-9fac-8a3d5fedd0c1 12bbebe6-58d6-4636-95bb-3217ef867c1a 0 >nul 2>&1

rem CPU sempre pronta, turbo agressivo e preferencia total por desempenho
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR PROCTHROTTLEMIN 100 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR PROCTHROTTLEMAX 100 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR PERFBOOSTMODE 2 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR PERFEPP 0 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR CPMINCORES 100 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR SYSCOOLPOL 1 >nul 2>&1

powercfg.exe /setactive !NXGUID! >nul 2>&1
if errorlevel 1 exit /b 1

exit /b 0
