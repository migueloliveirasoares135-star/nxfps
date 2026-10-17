@echo off
setlocal EnableExtensions
chcp 65001 >nul
title DOLARX NEXUS 100

powershell -NoProfile -Command "$p=Get-Process Launcher,RGL* -ErrorAction SilentlyContinue; if($p){$p | ForEach-Object {$_.PriorityClass='AboveNormal'; Write-Host ('ABOVE NORMAL: '+$_.ProcessName)}} else {Write-Host 'Launcher nao encontrado.'}"

echo.
pause
