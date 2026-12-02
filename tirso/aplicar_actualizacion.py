"""Instala una actualización ya descargada (se ejecuta solo, fuera del panel).

El panel lo lanza con el Python del programa y se cierra. Este script:
1. espera a que el panel termine;
2. copia los archivos nuevos encima de la instalación (con reintentos). Si un .exe/.dll/.pyd está en uso,
   lo renombra a .viejo y pone el nuevo: Windows permite renombrar archivos abiertos;
3. borra lo que ya no existe en la versión nueva (menos datos, recursos y node_modules);
4. guarda el resultado (resultado.json) y vuelve a abrir el programa, que muestra un aviso.

Solo usa la biblioteca estándar: sirve con cualquier Python (también el del paquete nuevo).
No usa PowerShell: los antivirus suelen bloquear PowerShell oculto.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

EXCLUIR = {"rapida": {"resource", "__pycache__", "node_modules"}, "completa": {"__pycache__"}}
BLOQUEABLES = (".exe", ".dll", ".pyd")


class Registro:
    def __init__(self, archivo: Path):
        self.archivo = archivo

    def __call__(self, texto: str) -> None:
        linea = f"{datetime.now():%H:%M:%S} {texto}"
        try:
            with self.archivo.open("a", encoding="utf-8") as f:
                f.write(linea + "\n")
        except OSError:
            pass


def proceso_vivo(pid: int) -> bool:
    if pid <= 0:
        return False
    if os.name == "nt":
        import ctypes

        sincronizar = 0x00100000
        manejador = ctypes.windll.kernel32.OpenProcess(sincronizar, False, pid)
        if not manejador:
            return False
        try:
            return ctypes.windll.kernel32.WaitForSingleObject(manejador, 0) == 0x102  # WAIT_TIMEOUT: sigue vivo
        finally:
            ctypes.windll.kernel32.CloseHandle(manejador)
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


def esperar(pid: int, limite: float = 120, log=print) -> None:
    fin = time.time() + limite
    while proceso_vivo(pid) and time.time() < fin:
        time.sleep(0.5)
    if proceso_vivo(pid):
        log(f"el panel ({pid}) sigue abierto después de {limite:.0f} s; se intenta igual")
    time.sleep(1.5)


def excluido(relativa: Path, modo: str) -> bool:
    return any(parte in EXCLUIR[modo] for parte in relativa.parts) or relativa.suffix == ".viejo"


def copiar_archivo(origen: Path, destino: Path, log) -> bool:
    destino.parent.mkdir(parents=True, exist_ok=True)
    for intento in range(12):
        try:
            shutil.copy2(origen, destino)
            return True
        except PermissionError:
            if destino.suffix.lower() in BLOQUEABLES and destino.exists():
                viejo = destino.with_name(destino.name + f".{int(time.time())}.viejo")
                try:
                    destino.rename(viejo)  # Windows deja renombrar un archivo en uso
                    continue
                except OSError:
                    pass
            time.sleep(1 + intento * 0.5)
        except OSError as exc:
            log(f"no se pudo copiar {destino}: {exc}")
            time.sleep(1)
    log(f"ERROR: {destino} está en uso y no se pudo reemplazar")
    return False


def aplicar(origen: Path, destino: Path, modo: str, log) -> tuple[int, int, list[str]]:
    copiados, borrados, fallidos = 0, 0, []
    nuevos = set()
    for archivo in origen.rglob("*"):
        if not archivo.is_file():
            continue
        relativa = archivo.relative_to(origen)
        if excluido(relativa, modo):
            continue
        nuevos.add(relativa)
        if copiar_archivo(archivo, destino / relativa, log):
            copiados += 1
        else:
            fallidos.append(str(relativa))
    propias = {p.name for p in origen.iterdir()}  # solo se limpia dentro de lo que trae el paquete
    for archivo in list(destino.rglob("*")):
        if not archivo.is_file():
            continue
        relativa = archivo.relative_to(destino)
        if relativa.parts[0] not in propias or (excluido(relativa, modo) and relativa.suffix != ".viejo"):
            continue
        if relativa not in nuevos:
            try:
                archivo.unlink()
                borrados += 1
            except OSError:
                pass  # se borrará en la próxima actualización
    return copiados, borrados, fallidos


def abrir(exe: Path, log) -> None:
    if not exe.is_file():
        log(f"no existe {exe}; ábrelo a mano")
        return
    banderas = 0x00000008 | 0x00000200 if os.name == "nt" else 0  # DETACHED | NEW_PROCESS_GROUP
    try:
        subprocess.Popen([str(exe)], cwd=str(exe.parent), creationflags=banderas, close_fds=True)
    except OSError as exc:
        log(f"no se pudo abrir el programa: {exc}")


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--esperar", type=int, default=0)
    p.add_argument("--origen", required=True)
    p.add_argument("--destino", required=True)
    p.add_argument("--exe", default="")
    p.add_argument("--modo", choices=("rapida", "completa"), default="rapida")
    p.add_argument("--registro", required=True)
    p.add_argument("--resultado", required=True)
    p.add_argument("--version", default="")
    a = p.parse_args(argv)
    log = Registro(Path(a.registro))
    log(f"=== actualización {a.modo} a {a.version} (Python {sys.version.split()[0]})")
    resultado = {"ok": False, "version": a.version, "fecha": datetime.now().isoformat(timespec="seconds"), "mensaje": ""}
    try:
        esperar(a.esperar, log=log)
        origen, destino = Path(a.origen), Path(a.destino)
        if not origen.is_dir():
            raise RuntimeError(f"no existe {origen}")
        copiados, borrados, fallidos = aplicar(origen, destino, a.modo, log)
        log(f"copiados {copiados}, borrados {borrados}, con error {len(fallidos)}")
        resultado["ok"] = not fallidos
        resultado["mensaje"] = "" if not fallidos else "archivos en uso: " + ", ".join(fallidos[:5])
    except Exception as exc:  # noqa: BLE001 — se guarda para mostrarlo en el panel
        log(f"ERROR: {exc}")
        resultado["mensaje"] = str(exc)[:300]
    try:
        Path(a.resultado).write_text(json.dumps(resultado, ensure_ascii=False), encoding="utf-8")
    except OSError:
        pass
    if a.exe:
        abrir(Path(a.exe), log)
    return 0 if resultado["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
