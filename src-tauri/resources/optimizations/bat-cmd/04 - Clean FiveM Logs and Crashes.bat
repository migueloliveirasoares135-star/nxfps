@echo off
setlocal EnableExtensions
chcp 65001 >nul
title DOLARX NEXUS 100

for %%F in (logs crashes) do if exist "%LOCALAPPDATA%\FiveM\FiveM.app\%%F" rd /s /q "%LOCALAPPDATA%\FiveM\FiveM.app\%%F"
echo Logs/crashes limpos.

echo.
pause
