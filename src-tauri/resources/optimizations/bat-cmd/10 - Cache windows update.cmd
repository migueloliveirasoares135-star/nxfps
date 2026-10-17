@echo off
color 0C
title LIMPEZA WINDOWS UPDATE

echo ===============================
echo RESETANDO CACHE DO WINDOWS UPDATE...
echo ===============================
echo.

echo Parando servicos...

echo.
echo Limpando SoftwareDistribution...
for /d %%x in ("C:\Windows\SoftwareDistribution\*") do (
    echo Deletando pasta: %%x
    rd /s /q "%%x"
)
for %%x in ("C:\Windows\SoftwareDistribution\*") do (
    echo Deletando arquivo: %%x
    del /f /q "%%x"
)

echo.
echo Limpando Catroot2...
for /d %%x in ("C:\Windows\System32\catroot2\*") do (
    echo Deletando pasta: %%x
    rd /s /q "%%x"
)
for %%x in ("C:\Windows\System32\catroot2\*") do (
    echo Deletando arquivo: %%x
    del /f /q "%%x"
)

echo.
echo Reiniciando servicos...
net start wuauserv
net start bits
net start cryptsvc
net start msiserver

echo.
echo ===============================
echo LIMPEZA FINALIZADA!
echo ===============================
pause