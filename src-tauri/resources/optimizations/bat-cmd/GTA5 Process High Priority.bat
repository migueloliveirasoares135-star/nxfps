@echo off
setlocal EnableExtensions
chcp 65001 >nul
title DOLARX NEXUS 100

powershell -NoProfile -Command "$p=Get-Process GTA5 -ErrorAction SilentlyContinue; if($p){$p.PriorityClass='High'; Write-Host 'GTA5 em HIGH'} else {Write-Host 'GTA5 nao esta aberto.'}"

echo.
pause
