@echo off
rem Panel original de MoneyPrinterTurbo, para pruebas manuales avanzadas.
cd /d "%~dp0"
set "PATH=%USERPROFILE%\.local\bin;%PATH%"
call webui.bat
