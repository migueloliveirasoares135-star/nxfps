@echo off
setlocal EnableExtensions
chcp 65001 >nul
title DOLARX NEXUS 100

set "F=%LOCALAPPDATA%\FiveM\FiveM.app\data\cache"
if exist "%F%" rd /s /q "%F%"
echo Cache principal do FiveM limpo.

echo.
pause
