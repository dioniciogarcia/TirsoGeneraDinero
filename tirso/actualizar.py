"""Actualizaciones desde GitHub Releases para la versión instalada (.exe).

Cada versión publicada en GitHub tiene tres archivos:
  - TirsoGeneraDinero-windows-x64.zip  programa completo (Python, dependencias, FFmpeg)
  - TirsoGeneraDinero-codigo.zip       solo la carpeta app/ (sin resource/), pocos MB
  - manifest.json                      versión, huellas y SHA-256 de los dos ZIP

Si Python, las dependencias, los recursos y el lanzador no cambiaron, se baja
solo el código (actualización rápida). Si no, el programa completo. Los datos
del usuario (Documentos\\TirsoGeneraDinero) nunca se tocan.
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import threading
import time
import zipfile
from pathlib import Path

import requests

from tirso.perfiles import CARPETA_DATOS, RAIZ_PROYECTO

REPO = os.environ.get("TIRSO_REPO", "dioniciogarcia/TirsoGeneraDinero")
API_ULTIMA = "https://api.github.com/repos/{repo}/releases/latest"
URL_RELEASES = f"https://github.com/{REPO}/releases"
ZIP_COMPLETO = "TirsoGeneraDinero-windows-x64.zip"
ZIP_CODIGO = "TirsoGeneraDinero-codigo.zip"
MANIFIESTO = "manifest.json"
HUELLAS = ("python", "dependencias", "recursos", "lanzador", "motor")

class ErrorActualizacion(RuntimeError):
    pass


def version_actual() -> str:
    try:
        return (RAIZ_PROYECTO / "tirso" / "VERSION").read_text(encoding="utf-8").strip()
    except OSError:
        return "0.0.0"


def a_tupla(version: str) -> tuple[int, ...]:
    partes = []
    for parte in version.strip().lstrip("vV").split("."):
        digitos = "".join(c for c in parte if c.isdigit())
        partes.append(int(digitos or 0))
    return tuple(partes + [0] * (3 - len(partes)))


def instalacion() -> Path | None:
    """Carpeta del programa instalado, o None si se usa el código fuente."""
    ruta = os.environ.get("TIRSO_INSTALACION")
    if ruta and (Path(ruta) / "python").is_dir() and (Path(ruta) / "app").is_dir():
        return Path(ruta)
    return None


def manifiesto_local() -> dict:
    inst = instalacion()
    if inst and (inst / MANIFIESTO).is_file():
        return json.loads((inst / MANIFIESTO).read_text(encoding="utf-8"))
    return {}


def _get(url: str, **kwargs) -> requests.Response:
    cabeceras = {"Accept": "application/vnd.github+json", "User-Agent": "TirsoGeneraDinero"}
    respuesta = requests.get(url, headers=cabeceras, timeout=kwargs.pop("timeout", 30), **kwargs)
    if respuesta.status_code == 404:
        raise ErrorActualizacion("sin_versiones")
    respuesta.raise_for_status()
    return respuesta


def consultar() -> dict:
    """Información de la última versión publicada y del plan de actualización."""
    datos = _get(API_ULTIMA.format(repo=REPO)).json()
    archivos = {a["name"]: {"url": a["browser_download_url"], "tamano": a.get("size", 0)}
                for a in datos.get("assets", [])}
    ultima = (datos.get("tag_name") or "").lstrip("vV")
    actual = version_actual()
    resultado = {
        "actual": actual, "ultima": ultima, "notas": datos.get("body") or "",
        "publicado": datos.get("published_at") or "", "pagina": datos.get("html_url") or URL_RELEASES,
        "hay_nueva": bool(ultima) and a_tupla(ultima) > a_tupla(actual),
        "instalado": instalacion() is not None, "plan": None,
    }
    if resultado["hay_nueva"] and MANIFIESTO in archivos and ZIP_COMPLETO in archivos:
        remoto = _get(archivos[MANIFIESTO]["url"]).json()
        resultado["plan"] = elegir_plan(manifiesto_local(), remoto, archivos)
    return resultado


def elegir_plan(local: dict, remoto: dict, archivos: dict) -> dict:
    rapida = (
        ZIP_CODIGO in archivos and local
        and all(local.get("huellas", {}).get(k) == remoto.get("huellas", {}).get(k) for k in HUELLAS)
    )
    nombre = ZIP_CODIGO if rapida else ZIP_COMPLETO
    return {
        "tipo": "rapida" if rapida else "completa", "archivo": nombre,
        "url": archivos[nombre]["url"], "tamano": archivos[nombre]["tamano"],
        "sha256": remoto.get("archivos", {}).get(nombre, {}).get("sha256", ""),
        "version": remoto.get("version", ""),
    }


class Actualizador:
    """Descarga, verifica y prepara la actualización en segundo plano."""

    def __init__(self):
        self.estado = {"fase": "inactivo", "progreso": 0, "mensaje": ""}
        self.hilo: threading.Thread | None = None

    def ocupado(self) -> bool:
        return self.estado["fase"] in ("descargando", "verificando", "preparando", "reiniciando")

    def iniciar(self, plan: dict, al_terminar) -> None:
        if self.ocupado():
            raise ErrorActualizacion("ocupado")
        if not instalacion():
            raise ErrorActualizacion("solo_instalado")
        self.estado = {"fase": "descargando", "progreso": 0, "mensaje": ""}
        self.hilo = threading.Thread(target=self._correr, args=(plan, al_terminar), daemon=True)
        self.hilo.start()

    def _correr(self, plan: dict, al_terminar) -> None:
        try:
            base = (CARPETA_DATOS or RAIZ_PROYECTO) / "actualizacion"
            shutil.rmtree(base, ignore_errors=True)
            base.mkdir(parents=True)
            zip_local = base / plan["archivo"]
            self._descargar(plan["url"], zip_local, plan.get("tamano") or 0)
            self.estado.update(fase="verificando", progreso=100)
            if plan.get("sha256") and sha256(zip_local) != plan["sha256"]:
                raise ErrorActualizacion("archivo_danado")
            self.estado["fase"] = "preparando"
            nueva = base / "nueva"
            with zipfile.ZipFile(zip_local) as archivo:
                archivo.extractall(nueva)
            zip_local.unlink()
            origen, destino = rutas_copia(plan["tipo"], nueva, instalacion())
            exe = instalacion() / "TirsoGeneraDinero.exe"
            lanzar_instalador(base, origen, destino, exe, plan["tipo"], plan.get("version", ""),
                              python_para(plan["tipo"], nueva, instalacion()))
            self.estado["fase"] = "reiniciando"
            al_terminar()
        except Exception as exc:  # se muestra en el panel
            self.estado.update(fase="error", mensaje=str(exc))

    def _descargar(self, url: str, destino: Path, tamano: int) -> None:
        with requests.get(url, stream=True, timeout=60,
                          headers={"User-Agent": "TirsoGeneraDinero"}) as respuesta:
            respuesta.raise_for_status()
            total = tamano or int(respuesta.headers.get("Content-Length") or 0)
            hecho = 0
            with destino.open("wb") as archivo:
                for trozo in respuesta.iter_content(1024 * 512):
                    archivo.write(trozo)
                    hecho += len(trozo)
                    if total:
                        self.estado["progreso"] = min(99, int(hecho * 100 / total))


def sha256(ruta: Path) -> str:
    h = hashlib.sha256()
    with ruta.open("rb") as archivo:
        for trozo in iter(lambda: archivo.read(1024 * 1024), b""):
            h.update(trozo)
    return h.hexdigest()


def rutas_copia(tipo: str, nueva: Path, inst: Path) -> tuple[Path, Path]:
    if tipo == "rapida":
        origen = nueva / "app"
        if not (origen / "tirso" / "VERSION").is_file():
            raise ErrorActualizacion("paquete_incompleto")
        return origen, inst / "app"
    origen = nueva / "TirsoGeneraDinero"
    if not (origen / "TirsoGeneraDinero.exe").is_file() or not (origen / "app" / "tirso" / "VERSION").is_file():
        raise ErrorActualizacion("paquete_incompleto")
    return origen, inst


def python_para(tipo: str, nueva: Path, inst: Path) -> Path:
    """Python que instala: el del paquete nuevo (completa, así no se usa el que se reemplaza) o el instalado."""
    carpetas = [nueva / "TirsoGeneraDinero" / "python"] if tipo == "completa" else []
    carpetas.append(inst / "python")
    for carpeta in carpetas:
        for nombre in ("pythonw.exe", "python.exe", "bin/python3"):
            if (carpeta / nombre).is_file():
                return carpeta / nombre
    raise ErrorActualizacion("sin_python")


def lanzar_instalador(base: Path, origen: Path, destino: Path, exe: Path, tipo: str, version: str,
                      python: Path) -> None:
    """Copia el instalador fuera del programa y lo lanza separado del panel (sin PowerShell)."""
    script = base / "aplicar_actualizacion.py"
    shutil.copy2(Path(__file__).with_name("aplicar_actualizacion.py"), script)
    (base / "resultado.json").unlink(missing_ok=True)
    comando = [str(python), str(script), "--esperar", str(os.getpid()), "--origen", str(origen),
               "--destino", str(destino), "--exe", str(exe), "--modo", tipo, "--version", version,
               "--registro", str(base / "actualizar.log"), "--resultado", str(base / "resultado.json")]
    separado = 0x00000008 | 0x00000200  # DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP
    fuera_del_trabajo = 0x01000000      # CREATE_BREAKAWAY_FROM_JOB: que no muera al cerrarse el panel
    for banderas in ((separado | fuera_del_trabajo, separado) if os.name == "nt" else (0,)):
        try:
            subprocess.Popen(comando, cwd=str(base), creationflags=banderas, close_fds=True,
                             stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            return
        except OSError:
            continue
    raise ErrorActualizacion("no_se_pudo_lanzar")


def resultado_anterior(borrar: bool = True) -> dict | None:
    """Cómo terminó la última actualización (se muestra una vez al volver a abrir)."""
    archivo = (CARPETA_DATOS or RAIZ_PROYECTO) / "actualizacion" / "resultado.json"
    try:
        datos = json.loads(archivo.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if borrar:
        archivo.unlink(missing_ok=True)
        shutil.rmtree(archivo.parent / "nueva", ignore_errors=True)
    if not datos.get("ok"):
        try:
            datos["registro"] = (archivo.parent / "actualizar.log").read_text(encoding="utf-8")[-1500:]
        except OSError:
            pass
    return datos


def cerrar_proceso(espera: float = 1.0) -> None:
    """Cierra el panel para que el script pueda reemplazar los archivos."""
    def salir():
        time.sleep(espera)
        os._exit(0)

    threading.Thread(target=salir, daemon=True).start()
