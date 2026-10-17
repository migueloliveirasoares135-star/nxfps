@echo off
color 0A
title LIMPEZA DO SISTEMA

echo ===============================
echo INICIANDO LIMPEZA...
echo ===============================
echo.

:: TEMP USER
echo Limpando %%temp%%...
for /d %%x in ("%temp%\*") do (
    echo Deletando pasta: %%x
    rd /s /q "%%x"
)
for %%x in ("%temp%\*") do (
    echo Deletando arquivo: %%x
    del /f /q "%%x"
)

:: TEMP WINDOWS
echo.
echo Limpando C:\Windows\Temp...
for /d %%x in ("C:\Windows\Temp\*") do (
    echo Deletando pasta: %%x
    rd /s /q "%%x"
)
for %%x in ("C:\Windows\Temp\*") do (
    echo Deletando arquivo: %%x
    del /f /q "%%x"
)

:: PREFETCH
echo.
echo Limpando Prefetch...
for %%x in ("C:\Windows\Prefetch\*") do (
    echo Deletando: %%x
    del /f /q "%%x"
)

echo.
echo ===============================
echo LIMPEZA FINALIZADA!
echo ===============================
pause