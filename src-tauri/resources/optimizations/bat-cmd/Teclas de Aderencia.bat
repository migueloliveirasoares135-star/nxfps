@echo off
cd %systemroot%\system32
call :IsAdmin

REM ; Disable StickyKeys
Reg.exe add "HKCU\Control Panel\Accessibility\StickyKeys" /v "Flags" /t REG_DWORD /d "0" /f

REM ; Disable ToggleKeys
Reg.exe add "HKCU\Control Panel\Accessibility\ToggleKeys" /v "Flags" /t REG_DWORD /d "0" /f
