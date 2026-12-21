@echo off
cd %systemroot%\system32
call :IsAdmin

REM ; Disable ToggleKeys
Reg.exe add "HKCU\Control Panel\Accessibility\ToggleKeys" /v "Flags" /t REG_DWORD /d "0" /f
