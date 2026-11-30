@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
title TirsoGeneraDinero - Panel (PC y celular)
set "PATH=%USERPROFILE%\.local\bin;%PATH%"
set "PYTHONPATH=%CD%"
set "PYTHONUTF8=1"
echo Abre en el celular la direccion que aparece abajo y escribe el PIN.
echo Si Windows pregunta por el Firewall, elige "Redes privadas" y Permitir.
echo.
uv run python -m tirso.panel --celular
pause
