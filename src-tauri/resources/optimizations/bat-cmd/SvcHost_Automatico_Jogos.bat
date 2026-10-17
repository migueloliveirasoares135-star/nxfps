@echo off
setlocal EnableExtensions EnableDelayedExpansion
title nxFPS - SvcHost Automatico para Jogos
color 0F

:: Exigir administrador
net session >nul 2>&1
if not "%errorlevel%"=="0" (
    echo.
    echo [ERRO] Execute este arquivo como Administrador.
    echo.
    pause
    exit /b 1
)

cls
echo ================================================
echo       nxFPS - SvcHost Automatico para Jogos
echo ================================================
echo.
echo Detectando a memoria RAM instalada...

set "RAMMB="

:: Metodo principal
for /f "usebackq delims=" %%A in (`powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$m=(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory; if($m){[math]::Round($m/1MB)}" 2^>nul`) do (
    if not defined RAMMB set "RAMMB=%%A"
)

:: Fallback
if not defined RAMMB (
    for /f "usebackq delims=" %%A in (`powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$m=(Get-CimInstance Win32_PhysicalMemory ^| Measure-Object -Property Capacity -Sum).Sum; if($m){[math]::Round($m/1MB)}" 2^>nul`) do (
        if not defined RAMMB set "RAMMB=%%A"
    )
)

if not defined RAMMB goto :erro
for /f "delims=0123456789" %%A in ("%RAMMB%") do goto :erro
if "%RAMMB%"=="0" goto :erro

set /a RAMGB=(RAMMB+512)/1024
if %RAMGB% LSS 1 goto :erro

:: ------------------------------------------------
:: PERFIL AUTOMATICO
::
:: IMPORTANTE:
:: SvcHostSplitThresholdInKB nao e um "boost de FPS".
:: Ele controla quando o Windows separa servicos em processos
:: svchost diferentes. O preset abaixo prioriza equilibrio:
::
:: Ate 4 GB  -> agrupa mais servicos para reduzir overhead de RAM
:: 5-8 GB    -> limiar igual a 8 GB
:: 9-12 GB   -> limiar igual a 12 GB
:: 13-16 GB  -> limiar igual a 16 GB
:: 17-24 GB  -> limiar igual a 24 GB
:: 25+ GB    -> limiar igual a 32 GB
::
:: Valores em KB.
:: ------------------------------------------------

if %RAMGB% LEQ 4 (
    set "PROFILE=Baixa RAM - reduzir overhead"
    set "SVCVALUE=4194304"
) else if %RAMGB% LEQ 8 (
    set "PROFILE=8 GB - equilibrado"
    set "SVCVALUE=8388608"
) else if %RAMGB% LEQ 12 (
    set "PROFILE=12 GB - equilibrado"
    set "SVCVALUE=12582912"
) else if %RAMGB% LEQ 16 (
    set "PROFILE=16 GB - equilibrado"
    set "SVCVALUE=16777216"
) else if %RAMGB% LEQ 24 (
    set "PROFILE=24 GB - equilibrado"
    set "SVCVALUE=25165824"
) else (
    set "PROFILE=32 GB ou mais - equilibrado"
    set "SVCVALUE=33554432"
)

echo.
echo RAM detectada: %RAMGB% GB
echo RAM reportada: %RAMMB% MB
echo Perfil escolhido: %PROFILE%
echo SvcHostSplitThresholdInKB: %SVCVALUE%
echo.

reg add "HKLM\SYSTEM\CurrentControlSet\Control" /v SvcHostSplitThresholdInKB /t REG_DWORD /d %SVCVALUE% /f >nul 2>&1

if errorlevel 1 (
    echo [ERRO] Nao foi possivel alterar o Registro.
    echo.
    pause
    exit /b 1
)

for /f "tokens=3" %%A in ('reg query "HKLM\SYSTEM\CurrentControlSet\Control" /v SvcHostSplitThresholdInKB 2^>nul ^| find /I "SvcHostSplitThresholdInKB"') do set "REGVALUE=%%A"

echo [OK] Configuracao aplicada.
echo Valor salvo no Registro: %REGVALUE%
echo.
echo Observacao: esta configuracao nao garante aumento de FPS.
echo Ela apenas ajusta a forma como o Windows agrupa/separa servicos.
echo Reinicie o computador para aplicar completamente.
echo.
pause
exit /b 0

:erro
echo.
echo [ERRO] Nao foi possivel detectar corretamente a memoria RAM.
echo Nenhuma alteracao foi aplicada.
echo.
pause
exit /b 1
