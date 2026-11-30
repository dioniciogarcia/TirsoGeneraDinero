@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
set "PATH=%USERPROFILE%\.local\bin;%PATH%"
set "PYTHONPATH=%CD%"
set "PYTHONUTF8=1"
echo Armando los videos que ya tienen tu grabacion de voz (voz.m4a / voz.mp3 / voz.wav)...
echo.
uv run python -m tirso.generar --completar %*
pause
