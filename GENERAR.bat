@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
set "PATH=%USERPROFILE%\.local\bin;%PATH%"
set "PYTHONPATH=%CD%"
set "PYTHONUTF8=1"
if not exist logs mkdir logs

rem Modo automatico (Programador de tareas): sin pausa y guardando el registro.
if /I "%~1"=="--automatico" (
    uv run python -m tirso.generar >> "logs\generar.log" 2>&1
    exit /b %errorlevel%
)

echo Generando los videos del dia para todos los canales activos...
echo (Para un solo canal: GENERAR.bat --canal tirso --cantidad 1)
echo.
uv run python -m tirso.generar %*
pause
