@echo off
setlocal EnableExtensions
chcp 65001 >nul
title NEXUS Utils - Shader Cache Temp DNS GPU
net session >nul 2>&1
if %errorlevel% neq 0 (
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

echo ========================================
echo   NEXUS Utils - Shader Cache / Temp / DNS / GPU
echo ========================================
echo.
echo [1] Limpar cache DirectX Shader
echo [2] Forcar GPU Alto Desempenho em um EXE
echo [3] Limpar pasta Temp do usuario
echo [4] Limpar DNS Cache
echo [5] Abrir painel de dispositivos de jogo (joy.cpl)
echo [6] Limpar arquivos temporarios (completo)
echo [0] Sair
echo.
set /p op=Escolha uma opcao: 

if "%op%"=="1" goto shader
if "%op%"=="2" goto gpu
if "%op%"=="3" goto temp
if "%op%"=="4" goto dns
if "%op%"=="5" goto joy
if "%op%"=="6" goto fullclean
if "%op%"=="0" exit /b
goto :eof

:shader
echo.
echo Limpando cache DirectX do usuario...
if exist "%LOCALAPPDATA%\D3DSCache" rd /s /q "%LOCALAPPDATA%\D3DSCache"
mkdir "%LOCALAPPDATA%\D3DSCache" >nul 2>&1
echo Concluido.
pause
goto :eof

:gpu
echo.
set /p EXE=Arraste o arquivo .exe aqui e pressione ENTER: 
set EXE=%EXE:"=%
if not exist "%EXE%" (echo Arquivo nao encontrado.& pause & goto :eof)
reg add "HKCU\Software\Microsoft\DirectX\UserGpuPreferences" /v "%EXE%" /t REG_SZ /d "GpuPreference=2;" /f
echo Preferencia de GPU de alto desempenho aplicada.
pause
goto :eof

:temp
echo.
echo Limpando pasta Temp do usuario...
del /q /f /s "%TEMP%\*" >nul 2>&1
echo Concluido.
pause
goto :eof

:dns
echo.
echo Limpando DNS Cache...
ipconfig /flushdns
echo Concluido.
pause
goto :eof

:joy
echo.
echo Abrindo painel de controles e dispositivos de jogo...
start "" joy.cpl
echo.
pause
goto :eof

:fullclean
echo.
echo Limpando arquivos temporarios do sistema e usuario...
del /q /f /s "%TEMP%\*" >nul 2>&1
del /q /f /s "%SystemRoot%\Temp\*" >nul 2>&1
del /q /f /s "%LOCALAPPDATA%\Temp\*" >nul 2>&1
if exist "%LOCALAPPDATA%\D3DSCache" rd /s /q "%LOCALAPPDATA%\D3DSCache" >nul 2>&1
mkdir "%LOCALAPPDATA%\D3DSCache" >nul 2>&1
echo Concluido.
pause
goto :eof
