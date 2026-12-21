@echo off
cd %systemroot%\system32
call :IsAdmin

REM ; Decrease Mouse Hover Response Time
Reg.exe add "HKCU\Control Panel\Mouse" /v "MouseHoverTime" /t REG_DWORD /d "16" /f