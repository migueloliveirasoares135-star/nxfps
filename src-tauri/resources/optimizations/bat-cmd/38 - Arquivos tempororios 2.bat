color e
/s /f /q c:\windows\temp\*.*
rd /s /q c:\windows\temp
md c:\windows\temp
del /s /f /q C:\WINDOWS\Prefetch
del /s /f /q %temp%\*.*
rd /s /q %temp%
md %temp%
deltree /y c:\windows\tempor~1
deltree /y c:\windows\temp
deltree /y c:\windows\tmp
deltree /y c:\windows\ff*.tmp
deltree /y c:\windows\history
deltree /y c:\windows\cookies
deltree /y c:\windows\recent
deltree /y c:\windows\spool\printers
del c:\WIN386.SWP
del c:\ProgramData\BlueStacks\Logs
del c:\ProgramData\BlueStacks\Engine\Android\Logs
del c:\ProgramData\BlueStacks\Client\anime-lineage
del c:\ProgramData\BlueStacks\Client\anime-pink
del c:\ProgramData\BlueStacks_msi2\Logs
del c:\ProgramData\BlueStacks_msi2\Engine\Android\Logs
del c:\ProgramData\BlueStacks_msi2\Client\anime-lineage
del c:\ProgramData\BlueStacks_msi2\Client\anime-pink
cls 
FOR /F "tokens=1, 2 * " %%V IN ('bcdedit') DO SET adminTest=%%V
IF (%adminTest%)==(Access) goto noAdmin
for /F " tokens=*" %%G in ('wevtutil.exe el') DO (call :do_clear "%%G")
echo.
echo Event Logs have been cleared! ^<Pressione qualquer tecla^>
goto theEnd
:do_clear
echo clearing %1
wevtutil.exe cl %1
goto :eof
:noAdmin
echo Execulte como administrador!
echo ^<Pressione qualquer tecla^>
cls

