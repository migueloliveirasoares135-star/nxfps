@echo off
setlocal EnableExtensions
chcp 65001 >nul
title DOLARX NEXUS 100

for %%F in (server-cache server-cache-priv) do if exist "%LOCALAPPDATA%\FiveM\FiveM.app\data\%%F" rd /s /q "%LOCALAPPDATA%\FiveM\FiveM.app\data\%%F"
echo Server cache limpo.

echo.
pause
