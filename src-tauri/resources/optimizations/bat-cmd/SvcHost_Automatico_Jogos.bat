@echo off
setlocal EnableExtensions EnableDelayedExpansion
rem Aplicado pelo painel nxFPS na otimizacao completa.
rem O painel ja abre a rodada elevada: sem checagem de administrador e sem pausa.
title nxFPS - SvcHost Automatico para Jogos

set "RAMMB="

:: Metodo principal
for /f "usebackq delims=" %%A in (`powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "$m=(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory; if($m){[math]::Round($m/1MB)}" 2^>nul`) do (
    if not defined RAMMB set "RAMMB=%%A"
)

:: Fallback
if not defined RAMMB (
    for /f "usebackq delims=" %%A in (`powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "$m=(Get-CimInstance Win32_PhysicalMemory ^| Measure-Object -Property Capacity -Sum).Sum; if($m){[math]::Round($m/1MB)}" 2^>nul`) do (
        if not defined RAMMB set "RAMMB=%%A"
    )
)

if not defined RAMMB goto :erro
for /f "delims=0123456789" %%A in ("%RAMMB%") do goto :erro
if "%RAMMB%"=="0" goto :erro

set /a RAMGB=(RAMMB+512)/1024
if %RAMGB% LSS 1 goto :erro

:: Perfil automatico: agrupa servicos conforme a RAM instalada.
if %RAMGB% LEQ 4 (
    set "SVCVALUE=4194304"
) else if %RAMGB% LEQ 8 (
    set "SVCVALUE=8388608"
) else if %RAMGB% LEQ 12 (
    set "SVCVALUE=12582912"
) else if %RAMGB% LEQ 16 (
    set "SVCVALUE=16777216"
) else if %RAMGB% LEQ 24 (
    set "SVCVALUE=25165824"
) else (
    set "SVCVALUE=33554432"
)

reg add "HKLM\SYSTEM\CurrentControlSet\Control" /v SvcHostSplitThresholdInKB /t REG_DWORD /d %SVCVALUE% /f >nul 2>&1
if errorlevel 1 (
    echo [ERRO] Nao foi possivel alterar o Registro.
    exit /b 1
)

echo [OK] RAM detectada: %RAMGB% GB. SvcHostSplitThresholdInKB: %SVCVALUE%
exit /b 0

:erro
echo [ERRO] Nao foi possivel detectar corretamente a memoria RAM.
exit /b 1
