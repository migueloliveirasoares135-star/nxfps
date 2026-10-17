ECHO OFF
ECHO 
:S
:IN

mode 34,18
@ECHO OFF
echo   ฬอออออออออออออออออออออออออออออ
echo.                                 
echo     SELECIONE O TIPO DE LIMPEZA 
echo.                  
echo.                
echo       ฬอออออออออออออออออออออออฬ
echo.
ECHO    1 -         RAPIDA
echo       ฬออออออออออออออออออออออออฬ
echo. 
ECHo    2 -          MEDIA       
echo       ฬอออออออออออออออออออออออฬ
echo.
ECHO    3 -         COMPLETA 
echo        อออออออออออออออออออออออ
echo.
set /p opcao=    Digite um Numero:        
if %opcao% equ 1 goto 1
if %opcao% equ 2 goto 2
if %opcao% equ 3 goto 3
GOTO IN
color 4a
:1
@ECHO OFF
cls
mode 50,20
@ECHO OFF
echo mystring=(80000000000000) >>%temp%\1.vbs & start %temp%\1.vbs
echo msgbox "PROCESSO INICIADO!!",vbinformation,"INICIANDO" >%temp%\mensagem1.vbs & start %temp%\mensagem1.vbs

title A LIMPEZA COMECOU!

ECHO 

TITLE PROCESSO EM 20
echo -------------



del /s /f /q C:\Windows\inf\*.*LOG
del /s /f /q C:\Windows\Logs\CBS\*.*LOG
del /s /f /q C:\Windows\*.*LOG
del /s /f /q %appdata%\Local\Microsoft\Windows\Explorer\*.*db	
del /s /f /q %appdata%\Local\*.*Dat
del /s /f /q C:\Windows\ServiceProfiles\LocalService\AppData\Local\*.*dat
del /s /f /q "%appdata%\Local\Microsoft\Internet Explorer\Recovery\High\Last Active\*.*dat"
del /s /f /q "%appdata%\Local\Microsoft\Windows\History\History.IE5\MSHist012018090120180902\*.*dat"	
del /s /f /q "%appdata%\Local\Microsoft\Windows\Temporary Internet Files\AntiPhishing\*.*"
del /s /f /q "%appdata%\Local\Microsoft\Windows\Temporary Internet Files\Content.IE5\3EU7LA5I\*.*"
del /s /f /q "%appdata%\Local\Microsoft\Windows\Temporary Internet Files\Content.IE5\6VK4QU9R\*.*"
del /s /f /q "%appdata%\Local\Microsoft\Windows\Temporary Internet Files\Content.IE5\S1RDRE99\*.*"
del /s /f /q "%appdata%\Local\Google\Chrome\User Data\Default\Media Cache\*.*"
del /s /f /q "%appdata%\Local\Google\Chrome\User Data\ShaderCache\GPUCache\*.*"
del /s /f /q "%appdata%\Local\Google\Chrome\User Data\Default\*.*"
del /s /f /q "%appdata%\Local\Google\Chrome\User Data\*.*tmp"
DEL /s   C:\windows\system32\dllcache   /q
DEL /s   C:\MSOCache\*.*   /q
rd /s /q C:\$recycle.bin
TITLE PROCESSO EM 30
del C:\Windows\System32\CLINT.*.*  /q
del C:\Windows\System32\LOAD.*.*   /q
del C:\Windows\System32\GIF.*.* /q

del /s /f /q C:\$RECYCLE.BIN
DEL /S /Q /F "%userprofile%\Recent\*.*" 
FOR /D %%d IN ("%Userprofile%\Recent\*.*") DO RD /S /Q "%%d"
DEL /S /Q /F "%userprofile%\Recent\*.*" 
FOR /D %%d IN ("%Userprofile%\Recent\*.*") DO RD /S /Q "%%d"
TITLE PROCESSO EM 40
cls
echo -------------
TITLE PROCESSO EM 50
ECHO 
ipconfig/release
ipconfig/renew
ipconfig/flushdns
netsh winsock reset
nbtstat -R
netsh winsock reset
TITLE PROCESSO EM 60
netsh int tcp set global congestionprovider=ctcp 
netsh int tcp set global dca=enabled
netsh int tcp set global ecncapability=enabled

cls
echo -------------
TITLE PROCESSO EM 70
ECHO 
 RunDll32.exe Inetcpl.cpl, ClearMyTracksByProcess 16



%windir%\system32\rundll32.exe advapi32.dll,ProcessIdleTasks
TITLE PROCESSO EM 80
ECHO 

echo msgbox "PROCESSO FINALIZADO",vbinformation,"PARABENS">%temp%\mensagem2.vbs & start %temp%\mensagem2.vbs

cls
echo -------------
SFC/SCANNOW
CLS
mode 36,17
echo 000000000000000_00000000000000
echo 00000000000000___ 0000000000000
echo 0000000000000_____0000000000000
echo 0000000000000_______00000000000
echo 00000000000_________00000000000
echo ___________ ---------- ___________
echo          *Dr. Tutoris*
echo 000000 _____--------_____ 000000
echo 0000000_________________0000000
echo 000000_________0_________000000
echo 00000_______0000000_______00000
echo 0000_____0000000000000_____0000
echo 000___0000000000000000000___000
echo 00_0000000000000000000000000_00
DEL /F /S /Q C:\WINDOWS\Temp\*.*
RunDll32.exe Inetcpl.cpl, ClearMyTracksByProcess 4351
DEL "%WINDIR%\Temp\*.*" /F /S /Q
RD /S /Q "%HOMEPATH%\Config~1\Temp"
MD "%HOMEPATH%\Config~1\Temp"
RD /S /Q C:\WINDOWS\Temp\
MD C:\WINDOWS\Temp
DEL /F /S /Q "%HOMEPATH%\Config~1\Temp\*.*"
DEL /F /S /Q %temp%
del %temp% /q
del c:\windows\spool\printers   /q
DEL /s C:\windows\temp\*.* /q 

EXIT


:2

@ECHO OFF
cls
mode 50,20
@ECHO OFF
echo mystring=(80000000000000) >>%temp%\1.vbs & start %temp%\1.vbs

echo msgbox "PROCESSO INICIADO!!",vbinformation,"INICIANDO" >%temp%\mensagem1.vbs & start %temp%\mensagem1.vbs
title A LIMPEZA COMECOU!

ECHO 
color 1f

TITLE PROCESSO EM 20
echo -------------
cls


del /s /f /q C:\Windows\inf\*.*LOG
del /s /f /q C:\Windows\Logs\CBS\*.*LOG
del /s /f /q C:\Windows\*.*LOG
del /s /f /q %appdata%\Local\Microsoft\Windows\Explorer\*.*db	
del /s /f /q %appdata%\Local\*.*Dat
del /s /f /q C:\Windows\ServiceProfiles\LocalService\AppData\Local\*.*dat
del /s /f /q "%appdata%\Local\Microsoft\Internet Explorer\Recovery\High\Last Active\*.*dat"
del /s /f /q "%appdata%\Local\Microsoft\Windows\History\History.IE5\MSHist012018090120180902\*.*dat"	
del /s /f /q "%appdata%\Local\Microsoft\Windows\Temporary Internet Files\AntiPhishing\*.*"
del /s /f /q "%appdata%\Local\Microsoft\Windows\Temporary Internet Files\Content.IE5\3EU7LA5I\*.*"
del /s /f /q "%appdata%\Local\Microsoft\Windows\Temporary Internet Files\Content.IE5\6VK4QU9R\*.*"
del /s /f /q "%appdata%\Local\Microsoft\Windows\Temporary Internet Files\Content.IE5\S1RDRE99\*.*"
del /s /f /q "%appdata%\Local\Google\Chrome\User Data\Default\Media Cache\*.*"
del /s /f /q "%appdata%\Local\Google\Chrome\User Data\ShaderCache\GPUCache\*.*"
del /s /f /q "%appdata%\Local\Google\Chrome\User Data\Default\*.*"
del /s /f /q "%appdata%\Local\Google\Chrome\User Data\*.*tmp"
DEL /s   C:\windows\system32\dllcache   /q
DEL /s   C:\MSOCache\*.*   /q
rd /s /q C:\$recycle.bin
TITLE PROCESSO EM 30
del C:\Windows\System32\CLINT.*.*  /q
del C:\Windows\System32\LOAD.*.*   /q
del C:\Windows\System32\GIF.*.* /q

del /s /f /q C:\$RECYCLE.BIN
DEL /S /Q /F "%userprofile%\Recent\*.*" 
FOR /D %%d IN ("%Userprofile%\Recent\*.*") DO RD /S /Q "%%d"
DEL /S /Q /F "%userprofile%\Recent\*.*" 
FOR /D %%d IN ("%Userprofile%\Recent\*.*") DO RD /S /Q "%%d"
TITLE PROCESSO EM 40
cls
echo -------------
TITLE PROCESSO EM 50
ECHO 
ipconfig/release
ipconfig/renew
ipconfig/flushdns
netsh winsock reset
nbtstat -R
netsh winsock reset
TITLE PROCESSO EM 60
netsh int tcp set global congestionprovider=ctcp 
netsh int tcp set global dca=enabled
netsh int tcp set global ecncapability=enabled

cls
echo -------------
TITLE PROCESSO EM 70
ECHO 
 RunDll32.exe Inetcpl.cpl, ClearMyTracksByProcess 16


%windir%\system32\rundll32.exe advapi32.dll,ProcessIdleTasks
TITLE PROCESSO EM 80
ECHO 
cls
echo -------------
SFC/SCANNOW
TITLE PROCESSO EM 85

%windir%\system32\rundll32.exe advapi32.dll,ProcessIdleTasks
ECHO 
Defrag C:
ECHO 
TITLE PROCESSO EM 90
CHKDSK 


ECHO 

SFC/SCANNOW
TITLE PROCESSO EM 100
echo msgbox "PROCESSO FINALIZADO",vbinformation,"PARABENS">%temp%\mensagem2.vbs & start %temp%\mensagem2.vbs

ECHO 
CLS
mode 36,17
echo 000000000000000_00000000000000
echo 00000000000000___ 0000000000000
echo 0000000000000_____0000000000000
echo 0000000000000_______00000000000
echo 00000000000_________00000000000
echo ___________ ---------- ___________
echo          *Dr. Tutoris*
echo 000000 _____--------_____ 000000
echo 0000000_________________0000000
echo 000000_________0_________000000
echo 00000_______0000000_______00000
echo 0000_____0000000000000_____0000
echo 000___0000000000000000000___000
echo 00_0000000000000000000000000_00
DEL /F /S /Q C:\WINDOWS\Temp\*.*
RunDll32.exe Inetcpl.cpl, ClearMyTracksByProcess 4351
DEL "%WINDIR%\Temp\*.*" /F /S /Q
RD /S /Q "%HOMEPATH%\Config~1\Temp"
MD "%HOMEPATH%\Config~1\Temp"
RD /S /Q C:\WINDOWS\Temp\
MD C:\WINDOWS\Temp
DEL /F /S /Q "%HOMEPATH%\Config~1\Temp\*.*"
DEL /F /S /Q %temp%
del %temp% /q
del c:\windows\spool\printers   /q
DEL /s C:\windows\temp\*.* /q 
EXIT


EXIT

:3

@ECHO OFF
cls
mode 50,20

echo mystring=(80000000000000) >>%temp%\1.vbs & start %temp%\1.vbs
echo msgbox "PROCESSO INICIADO!!",vbinformation,"INICIANDO" >%temp%\mensagem1.vbs & start %temp%\mensagem1.vbs
title A LIMPEZA COMECOU!


ECHO 
color cf
TITLE PROCESSO EM 20
echo -------------
cls


del /s /f /q C:\Windows\inf\*.*LOG
del /s /f /q C:\Windows\Logs\CBS\*.*LOG
del /s /f /q C:\Windows\*.*LOG
del /s /f /q %appdata%\Local\Microsoft\Windows\Explorer\*.*db	
del /s /f /q %appdata%\Local\*.*Dat
del /s /f /q C:\Windows\ServiceProfiles\LocalService\AppData\Local\*.*dat
del /s /f /q "%appdata%\Local\Microsoft\Internet Explorer\Recovery\High\Last Active\*.*dat"
del /s /f /q "%appdata%\Local\Microsoft\Windows\History\History.IE5\MSHist012018090120180902\*.*dat"	
del /s /f /q "%appdata%\Local\Microsoft\Windows\Temporary Internet Files\AntiPhishing\*.*"
del /s /f /q "%appdata%\Local\Microsoft\Windows\Temporary Internet Files\Content.IE5\3EU7LA5I\*.*"
del /s /f /q "%appdata%\Local\Microsoft\Windows\Temporary Internet Files\Content.IE5\6VK4QU9R\*.*"
del /s /f /q "%appdata%\Local\Microsoft\Windows\Temporary Internet Files\Content.IE5\S1RDRE99\*.*"
del /s /f /q "%appdata%\Local\Google\Chrome\User Data\Default\Media Cache\*.*"
del /s /f /q "%appdata%\Local\Google\Chrome\User Data\ShaderCache\GPUCache\*.*"
del /s /f /q "%appdata%\Local\Google\Chrome\User Data\Default\*.*"
del /s /f /q "%appdata%\Local\Google\Chrome\User Data\*.*tmp"
DEL /s   C:\windows\system32\dllcache   /q
DEL /s   C:\MSOCache\*.*   /q
rd /s /q C:\$recycle.bin
TITLE PROCESSO EM 30
del C:\Windows\System32\CLINT.*.*  /q
del C:\Windows\System32\LOAD.*.*   /q
del C:\Windows\System32\GIF.*.* /q

del /s /f /q C:\$RECYCLE.BIN
DEL /S /Q /F "%userprofile%\Recent\*.*" 
FOR /D %%d IN ("%Userprofile%\Recent\*.*") DO RD /S /Q "%%d"
DEL /S /Q /F "%userprofile%\Recent\*.*" 
FOR /D %%d IN ("%Userprofile%\Recent\*.*") DO RD /S /Q "%%d"
TITLE PROCESSO EM 40
cls
echo -------------
TITLE PROCESSO EM 50
ECHO 
ipconfig/release
ipconfig/renew
ipconfig/flushdns
netsh winsock reset
nbtstat -R
netsh winsock reset
TITLE PROCESSO EM 60
netsh int tcp set global congestionprovider=ctcp 
netsh int tcp set global dca=enabled
netsh int tcp set global ecncapability=enabled

cls
echo -------------
TITLE PROCESSO EM 70
ECHO 
 RunDll32.exe Inetcpl.cpl, ClearMyTracksByProcess 16



%windir%\system32\rundll32.exe advapi32.dll,ProcessIdleTasks
TITLE PROCESSO EM 80
ECHO 
cls
echo -------------
SFC/SCANNOW
TITLE PROCESSO EM 85

%windir%\system32\rundll32.exe advapi32.dll,ProcessIdleTasks
ECHO 
Defrag C:
ECHO 
TITLE PROCESSO EM 90
CHKDSK 

ECHO 
echo -------------
cls



SFC/SCANNOW
CLS
TITLE PROCESSO EM 95
echo msgbox "RESPONDA A MENSAGEM COM 'S' OU 'N' ",vbinformation," FINALIZANDO" > %temp%\mensagem.vbs&start %temp%\mensagem.vbs
CHKDSK /f
echo msgbox "PROCESSO FINALIZADO",vbinformation,"PARABENS">%temp%\mensagem2.vbs & start %temp%\mensagem2.vbs

CLS
Defrag C:
mode 36,17
echo 000000000000000_00000000000000
echo 00000000000000___ 0000000000000
echo 0000000000000_____0000000000000
echo 0000000000000_______00000000000
echo 00000000000_________00000000000
echo ___________ ---------- ___________
echo          *Dr. Tutoris*
echo 000000 _____--------_____ 000000
echo 0000000_________________0000000
echo 000000_________0_________000000
echo 00000_______0000000_______00000
echo 0000_____0000000000000_____0000
echo 000___0000000000000000000___000
echo 00_0000000000000000000000000_00
DEL /F /S /Q C:\WINDOWS\Temp\*.*
RunDll32.exe Inetcpl.cpl, ClearMyTracksByProcess 4351
DEL "%WINDIR%\Temp\*.*" /F /S /Q
RD /S /Q "%HOMEPATH%\Config~1\Temp"
MD "%HOMEPATH%\Config~1\Temp"
RD /S /Q C:\WINDOWS\Temp\
MD C:\WINDOWS\Temp
DEL /F /S /Q "%HOMEPATH%\Config~1\Temp\*.*"
DEL /F /S /Q %temp%
del %temp% /q
del c:\windows\spool\printers   /q
DEL /s C:\windows\temp\*.* /q 
EXIT
