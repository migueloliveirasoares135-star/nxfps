@echo off
setlocal EnableDelayedExpansion
title Ativar Servicos do Windows + Sysmon
color 0A

echo ==========================================
echo      ATIVANDO SERVICOS DO SISTEMA
echo ==========================================
echo.

net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Execute este arquivo como ADMINISTRADOR.
    echo.
    pause
    exit /b
)

echo [1/9] PcaSvc...
sc config PcaSvc start= demand >nul 2>&1
sc start PcaSvc >nul 2>&1

echo [2/9] DPS...
sc config DPS start= auto >nul 2>&1
sc start DPS >nul 2>&1

echo [3/9] DiagTrack...
sc config DiagTrack start= auto >nul 2>&1
sc start DiagTrack >nul 2>&1

echo [4/9] SysMain...
sc config SysMain start= auto >nul 2>&1
sc start SysMain >nul 2>&1

echo [5/9] SystemEventsBroker...
sc config SystemEventsBroker start= demand >nul 2>&1
sc start SystemEventsBroker >nul 2>&1

echo [6/9] TPM Base Services...
sc config TBS start= demand >nul 2>&1
sc start TBS >nul 2>&1

echo [7/9] Windows Security Health Service...
sc config SecurityHealthService start= demand >nul 2>&1
sc start SecurityHealthService >nul 2>&1

echo [8/9] Security Center...
sc config wscsvc start= delayed-auto >nul 2>&1
sc start wscsvc >nul 2>&1

echo [EXTRA] Plug and Play...
sc config PlugPlay start= demand >nul 2>&1
sc start PlugPlay >nul 2>&1

echo [EXTRA] Windows Event Log...
sc config EventLog start= auto >nul 2>&1
sc start EventLog >nul 2>&1

echo [EXTRA] Windows Defender Firewall...
sc config MpsSvc start= auto >nul 2>&1
sc start MpsSvc >nul 2>&1

echo [9/9] Sysmon...
sc query Sysmon64 >nul 2>&1
if %errorlevel%==0 (
    sc config Sysmon64 start= auto >nul 2>&1
    sc start Sysmon64 >nul 2>&1
    echo Sysmon64 encontrado e ativado.
) else (
    sc query Sysmon >nul 2>&1
    if %errorlevel%==0 (
        sc config Sysmon start= auto >nul 2>&1
        sc start Sysmon >nul 2>&1
        echo Sysmon encontrado e ativado.
    ) else (
        echo Sysmon nao esta instalado. Baixando e instalando...
        
        set "TEMP_DIR=%TEMP%\SysmonInstall"
        
        if exist "!TEMP_DIR!" rd /s /q "!TEMP_DIR!"
        mkdir "!TEMP_DIR!"
        
        echo Baixando Sysmon...
        powershell -NoProfile -Command "Invoke-WebRequest -Uri 'https://download.sysinternals.com/files/Sysmon.zip' -OutFile '!TEMP_DIR!\Sysmon.zip' -UseBasicParsing"
        
        if not exist "!TEMP_DIR!\Sysmon.zip" (
            echo ERRO: Falha ao baixar o Sysmon.
            goto :fim_sysmon
        )
        
        echo Extraindo...
        powershell -NoProfile -Command "Expand-Archive -Path '!TEMP_DIR!\Sysmon.zip' -DestinationPath '!TEMP_DIR!' -Force"
        
        if exist "!TEMP_DIR!\Sysmon64.exe" (
            echo Instalando Sysmon64...
            "!TEMP_DIR!\Sysmon64.exe" -accepteula -i
            if !errorlevel! equ 0 (
                echo Sysmon instalado com sucesso!
                sc config Sysmon64 start= auto >nul 2>&1
                sc start Sysmon64 >nul 2>&1
            ) else (
                echo ERRO: Falha na instalacao do Sysmon.
            )
        ) else (
            echo ERRO: Sysmon64.exe nao encontrado apos extracao.
        )
        
        :fim_sysmon
        if exist "!TEMP_DIR!" rd /s /q "!TEMP_DIR!"
    )
)

echo.
echo ==========================================
echo Verificacao:
echo ==========================================
for %%S in (PcaSvc PlugPlay DPS DiagTrack SysMain SystemEventsBroker EventLog MpsSvc TBS SecurityHealthService wscsvc Sysmon Sysmon64) do (
    sc query %%S 2>nul | findstr /I "RUNNING" >nul
    if not errorlevel 1 echo [ATIVO] %%S
)

echo.
echo Concluido. Reinicie o PC se algum servico
echo acabou de ter o tipo de inicializacao alterado.
echo ==========================================
pause