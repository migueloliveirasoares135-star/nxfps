@echo off
setlocal EnableExtensions EnableDelayedExpansion
title nxFPS - Desativar Servicos Selecionados
color 0F

:: Exigir administrador
net session >nul 2>&1
if not "%errorlevel%"=="0" (
    echo.
    echo [ERRO] Execute este arquivo como Administrador.
    echo.
    pause
    exit /b 1
)

echo ================================================
echo        nxFPS - Desativar Servicos
echo ================================================
echo.

:: Detectar Windows 10/11 pelo build
for /f "tokens=3" %%A in ('reg query "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion" /v CurrentBuildNumber 2^>nul ^| find "CurrentBuildNumber"') do set "BUILD=%%A"

if not defined BUILD set "BUILD=0"

if %BUILD% GEQ 22000 (
    echo [Sistema] Windows 11 detectado. Build %BUILD%
    echo [Info] O servico do Windows Search continua sendo WSearch.
    echo [Info] O processo SearchHost.exe tambem sera encerrado se estiver aberto.
    echo.
) else (
    echo [Sistema] Windows 10 detectado. Build %BUILD%
    echo.
)

call :DisableService "WSearch" "Windows Search"

:: No Windows 11, encerra tambem a interface de pesquisa.
:: SearchHost.exe nao e um servico e pode voltar a abrir pelo Windows.
if %BUILD% GEQ 22000 (
    taskkill /f /im SearchHost.exe >nul 2>&1
    taskkill /f /im SearchApp.exe >nul 2>&1
)

call :DisableService "TapiSrv" "Telefonia"
call :DisableService "Spooler" "Spooler de Impressao"
call :DisableService "XboxNetApiSvc" "Servico de Rede do Xbox Live"
call :DisableService "WbioSrvc" "Servico de Biometria do Windows"
call :DisableService "XblGameSave" "Salvar Jogos no Xbox Live"
call :DisableService "XblAuthManager" "Gerenciador de Autenticacao do Xbox Live"
call :DisableService "WerSvc" "Servico de Relatorio de Erros do Windows"

:: Microsoft Edge Update
call :DisableService "edgeupdate" "Microsoft Edge Update"
call :DisableService "edgeupdatem" "Microsoft Edge Update - Machine"

echo.
echo ================================================
echo Concluido.
echo ================================================
echo.
echo ATENCAO:
echo - Desativar o Spooler impede impressao.
echo - Desativar WbioSrvc pode impedir Windows Hello/biometria.
echo - Desativar servicos do Xbox pode afetar jogos/Game Pass.
echo - Desativar Edge Update pode impedir atualizacoes de seguranca do Edge.
echo.
pause
exit /b 0

:DisableService
set "SVC=%~1"
set "DESC=%~2"

sc query "%SVC%" >nul 2>&1
if errorlevel 1 (
    echo [NAO ENCONTRADO] %DESC% ^(%SVC%^)
    goto :eof
)

echo [DESATIVANDO] %DESC% ^(%SVC%^)
sc stop "%SVC%" >nul 2>&1
sc config "%SVC%" start= disabled >nul 2>&1

sc qc "%SVC%" | find /I "DISABLED" >nul 2>&1
if not errorlevel 1 (
    echo [OK] %DESC%
) else (
    echo [AVISO] Nao foi possivel confirmar a desativacao de %DESC%.
)
goto :eof
