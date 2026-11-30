"""Envío opcional del paquete al celular por un bot de Telegram.

Configuración en config.toml (este archivo NO se sube a GitHub):

    [tirso]
    telegram_token = "123456:ABC..."   # lo da @BotFather
    telegram_chat_id = "123456789"     # lo muestra tirso/configurar.py
"""

from __future__ import annotations

import tomllib
from pathlib import Path

import requests

from tirso.perfiles import RAIZ_PROYECTO

API = "https://api.telegram.org/bot{token}/{metodo}"
LIMITE_VIDEO_BYTES = 49 * 1024 * 1024  # los bots solo pueden enviar hasta 50 MB
LIMITE_TEXTO = 4000


def leer_config_tirso(archivo: Path | None = None) -> dict:
    archivo = archivo or RAIZ_PROYECTO / "config.toml"
    if not archivo.is_file():
        return {}
    try:
        return tomllib.loads(archivo.read_text(encoding="utf-8")).get("tirso", {})
    except tomllib.TOMLDecodeError:
        return {}


class Telegram:
    def __init__(self, token: str, chat_id: str, sesion=None):
        self.token = token
        self.chat_id = chat_id
        self.sesion = sesion or requests.Session()

    @classmethod
    def desde_config(cls) -> "Telegram | None":
        datos = leer_config_tirso()
        token = str(datos.get("telegram_token", "")).strip()
        chat_id = str(datos.get("telegram_chat_id", "")).strip()
        if token and chat_id:
            return cls(token, chat_id)
        return None

    def _llamar(self, metodo: str, **kwargs) -> dict:
        respuesta = self.sesion.post(
            API.format(token=self.token, metodo=metodo), timeout=300, **kwargs
        )
        datos = respuesta.json()
        if not datos.get("ok"):
            raise RuntimeError(f"Telegram rechazó el envío: {datos.get('description')}")
        return datos

    def texto(self, mensaje: str) -> None:
        try:
            for i in range(0, len(mensaje), LIMITE_TEXTO):
                self._llamar("sendMessage",
                             data={"chat_id": self.chat_id, "text": mensaje[i:i + LIMITE_TEXTO]})
        except Exception as exc:
            print(f"    ⚠ No se pudo avisar por Telegram: {exc}")

    def paquete(self, carpeta: Path) -> None:
        """Envía el video y luego el texto para copiar (título + descripción)."""
        video = carpeta / "video.mp4"
        titulo = (carpeta / "titulo.txt").read_text(encoding="utf-8")
        descripcion = (carpeta / "descripcion.txt").read_text(encoding="utf-8")
        try:
            if video.stat().st_size <= LIMITE_VIDEO_BYTES:
                with video.open("rb") as archivo:
                    self._llamar("sendVideo",
                                 data={"chat_id": self.chat_id, "caption": titulo[:1000],
                                       "supports_streaming": "true"},
                                 files={"video": ("video.mp4", archivo, "video/mp4")})
            else:
                self.texto(f"⚠ El video pesa más de 50 MB; búscalo en la PC: {carpeta}")
        except Exception as exc:
            print(f"    ⚠ No se pudo enviar el video por Telegram: {exc}")
            return
        self.texto(f"📌 TÍTULO:\n{titulo}")
        self.texto(f"📝 DESCRIPCIÓN:\n{descripcion}")
