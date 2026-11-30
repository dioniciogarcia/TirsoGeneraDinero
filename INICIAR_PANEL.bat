@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
title TirsoGeneraDinero - Panel
set "PATH=%USERPROFILE%\.local\bin;%PATH%"
set "PYTHONPATH=%CD%"
set "PYTHONUTF8=1"
uv run python -m tirso.panel
pause
