@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
title TirsoGeneraDinero - Instalacion
echo ==================================================
echo   TirsoGeneraDinero - Instalacion (solo una vez)
echo ==================================================
echo.

set "PATH=%USERPROFILE%\.local\bin;%PATH%"
where uv >nul 2>nul
if errorlevel 1 (
    echo [1/4] Instalando uv, el administrador de Python...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://astral.sh/uv/install.ps1 | iex"
    set "PATH=%USERPROFILE%\.local\bin;%PATH%"
) else (
    echo [1/4] uv ya esta instalado.
)
where uv >nul 2>nul
if errorlevel 1 (
    echo.
    echo ERROR: no se pudo instalar uv. Cierra esta ventana, vuelve a abrir INSTALAR.bat
    pause
    exit /b 1
)

echo [2/4] Instalando Python 3.11...
uv python install 3.11
if errorlevel 1 goto fallo

echo [3/4] Instalando dependencias (puede tardar varios minutos)...
uv sync --frozen
if errorlevel 1 goto fallo

echo [4/4] Configuracion de claves...
set "PYTHONPATH=%CD%"
set "PYTHONUTF8=1"
uv run python -m tirso.configurar
if errorlevel 1 goto fallo

echo.
echo ==================================================
echo   Instalacion completa.
echo   - INICIAR_PANEL.bat      abre el panel: generar, grabar y subir
echo   - PANEL_CELULAR.bat      igual, y tambien desde el celular
echo   - GENERAR.bat            genera sin abrir el panel
echo ==================================================
pause
exit /b 0

:fallo
echo.
echo ERROR durante la instalacion. Toma una captura de esta ventana y enviala.
pause
exit /b 1
