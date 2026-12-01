"""Conexión con TirsoDrive: guarda cada video en un canal de Telegram con su info.

Cómo se conecta (una vez):
  1. En TirsoDrive: Ajustes › Programas conectados › Conectar otro programa…
     Nombre: TirsoGeneraDinero. Canales (opcional): por ejemplo "Tirso, Ege".
     TirsoDrive crea un bot solo para este programa, sus canales, y guarda
     tirsogeneradinero-telegram.json en Descargas\\TirsoDrive.
  2. En el panel: Ajustes › TirsoDrive › Cargar archivo de conexión.

El bot solo puede publicar en sus propios canales. Toda la información de cada
video viaja en el texto del mensaje (título, descripción, hashtags) y en una
última línea de etiquetas con el formato de TirsoDrive:

    tirsodrive v1 mtime=… src=tgd name=… tgd=1 canal=… tema=… estado=… t=…

Así TirsoDrive (Windows, Android, TV) y una futura app de Android pueden leer
los mismos videos sin ninguna base de datos aparte.
"""

from __future__ import annotations

import asyncio
import json
import os
import re
import threading
import time
import urllib.parse
from datetime import datetime
from pathlib import Path

from tirso import perfiles

LIMITE_TEXTO = 1024  # pie de foto máximo de un bot en Telegram
TAMANO_LOTE = 100
VACIOS_PARA_PARAR = 5
PREFIJO_ETIQUETAS = "tirsodrive v1"


# ---------------------------------------------------------------------------
# Archivos locales: conexión, índice y caché
# ---------------------------------------------------------------------------

def carpeta() -> Path:
    return (perfiles.CARPETA_DATOS or perfiles.RAIZ_PROYECTO) / "tirsodrive"


def archivo_config() -> Path:
    return carpeta() / "conexion.json"


def archivo_indice() -> Path:
    return carpeta() / "indice.json"


def carpeta_cache() -> Path:
    return carpeta() / "cache"


def leer_config() -> dict:
    try:
        return json.loads(archivo_config().read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def validar_config(datos: dict) -> dict:
    faltan = [k for k in ("api_id", "api_hash", "bot_token", "channels") if not datos.get(k)]
    if faltan:
        raise ValueError("archivo_invalido:" + ",".join(faltan))
    if not isinstance(datos["channels"], dict) or not all(
            isinstance(v, int) or str(v).lstrip("-").isdigit() for v in datos["channels"].values()):
        raise ValueError("archivo_invalido:channels")
    if not re.fullmatch(r"\d{5,}:[A-Za-z0-9_-]{30,}", str(datos["bot_token"])):
        raise ValueError("archivo_invalido:bot_token")
    return datos


def guardar_config(datos: dict, cambios: dict | None = None) -> dict:
    """Guarda el archivo de TirsoDrive conservando las preferencias propias."""
    anterior = leer_config()
    nuevo = {**validar_config(datos)}
    nuevo["channels"] = {str(k): int(v) for k, v in nuevo["channels"].items()}
    nuevo["tgd"] = {"auto": True, "canal_defecto": next(iter(nuevo["channels"])), "sesion": "",
                    **(anterior.get("tgd") or {}), **(cambios or {})}
    if nuevo["tgd"]["canal_defecto"] not in nuevo["channels"]:
        nuevo["tgd"]["canal_defecto"] = next(iter(nuevo["channels"]))
    if anterior.get("bot_token") != nuevo["bot_token"]:
        nuevo["tgd"]["sesion"] = ""
    _escribir(archivo_config(), nuevo)
    return nuevo


def ajustar(cambios: dict) -> dict:
    datos = leer_config()
    if not datos:
        raise ValueError("sin_conexion")
    datos["tgd"] = {**datos.get("tgd", {}), **cambios}
    if datos["tgd"].get("canal_defecto") not in datos["channels"]:
        datos["tgd"]["canal_defecto"] = next(iter(datos["channels"]))
    _escribir(archivo_config(), datos)
    return datos


def desconectar() -> None:
    for archivo in (archivo_config(), archivo_indice()):
        archivo.unlink(missing_ok=True)


def _escribir(ruta: Path, datos: dict) -> None:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    temporal = ruta.with_suffix(".tmp")
    temporal.write_text(json.dumps(datos, ensure_ascii=False, indent=2), encoding="utf-8")
    temporal.replace(ruta)


def resumen_config(datos: dict | None = None) -> dict:
    datos = leer_config() if datos is None else datos
    if not datos:
        return {"conectado": False}
    tgd = datos.get("tgd", {})
    return {
        "conectado": True, "programa": datos.get("program", ""), "bot": datos.get("bot_username", ""),
        "canales": list(datos["channels"]), "canal_defecto": tgd.get("canal_defecto", ""),
        "auto": bool(tgd.get("auto", True)),
    }


def canal_para(perfil_id: str, perfil_nombre: str = "", datos: dict | None = None) -> tuple[str, int] | None:
    """Canal de TirsoDrive para un canal de video: por nombre parecido, si no el de por defecto."""
    datos = leer_config() if datos is None else datos
    if not datos:
        return None
    canales = datos["channels"]
    buscados = {perfil_id.lower(), perfil_nombre.lower(),
                perfil_nombre.lower().replace("canal de ", "").strip()}
    for nombre, chat_id in canales.items():
        if nombre.lower() in buscados:
            return nombre, int(chat_id)
    defecto = datos.get("tgd", {}).get("canal_defecto") or next(iter(canales))
    return defecto, int(canales[defecto])


# ---------------------------------------------------------------------------
# Texto del mensaje (pie de foto)
# ---------------------------------------------------------------------------

def _enc(texto: str) -> str:
    return urllib.parse.quote(texto, safe="")


def nombre_archivo(titulo: str) -> str:
    limpio = re.sub(r'[\\/:*?"<>|\n\r\t]+', " ", titulo).strip().strip(".")
    return (limpio[:90] or "video") + ".mp4"


def armar_texto(info: dict) -> str:
    """Pie de foto: lo que ve una persona + la línea de etiquetas de TirsoDrive."""
    etiquetas = {
        "mtime": str(int(info.get("mtime") or time.time())),
        "src": "tgd",
        "name": _enc(nombre_archivo(info.get("titulo", ""))),
        "tgd": "1",
        "canal": _enc(info.get("canal", "")),
        "tema": _enc(info.get("tema", "")),
        "voz": "real" if info.get("voz_real") else "ia",
        "estado": info.get("estado", "listo"),
        "t": _enc(info.get("titulo", "")),
    }
    if info.get("link"):
        etiquetas["link"] = _enc(info["link"])
    linea = PREFIJO_ETIQUETAS + " " + " ".join(f"{k}={v}" for k, v in etiquetas.items())
    titulo = info.get("titulo", "").strip()
    descripcion = info.get("descripcion", "").strip()
    espacio = LIMITE_TEXTO - len(linea) - len(titulo) - 4
    if espacio < 0:  # título enorme: solo etiquetas
        return linea[:LIMITE_TEXTO]
    if len(descripcion) > espacio:
        # Recorta el texto pero conserva los hashtags del final.
        hashtags = " ".join(w for w in descripcion.split() if w.startswith("#"))
        cuerpo = descripcion[: max(0, espacio - len(hashtags) - 3)].rstrip()
        descripcion = (cuerpo + "…\n" + hashtags).strip()[:espacio]
    partes = [p for p in (titulo, descripcion) if p]
    return "\n\n".join(partes + [linea])


def leer_texto(texto: str) -> dict | None:
    """Convierte el pie de foto en datos. Devuelve None si no es un video de este programa."""
    texto = texto or ""
    etiquetas = {}
    for palabra in texto.split():
        if "=" in palabra:
            clave, _, valor = palabra.partition("=")
            etiquetas[clave] = urllib.parse.unquote(valor)
    if etiquetas.get("tgd") != "1":
        return None
    lineas = texto.split("\n")
    humanas = [linea for linea in lineas if PREFIJO_ETIQUETAS not in linea]
    bloque = "\n".join(humanas).strip()
    titulo = etiquetas.get("t") or (bloque.split("\n", 1)[0] if bloque else "")
    descripcion = bloque[len(titulo):].strip() if bloque.startswith(titulo) else bloque
    if "\n" not in texto:  # TirsoDrive reescribió el texto en una sola línea
        descripcion = texto.split(PREFIJO_ETIQUETAS)[0].replace(titulo, "", 1).strip()
    return {
        "titulo": titulo, "descripcion": descripcion,
        "hashtags": [w for w in descripcion.split() if w.startswith("#")],
        "canal": etiquetas.get("canal", ""), "tema": etiquetas.get("tema", ""),
        "estado": etiquetas.get("estado", "listo"), "link": etiquetas.get("link", ""),
        "voz_real": etiquetas.get("voz") == "real",
        "mtime": int(etiquetas["mtime"]) if etiquetas.get("mtime", "").isdigit() else 0,
    }


def cambiar_etiquetas(texto: str, cambios: dict) -> str:
    datos = leer_texto(texto) or {}
    datos.update(cambios)
    return armar_texto(datos)


# ---------------------------------------------------------------------------
# Telegram (Telethon, sesión del bot en memoria)
# ---------------------------------------------------------------------------

class TirsoDrive:
    """Operaciones asíncronas con el bot del programa."""

    def __init__(self, datos: dict | None = None, fabrica=None):
        self.datos = datos or leer_config()
        if not self.datos:
            raise ValueError("sin_conexion")
        self._fabrica = fabrica
        self.cliente = None

    async def conectar(self):
        if self.cliente is not None:
            return self.cliente
        if self._fabrica:
            self.cliente = self._fabrica(self.datos)
        else:
            from telethon import TelegramClient
            from telethon.sessions import StringSession

            self.cliente = TelegramClient(StringSession(self.datos.get("tgd", {}).get("sesion", "")),
                                          int(self.datos["api_id"]), self.datos["api_hash"])
        await self.cliente.start(bot_token=self.datos["bot_token"])
        sesion = self.cliente.session.save() if hasattr(self.cliente.session, "save") else ""
        if sesion and sesion != self.datos.get("tgd", {}).get("sesion"):
            try:
                ajustar({"sesion": sesion})
            except ValueError:
                pass
        return self.cliente

    async def cerrar(self):
        if self.cliente is not None:
            await self.cliente.disconnect()
            self.cliente = None

    async def probar(self) -> dict:
        cliente = await self.conectar()
        yo = await cliente.get_me()
        canales = {}
        for nombre, chat_id in self.datos["channels"].items():
            try:
                entidad = await cliente.get_entity(int(chat_id))
                canales[nombre] = getattr(entidad, "title", nombre)
            except Exception as exc:
                canales[nombre] = f"ERROR: {exc}"
        return {"bot": getattr(yo, "username", ""), "canales": canales}

    async def subir(self, video: Path, texto: str, chat_id: int, progreso=None) -> int:
        cliente = await self.conectar()
        miniatura = video.with_name("miniatura.jpg")
        nombre = urllib.parse.unquote(re.search(r"name=(\S+)", texto).group(1))
        mensaje = await cliente.send_file(
            int(chat_id), str(video), caption=texto, supports_streaming=True,
            thumb=str(miniatura) if miniatura.is_file() else None,
            attributes=atributos_video(video, nombre), progress_callback=progreso,
        )
        return int(mensaje.id)

    async def editar(self, chat_id: int, mensaje_id: int, texto: str) -> None:
        cliente = await self.conectar()
        await cliente.edit_message(int(chat_id), int(mensaje_id), text=texto)

    async def mensajes(self, chat_id: int, ids: list[int]) -> list:
        cliente = await self.conectar()
        resultado = await cliente.get_messages(int(chat_id), ids=ids)
        return [m for m in (resultado or []) if m is not None]

    async def descargar(self, chat_id: int, mensaje_id: int, destino: Path, miniatura: bool = False) -> Path | None:
        cliente = await self.conectar()
        [mensaje] = (await cliente.get_messages(int(chat_id), ids=[int(mensaje_id)])) or [None]
        if mensaje is None:
            return None
        destino.parent.mkdir(parents=True, exist_ok=True)
        temporal = destino.with_suffix(destino.suffix + ".part")
        ruta = await cliente.download_media(mensaje, file=str(temporal), thumb=-1 if miniatura else None)
        if not ruta:
            return None
        Path(ruta).replace(destino)
        return destino


def datos_video(video: Path) -> dict:
    """Duración y tamaño del video (sin ffprobe, con imageio-ffmpeg)."""
    try:
        import imageio_ffmpeg

        lector = imageio_ffmpeg.read_frames(str(video))
        meta = next(lector)
        lector.close()
        ancho, alto = meta.get("size") or (1080, 1920)
        return {"duracion": float(meta.get("duration") or 0), "ancho": int(ancho), "alto": int(alto)}
    except Exception:
        return {"duracion": 0.0, "ancho": 1080, "alto": 1920}


def atributos_video(video: Path, nombre: str) -> list:
    from telethon.tl.types import DocumentAttributeFilename, DocumentAttributeVideo

    datos = datos_video(video)
    return [DocumentAttributeVideo(duration=datos["duracion"], w=datos["ancho"], h=datos["alto"],
                                   supports_streaming=True),
            DocumentAttributeFilename(nombre)]


def ejecutar(corutina_fabrica, datos: dict | None = None, fabrica=None):
    """Para scripts: abre la conexión, ejecuta y cierra."""
    async def correr():
        drive = TirsoDrive(datos, fabrica)
        try:
            return await corutina_fabrica(drive)
        finally:
            await drive.cerrar()

    return asyncio.run(correr())


class Puente:
    """Para el panel: un bucle asyncio propio en un hilo, con una conexión reutilizable."""

    def __init__(self, fabrica=None):
        self._fabrica = fabrica
        self._bucle = asyncio.new_event_loop()
        self._hilo = threading.Thread(target=self._bucle.run_forever, daemon=True)
        self._hilo.start()
        self._drive: TirsoDrive | None = None
        self._clave = None
        self.lock = threading.Lock()

    def _obtener(self) -> TirsoDrive:
        datos = leer_config()
        clave = (datos.get("bot_token"), json.dumps(datos.get("channels"), sort_keys=True))
        if self._drive is None or clave != self._clave:
            if self._drive is not None:
                self.correr(lambda d: d.cerrar(), usar=self._drive)
            self._drive = TirsoDrive(datos, self._fabrica)
            self._clave = clave
        return self._drive

    def correr(self, funcion, usar: TirsoDrive | None = None, tiempo: float = 600):
        drive = usar or self._obtener()
        futuro = asyncio.run_coroutine_threadsafe(funcion(drive), self._bucle)
        return futuro.result(tiempo)


# ---------------------------------------------------------------------------
# Biblioteca: índice local de los videos de todos los canales del programa
# ---------------------------------------------------------------------------

def leer_indice() -> dict:
    try:
        return json.loads(archivo_indice().read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {"canales": {}}


def _entrada(nombre_canal: str, chat_id: int, mensaje) -> dict | None:
    texto = getattr(mensaje, "message", None) or getattr(mensaje, "text", None) or ""
    datos = leer_texto(texto)
    if datos is None or getattr(mensaje, "file", None) is None:
        return None
    archivo = mensaje.file
    fecha = getattr(mensaje, "date", None)
    return {
        **datos, "chat_id": int(chat_id), "mensaje_id": int(mensaje.id), "canal_td": nombre_canal,
        "tamano": int(getattr(archivo, "size", 0) or 0), "duracion": float(getattr(archivo, "duration", 0) or 0),
        "fecha": fecha.isoformat() if isinstance(fecha, datetime) else str(fecha or ""),
        "texto": texto,
    }


async def sincronizar(drive: TirsoDrive, indice: dict | None = None) -> dict:
    """Trae los mensajes nuevos (por número) y actualiza los conocidos.

    Un bot no puede leer el historial de un canal, pero sí pedir mensajes por
    número. Se avanza en lotes desde el último conocido hasta encontrar cinco
    lotes vacíos seguidos.
    """
    indice = indice or leer_indice()
    for nombre, chat_id in drive.datos["channels"].items():
        estado = indice["canales"].setdefault(str(chat_id), {"nombre": nombre, "ultimo": 0, "videos": {}})
        estado["nombre"] = nombre
        # 1) Revisa los conocidos (pudieron editarse o borrarse).
        conocidos = sorted(int(i) for i in estado["videos"])
        vigentes = {}
        for inicio in range(0, len(conocidos), TAMANO_LOTE):
            lote = conocidos[inicio:inicio + TAMANO_LOTE]
            for mensaje in await drive.mensajes(chat_id, lote):
                entrada = _entrada(nombre, chat_id, mensaje)
                if entrada:
                    vigentes[str(mensaje.id)] = entrada
        # 2) Busca nuevos.
        siguiente, vacios = estado["ultimo"] + 1, 0
        while vacios < VACIOS_PARA_PARAR:
            lote = list(range(siguiente, siguiente + TAMANO_LOTE))
            encontrados = await drive.mensajes(chat_id, lote)
            reales = [m for m in encontrados if getattr(m, "id", None) and not _vacio(m)]
            if not reales:
                vacios += 1
            else:
                vacios = 0
                estado["ultimo"] = max(estado["ultimo"], max(int(m.id) for m in reales))
                for mensaje in reales:
                    entrada = _entrada(nombre, chat_id, mensaje)
                    if entrada:
                        vigentes[str(mensaje.id)] = entrada
            siguiente += TAMANO_LOTE
        estado["videos"] = vigentes
    # Canales que ya no están en la conexión.
    activos = {str(v) for v in drive.datos["channels"].values()}
    indice["canales"] = {k: v for k, v in indice["canales"].items() if k in activos}
    indice["actualizado"] = datetime.now().isoformat(timespec="seconds")
    _escribir(archivo_indice(), indice)
    return indice


def _vacio(mensaje) -> bool:
    return type(mensaje).__name__ == "MessageEmpty"


def lista_biblioteca(indice: dict | None = None) -> list[dict]:
    indice = indice or leer_indice()
    videos = [v for canal in indice.get("canales", {}).values() for v in canal.get("videos", {}).values()]
    return sorted(videos, key=lambda v: (v.get("fecha", ""), v["mensaje_id"]), reverse=True)


def registrar_en_indice(chat_id: int, nombre: str, mensaje_id: int, info: dict, tamano: int) -> None:
    indice = leer_indice()
    estado = indice["canales"].setdefault(str(chat_id), {"nombre": nombre, "ultimo": 0, "videos": {}})
    anterior = estado["videos"].get(str(mensaje_id), {})
    texto = armar_texto(info)
    estado["videos"][str(mensaje_id)] = {
        **leer_texto(texto), "chat_id": int(chat_id), "mensaje_id": int(mensaje_id),
        "canal_td": nombre or anterior.get("canal_td", ""), "tamano": tamano or anterior.get("tamano", 0),
        "duracion": anterior.get("duracion", 0),
        "fecha": anterior.get("fecha") or datetime.now().astimezone().isoformat(timespec="seconds"),
        "texto": texto,
    }
    _escribir(archivo_indice(), indice)


# ---------------------------------------------------------------------------
# Usado por el generador (proceso aparte) y por el panel
# ---------------------------------------------------------------------------

def info_de_paquete(carpeta_paquete: Path, perfil) -> dict:
    info = json.loads((carpeta_paquete / "info.json").read_text(encoding="utf-8"))
    leer = lambda n: (carpeta_paquete / n).read_text(encoding="utf-8") if (carpeta_paquete / n).is_file() else ""  # noqa: E731
    return {
        "titulo": leer("titulo.txt") or info.get("titulo", ""), "descripcion": leer("descripcion.txt"),
        "canal": perfil.id, "tema": info.get("tema", ""), "voz_real": info.get("voz_real", False),
        "estado": "publicado" if info.get("estado") == "publicado" else "listo",
        "link": info.get("link", ""), "mtime": int(os.path.getmtime(carpeta_paquete / "video.mp4")),
    }


async def subir_paquete(drive: TirsoDrive, carpeta_paquete: Path, perfil, progreso=None) -> dict:
    destino = canal_para(perfil.id, perfil.nombre, drive.datos)
    nombre, chat_id = destino
    info = info_de_paquete(carpeta_paquete, perfil)
    texto = armar_texto(info)
    video = carpeta_paquete / "video.mp4"
    mensaje_id = await drive.subir(video, texto, chat_id, progreso)
    datos = json.loads((carpeta_paquete / "info.json").read_text(encoding="utf-8"))
    datos["tirsodrive"] = {"chat_id": chat_id, "mensaje_id": mensaje_id, "canal": nombre,
                           "subido": datetime.now().isoformat(timespec="seconds")}
    (carpeta_paquete / "info.json").write_text(json.dumps(datos, ensure_ascii=False, indent=2), encoding="utf-8")
    registrar_en_indice(chat_id, nombre, mensaje_id, info, video.stat().st_size)
    return datos["tirsodrive"]


def guardar_miniatura(video: Path) -> None:
    """Fotograma del segundo 1 como miniatura (para Telegram y la biblioteca)."""
    import shutil
    import subprocess

    ffmpeg = shutil.which("ffmpeg") or os.environ.get("IMAGEIO_FFMPEG_EXE")
    if not ffmpeg:
        try:
            import imageio_ffmpeg

            ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
        except Exception:
            return
    subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-ss", "1", "-i", str(video), "-frames:v", "1",
                    "-vf", "scale=-2:320", str(video.with_name("miniatura.jpg"))],
                   capture_output=True, creationflags=0x08000000 if os.name == "nt" else 0)
