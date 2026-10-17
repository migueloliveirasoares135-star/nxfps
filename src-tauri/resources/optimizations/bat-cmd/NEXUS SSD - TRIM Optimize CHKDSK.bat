@echo off
setlocal EnableExtensions
chcp 65001 >nul
title NEXUS SSD - TRIM Optimize CHKDSK
net session >nul 2>&1
if %errorlevel% neq 0 (
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

echo ========================================
echo   NEXUS SSD - TRIM / Optimize / CHKDSK
echo ========================================
echo.
echo [1] Ativar TRIM
echo [2] Otimizar unidade do sistema (defrag /O)
echo [3] Forcar ReTRIM na unidade do sistema
echo [4] CHKDSK Online Scan
echo [5] Abrir Configuracoes de Armazenamento
echo [0] Sair
echo.
set /p op=Escolha uma opcao: 

if "%op%"=="1" goto trim
if "%op%"=="2" goto optimize
if "%op%"=="3" goto retrim
if "%op%"=="4" goto chkdsk
if "%op%"=="5" goto storage
if "%op%"=="0" exit /b
goto :eof

:trim
echo.
echo Ativando TRIM...
fsutil behavior set DisableDeleteNotify 0
fsutil behavior query DisableDeleteNotify
echo.
pause
goto :eof

:optimize
echo.
echo Otimizando unidade do sistema...
defrag %SystemDrive% /O /U /V
echo.
pause
goto :eof

:retrim
echo.
echo Forcando ReTRIM...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$d=$env:SystemDrive.TrimEnd(':'); Optimize-Volume -DriveLetter $d -ReTrim -Verbose"
echo.
pause
goto :eof

:chkdsk
echo.
echo Rodando CHKDSK /scan...
chkdsk %SystemDrive% /scan
echo.
pause
goto :eof

:storage
echo.
echo Abrindo Configuracoes de Armazenamento...
start "" ms-settings:storagesense
echo.
pause
goto :eof
