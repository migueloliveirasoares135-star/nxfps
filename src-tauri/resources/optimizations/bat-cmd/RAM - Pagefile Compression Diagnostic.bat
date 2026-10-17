@echo off
setlocal EnableExtensions
chcp 65001 >nul
title NEXUS RAM - Pagefile Compression Diagnostic
net session >nul 2>&1
if %errorlevel% neq 0 (
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

echo ========================================
echo   NEXUS RAM - Pagefile / Compression / Diagnostic
echo ========================================
echo.
echo [1] Ativar Pagefile gerenciado pelo sistema
echo [2] Ativar Memory Compression
echo [3] Ver status da Memory Compression
echo [4] Gerar relatorio de uso de RAM
echo [5] Abrir Diagnostico de Memoria do Windows
echo [6] Desativar Page Combining (registro)
echo [0] Sair
echo.
set /p op=Escolha uma opcao: 

if "%op%"=="1" goto pagefile
if "%op%"=="2" goto memcomp
if "%op%"=="3" goto status
if "%op%"=="4" goto report
if "%op%"=="5" goto diag
if "%op%"=="6" goto pagecomb
if "%op%"=="0" exit /b
goto :eof

:pagefile
echo.
echo Ativando arquivo de paginacao gerenciado pelo sistema...
wmic computersystem where name="%computername%" set AutomaticManagedPagefile=True
echo Concluido.
pause
goto :eof

:memcomp
echo.
echo Ativando Memory Compression...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Enable-MMAgent -MemoryCompression"
echo Concluido.
pause
goto :eof

:status
echo.
powershell -NoProfile -Command "Get-MMAgent | Format-List MemoryCompression,PageCombining,ApplicationPreLaunch"
echo.
pause
goto :eof

:report
echo.
powershell -NoProfile -Command "$o=Join-Path $env:USERPROFILE 'Desktop\DOLARX_RAM_REPORT.txt'; Get-CimInstance Win32_OperatingSystem | Select TotalVisibleMemorySize,FreePhysicalMemory,TotalVirtualMemorySize,FreeVirtualMemory | Format-List | Out-File $o; Write-Host ('Relatorio: '+$o)"
echo.
pause
goto :eof

:diag
echo.
echo Abrindo Diagnostico de Memoria do Windows...
start "" mdsched.exe
echo.
pause
goto :eof

:pagecomb
echo.
echo Aplicando DisablePageCombining=1 ...
reg add "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Memory Management" /v DisablePageCombining /t REG_DWORD /d 1 /f
echo Concluido. Reinicie o PC para aplicar.
pause
goto :eof
