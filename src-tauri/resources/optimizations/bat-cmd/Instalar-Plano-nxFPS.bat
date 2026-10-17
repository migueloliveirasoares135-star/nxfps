@echo off
setlocal EnableExtensions EnableDelayedExpansion
title nxFPS - Energia e Desempenho
color 0A

fltmc >nul 2>&1
if errorlevel 1 (
  echo Solicitando permissao de administrador...
  powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

:menu
cls
echo ========================================================
echo               nxFPS - ENERGIA PARA JOGOS
echo ========================================================
echo.
echo [1] nxFPS MAXIMO   - desempenho total
echo [2] nxFPS ESTAVEL  - alto desempenho com menos calor
echo [3] Ativar plano Equilibrado do Windows
echo [4] Ver o plano ativo
echo [5] Sair
echo.
choice /c 12345 /n /m "Escolha: "
if errorlevel 5 exit /b
if errorlevel 4 goto status
if errorlevel 3 goto balanced
if errorlevel 2 goto stable
if errorlevel 1 goto maximum

:newplan
for /f %%G in ('powershell.exe -NoProfile -Command "[guid]::NewGuid().ToString()"') do set "NXGUID=%%G"
powercfg.exe /duplicatescheme 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c !NXGUID! >nul
if errorlevel 1 goto error
exit /b

:common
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
exit /b

:maximum
echo.
echo Criando o nxFPS MAXIMO...
call :newplan
powercfg.exe /changename !NXGUID! "nxFPS MAXIMO" "Desempenho total para jogos" >nul
call :common

rem CPU sempre pronta, turbo agressivo e preferencia total por desempenho
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR PROCTHROTTLEMIN 100 >nul
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR PROCTHROTTLEMAX 100 >nul
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR PERFBOOSTMODE 2 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR PERFEPP 0 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR CPMINCORES 100 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR SYSCOOLPOL 1 >nul 2>&1

powercfg.exe /setactive !NXGUID! >nul
if errorlevel 1 goto error
echo.
echo nxFPS MAXIMO instalado e ativado.
echo CPU, turbo, nucleos, PCIe, USB, Wi-Fi e refrigeracao ajustados.
echo Pode aumentar o consumo, a temperatura e o barulho das ventoinhas.
echo Nao altera voltagem e nao faz overclock.
pause
goto menu

:stable
echo.
echo Criando o nxFPS ESTAVEL...
call :newplan
powercfg.exe /changename !NXGUID! "nxFPS ESTAVEL" "Alto desempenho equilibrado para jogos" >nul
call :common

rem Resposta rapida sem manter a CPU no clock maximo o tempo todo
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR PROCTHROTTLEMIN 25 >nul
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR PROCTHROTTLEMAX 100 >nul
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR PERFBOOSTMODE 2 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR PERFEPP 15 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR CPMINCORES 50 >nul 2>&1
powercfg.exe /setacvalueindex !NXGUID! SUB_PROCESSOR SYSCOOLPOL 1 >nul 2>&1

powercfg.exe /setactive !NXGUID! >nul
if errorlevel 1 goto error
echo.
echo nxFPS ESTAVEL instalado e ativado.
echo Este perfil e recomendado para jogar por varias horas.
pause
goto menu

:balanced
powercfg.exe /setactive 381b4222-f694-41f0-9685-ff5bb260df2e >nul
if errorlevel 1 goto error
echo.
echo Plano Equilibrado ativado novamente.
pause
goto menu

:status
echo.
powercfg.exe /getactivescheme
echo.
pause
goto menu

:error
echo.
echo Nao foi possivel aplicar a alteracao.
echo Verifique a permissao de administrador e tente novamente.
pause
goto menu
