@echo off
setlocal EnableExtensions
chcp 65001 >nul
title DOLARX NEXUS 100

set /p EXE=Arraste GTA5.exe aqui e pressione ENTER: 
set EXE=%EXE:"=%
if not exist "%EXE%" (echo Arquivo nao encontrado.& exit /b 1)
reg add "HKCU\Software\Microsoft\Windows NT\CurrentVersion\AppCompatFlags\Layers" /v "%EXE%" /t REG_SZ /d "~ DISABLEDXMAXIMIZEDWINDOWEDMODE" /f

echo.
pause
