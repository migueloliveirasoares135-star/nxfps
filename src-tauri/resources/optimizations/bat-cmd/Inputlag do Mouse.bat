@echo off
cd %systemroot%\system32
call :IsAdmin

REM ; Decrease Mouse InputLag
Reg.exe add "HKCU\Control Panel\Accessibility\MouseKeys" /v "Flags" /t REG_DWORD /d "0" /f
