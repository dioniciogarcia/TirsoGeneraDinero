"""Lanzador de TirsoGeneraDinero.exe (Windows).

Se compila con PyInstaller en GitHub Actions. Solo usa la biblioteca estándar:
busca el Python incluido junto al .exe y abre el panel en el navegador.

    TirsoGeneraDinero.exe            abre el panel en su ventana (o la trae al frente si ya está abierta)
    TirsoGeneraDinero.exe --generar  genera los videos del día sin ventanas (tarea diaria)
    TirsoGeneraDinero.exe --publicar publica los videos que ya tocan (tarea cada 15 minutos)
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


def info_panel() -> dict | None:
    """Lo que responde el panel que esté usando el puerto (o None si no hay ninguno)."""
    try:
        with urllib.request.urlopen(URL + "/api/version", timeout=1.5) as r:
            datos = json.loads(r.read().decode("utf-8"))
            return datos if r.status == 200 and "version" in datos else None
    except Exception:
        return None


def panel_activo() -> bool:
    return info_panel() is not None


def pagina_sana() -> bool:
    try:
        with urllib.request.urlopen(URL + "/", timeout=3) as r:
            return r.status == 200
    except Exception:
        return False


def es_mismo_panel(info: dict, base: Path) -> bool:
    """True si el panel abierto es de esta misma carpeta y funciona bien."""
    carpeta = info.get("carpeta")
    if not carpeta:  # paneles viejos (1.2.0 o antes) no lo decían
        return False
    try:
        mismo = Path(carpeta).resolve() == base.resolve()
    except Exception:
        mismo = False
    return mismo and pagina_sana()


def cerrar_panel_viejo() -> bool:
    """Pide al panel que ocupa el puerto que se cierre y espera a que lo suelte."""
    try:
        pedido = urllib.request.Request(URL + "/api/salir", data=b"", method="POST")
        urllib.request.urlopen(pedido, timeout=3).close()
    except Exception:
        pass
    for _ in range(40):
        if not panel_activo():
            return True
        time.sleep(0.25)
    return False


def abierto_sin_descomprimir(base: Path) -> bool:
    """WinRAR/7-Zip/Windows abren el .exe desde una carpeta temporal y la borran enseguida."""
    texto = str(base).lower().replace("/", "\\")
    marcas = ("\\rar$", "\\7zo", ".zip\\", "\\temp1_")
    temporal = os.environ.get("TEMP", "").lower()
    return any(m in texto for m in marcas) or (bool(temporal) and texto.startswith(temporal)
                                                 and ".zip" in texto)


def traer_ventana() -> bool:
    """Si el panel ya está abierto en su ventana, la trae al frente."""
    try:
        pedido = urllib.request.Request(URL + "/api/ventana/mostrar", data=b"", method="POST")
        with urllib.request.urlopen(pedido, timeout=3) as r:
            return bool(json.loads(r.read().decode("utf-8")).get("ok"))
    except Exception:
        return False


def crear_accesos_directos(exe: Path) -> bool:
    """Acceso directo en el Escritorio y en el menú Inicio (Windows)."""
    if os.name != "nt":
        return False
    script = (
        "$w = New-Object -ComObject WScript.Shell; "
        "foreach ($d in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))) { "
        "$s = $w.CreateShortcut((Join-Path $d 'TirsoGeneraDinero.lnk')); "
        f"$s.TargetPath = '{exe}'; $s.WorkingDirectory = '{exe.parent}'; "
        f"$s.IconLocation = '{exe},0'; $s.Description = 'TirsoGeneraDinero'; $s.Save() }}"
    )
    try:
        resultado = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", script],
                                   capture_output=True, timeout=60, creationflags=SIN_VENTANA)
        return resultado.returncode == 0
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
    if abierto_sin_descomprimir(base):
        mensaje("Abriste TirsoGeneraDinero sin descomprimir el ZIP.\n\n"
                "1. Cierra esta ventana.\n"
                "2. Clic derecho en el ZIP → \"Extraer todo...\" (o \"Extraer aquí\" en WinRAR).\n"
                "3. Abre TirsoGeneraDinero.exe desde la carpeta que se creó.\n\n"
                "Si lo abres desde dentro del ZIP, Windows borra los archivos y sale \"Internal Server Error\".")
        return 1
    if not python.is_file() or not (base / "app" / "tirso" / "panel" / "static" / "index.html").is_file():
        mensaje(f"No se encontró Python en:\n{python}\n\nVuelve a descomprimir el ZIP completo.")
        return 1
    env = entorno(base, datos)
    banderas = SIN_VENTANA if os.name == "nt" else 0

    if "--publicar" in argv:
        with (registros / "publicar.log").open("a", encoding="utf-8") as log:
            return subprocess.call([str(python), "-m", "tirso.publicar"], cwd=base / "app",
                                   env=env, stdout=log, stderr=subprocess.STDOUT, creationflags=banderas)

    if "--generar" in argv:
        with (registros / "generar.log").open("a", encoding="utf-8") as log:
            log.write(f"\n===== {time.strftime('%Y-%m-%d %H:%M')} =====\n")
            log.flush()
            return subprocess.call([str(python), "-m", "tirso.generar"], cwd=base / "app",
                                   env=env, stdout=log, stderr=subprocess.STDOUT, creationflags=banderas)

    marca = datos / ".accesos_directos"
    if os.name == "nt" and getattr(sys, "frozen", False) and not marca.exists():
        if crear_accesos_directos(Path(sys.executable).resolve()):
            marca.write_text("ok", encoding="utf-8")

    info = info_panel()
    if info is not None:
        if es_mismo_panel(info, base):
            if not traer_ventana():
                webbrowser.open(URL)
            return 0
        # Hay otro panel (de una carpeta vieja o dañado): se cierra y se abre el bueno.
        if not cerrar_panel_viejo():
            mensaje("Hay otro TirsoGeneraDinero abierto que no responde.\n\n"
                    "Reinicia la computadora (o ciérralo desde el Administrador de tareas: \"pythonw\") "
                    "y vuelve a abrir el programa.")
            return 1

    log = (registros / "panel.log").open("a", encoding="utf-8")
    log.write(f"\n===== {time.strftime('%Y-%m-%d %H:%M')} =====\n")
    log.flush()
    subprocess.Popen([str(python), "-m", "tirso.panel", "--ventana", "--sin-navegador", "--puerto", str(PUERTO)],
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
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
