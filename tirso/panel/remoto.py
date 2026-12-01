"""Acceso al panel desde fuera de casa con un túnel gratuito de Cloudflare (sin cuenta).

`cloudflared tunnel --url http://127.0.0.1:PUERTO` crea un enlace https://….trycloudflare.com que
llega a esta PC. Todo lo que entra por el túnel se trata como externo y exige un PIN propio de 8
dígitos; tras 5 intentos fallidos se bloquea 15 minutos.
"""

from __future__ import annotations

import os
import re
import secrets
import shutil
import subprocess
import threading
import time
from pathlib import Path

URL_TUNEL = re.compile(r"https://[a-z0-9-]+\.trycloudflare\.com")
INTENTOS_MAXIMOS = 5
BLOQUEO_SEGUNDOS = 15 * 60


NOMBRE = "cloudflared.exe" if os.name == "nt" else "cloudflared"
DESCARGA = "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe"


def carpeta_descarga() -> Path:
    from tirso import perfiles

    return (perfiles.CARPETA_DATOS or perfiles.RAIZ_PROYECTO) / "herramientas"


def ejecutable() -> str | None:
    instalacion = os.environ.get("TIRSO_INSTALACION")
    candidatos = [Path(instalacion) / "tools" / NOMBRE] if instalacion else []
    candidatos.append(carpeta_descarga() / NOMBRE)
    for candidato in candidatos:
        if candidato.is_file():
            return str(candidato)
    return shutil.which("cloudflared")


def descargar() -> str | None:
    """La primera vez que se activa, baja cloudflared (unos 50 MB) desde GitHub (solo Windows)."""
    if os.name != "nt":
        return None
    import requests

    destino = carpeta_descarga() / NOMBRE
    destino.parent.mkdir(parents=True, exist_ok=True)
    temporal = destino.with_suffix(".parcial")
    with requests.get(DESCARGA, stream=True, timeout=60) as r:
        r.raise_for_status()
        with temporal.open("wb") as archivo:
            for trozo in r.iter_content(1 << 20):
                archivo.write(trozo)
    if temporal.stat().st_size < 5_000_000:
        temporal.unlink(missing_ok=True)
        return None
    temporal.replace(destino)
    return str(destino)


def viene_del_tunel(cabeceras) -> bool:
    """Cloudflare agrega estas cabeceras a todo lo que pasa por el túnel."""
    return bool(cabeceras.get("cf-connecting-ip") or cabeceras.get("cf-ray"))


class Tunel:
    def __init__(self):
        self.proceso: subprocess.Popen | None = None
        self.url = ""
        self.error = ""
        self.pin = ""
        self.fallos: dict[str, list[float]] = {}
        self.lock = threading.Lock()

    def activo(self) -> bool:
        return bool(self.proceso and self.proceso.poll() is None)

    def estado(self, mostrar_pin: bool = False) -> dict:
        datos = {"activo": self.activo(), "url": self.url if self.activo() else "", "error": self.error,
                 "disponible": ejecutable() is not None or os.name == "nt"}
        if mostrar_pin:
            datos["pin"] = self.pin
        return datos

    def iniciar(self, puerto: int, espera: float = 30.0) -> dict:
        with self.lock:
            if self.activo():
                return self.estado(True)
            programa = ejecutable()
            if not programa:
                try:
                    programa = descargar()
                except Exception as exc:
                    programa = None
                    self.error = f"no se pudo descargar cloudflared: {exc}"
            if not programa:
                self.error = self.error or "falta cloudflared"
                return self.estado(True)
            self.url, self.error = "", ""
            self.pin = "".join(secrets.choice("0123456789") for _ in range(8))
            self.fallos.clear()
            self.proceso = subprocess.Popen(
                [programa, "tunnel", "--no-autoupdate", "--url", f"http://127.0.0.1:{puerto}"],
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace",
                creationflags=0x08000000 if os.name == "nt" else 0)
            threading.Thread(target=self._leer, daemon=True).start()
        limite = time.time() + espera
        while time.time() < limite and not self.url and self.activo():
            time.sleep(0.3)
        if not self.url and not self.error:
            self.error = "Cloudflare no respondió; intenta de nuevo en un minuto"
        return self.estado(True)

    def _leer(self) -> None:
        proceso = self.proceso
        if not proceso or not proceso.stdout:
            return
        for linea in proceso.stdout:
            encontrado = URL_TUNEL.search(linea)
            if encontrado and not self.url:
                self.url = encontrado.group(0)
            if "failed" in linea.lower() and not self.url:
                self.error = linea.strip()[-200:]

    def detener(self) -> dict:
        with self.lock:
            if self.proceso and self.proceso.poll() is None:
                self.proceso.terminate()
                try:
                    self.proceso.wait(5)
                except subprocess.TimeoutExpired:
                    self.proceso.kill()
            self.proceso, self.url, self.pin = None, "", ""
        return self.estado()

    # --- PIN con bloqueo -------------------------------------------------------
    def bloqueado(self, quien: str) -> bool:
        ahora = time.time()
        recientes = [t for t in self.fallos.get(quien, []) if ahora - t < BLOQUEO_SEGUNDOS]
        self.fallos[quien] = recientes
        return len(recientes) >= INTENTOS_MAXIMOS

    def probar_pin(self, quien: str, pin: str) -> bool:
        if not self.pin or self.bloqueado(quien):
            return False
        if secrets.compare_digest(pin.strip(), self.pin):
            self.fallos.pop(quien, None)
            return True
        self.fallos.setdefault(quien, []).append(time.time())
        return False


TUNEL = Tunel()
