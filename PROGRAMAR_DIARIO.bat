@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
echo Esto hara que la PC genere los videos automaticamente todos los dias.
echo La PC debe estar encendida a esa hora (no hace falta abrir nada).
echo.
set /p HORA="Hora diaria en formato 24h, por ejemplo 07:30 : "
if "%HORA%"=="" set "HORA=07:30"
schtasks /Create /F /SC DAILY /ST %HORA% /TN "TirsoGeneraDinero" /TR "\"%~dp0GENERAR.bat\" --automatico"
if errorlevel 1 (
    echo ERROR: no se pudo crear la tarea. Prueba con clic derecho - Ejecutar como administrador.
) else (
    echo Listo. Todos los dias a las %HORA% se generaran los videos.
    echo El registro queda en la carpeta logs. Para quitarlo usa QUITAR_PROGRAMACION.bat
)
pause
