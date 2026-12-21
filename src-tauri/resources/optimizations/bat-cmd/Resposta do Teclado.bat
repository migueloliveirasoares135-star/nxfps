@echo off
cd %systemroot%\system32
call :IsAdmin

REM ; Decrease Keyboard Response Time
Reg.exe add "HKCU\Control Panel\Accessibility\Keyboard Response" /v "Flags" /t REG_DWORD /d "0" /f