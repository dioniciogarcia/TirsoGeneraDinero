"""Lanzador de TirsoGeneraDinero.exe (Windows).

Se compila con PyInstaller en GitHub Actions. Solo usa la biblioteca estándar:
busca el Python incluido junto al .exe y abre el panel en el navegador.

    TirsoGeneraDinero.exe            abre el panel (o lo trae al frente si ya está abierto)
    TirsoGeneraDinero.exe --generar  genera los videos del día sin ventanas (tarea diaria)
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import time
import urllib.request
import webbrowser
from pathlib import Path

PUERTO = 8600
URL = f"http://127.0.0.1:{PUERTO}"
SIN_VENTANA = 0x08000000
SEPARADO = 0x00000008 | 0x00000200


def carpeta_programa() -> Path:
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parents[2]


def carpeta_documentos() -> Path:
    if os.name == "nt":
        try:
            import ctypes
            from ctypes import wintypes

            buffer = ctypes.create_unicode_buffer(wintypes.MAX_PATH)
            if ctypes.windll.shell32.SHGetFolderPathW(None, 5, None, 0, buffer) == 0 and buffer.value:
                return Path(buffer.value)
        except Exception:
            pass
    return Path.home() / "Documents"


def carpeta_datos() -> Path:
    if os.environ.get("TIRSO_DATOS"):
        return Path(os.environ["TIRSO_DATOS"])
    return carpeta_documentos() / "TirsoGeneraDinero"


def entorno(base: Path, datos: Path) -> dict:
    herramientas = base / "tools"
    env = dict(os.environ)
    env.update({
        "TIRSO_INSTALACION": str(base),
        "TIRSO_DATOS": str(datos),
        "TIRSO_EXE": str(base / "TirsoGeneraDinero.exe"),
        "MPT_HOME": str(datos),
        "PYTHONPATH": str(base / "app"),
        "PYTHONUTF8": "1",
        "PYTHONNOUSERSITE": "1",
        "PATH": str(herramientas) + os.pathsep + env.get("PATH", ""),
    })
    if (herramientas / "ffmpeg.exe").is_file():
        env["IMAGEIO_FFMPEG_EXE"] = str(herramientas / "ffmpeg.exe")
    env.pop("PYTHONHOME", None)
    return env


def panel_activo() -> bool:
    try:
        with urllib.request.urlopen(URL + "/api/version", timeout=1.5) as r:
            return r.status == 200 and "version" in json.loads(r.read().decode("utf-8"))
    except Exception:
        return False


def mensaje(texto: str) -> None:
    if os.name == "nt":
        try:
            import ctypes

            ctypes.windll.user32.MessageBoxW(None, texto, "TirsoGeneraDinero", 0x10)
            return
        except Exception:
            pass
    print(texto)


def main(argv: list[str] | None = None) -> int:
    argv = list(sys.argv[1:] if argv is None else argv)
    base = carpeta_programa()
    datos = carpeta_datos()
    registros = datos / "logs"
    registros.mkdir(parents=True, exist_ok=True)
    python = base / "python" / ("pythonw.exe" if os.name == "nt" else "bin/python3")
    if not python.is_file():
        mensaje(f"No se encontró Python en:\n{python}\n\nVuelve a descomprimir el ZIP completo.")
        return 1
    env = entorno(base, datos)
    banderas = SIN_VENTANA if os.name == "nt" else 0

    if "--generar" in argv:
        with (registros / "generar.log").open("a", encoding="utf-8") as log:
            log.write(f"\n===== {time.strftime('%Y-%m-%d %H:%M')} =====\n")
            log.flush()
            return subprocess.call([str(python), "-m", "tirso.generar"], cwd=base / "app",
                                   env=env, stdout=log, stderr=subprocess.STDOUT, creationflags=banderas)

    if not panel_activo():
        log = (registros / "panel.log").open("a", encoding="utf-8")
        log.write(f"\n===== {time.strftime('%Y-%m-%d %H:%M')} =====\n")
        log.flush()
        subprocess.Popen([str(python), "-m", "tirso.panel", "--sin-navegador", "--puerto", str(PUERTO)],
                         cwd=base / "app", env=env, stdout=log, stderr=subprocess.STDOUT,
                         stdin=subprocess.DEVNULL,
                         creationflags=(banderas | SEPARADO) if os.name == "nt" else 0,
                         close_fds=True)
        for _ in range(120):
            if panel_activo():
                break
            time.sleep(0.5)
        else:
            mensaje("El panel no pudo iniciar.\n\nRevisa el registro en:\n" + str(registros / "panel.log"))
            return 1
    webbrowser.open(URL)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
