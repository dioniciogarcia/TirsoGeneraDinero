"""Panel web de TirsoGeneraDinero (FastAPI + página estática, sin compilación).

Se abre con PANEL.bat (solo en esta PC) o PANEL_CELULAR.bat (también desde el
celular en el mismo Wi-Fi, protegido con un PIN).
"""

from __future__ import annotations

import io
import json
import os
import secrets
import shutil
import subprocess
import sys
import threading
import time
import tomllib
from collections import deque
from datetime import datetime
from pathlib import Path

import requests
from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from tirso import actualizar, configurar, generar, perfiles, programador, publicar, tirsodrive
from tirso.perfiles import PerfilInvalido

ESTATICOS = Path(__file__).resolve().parent / "static"
PAGINA_FALTAN_ARCHIVOS = """<!doctype html><meta charset="utf-8"><title>TirsoGeneraDinero</title>
<body style="font-family:Segoe UI,sans-serif;background:#0E1116;color:#E8EAED;padding:48px;max-width:640px">
<h2>Faltan archivos del programa</h2>
<p>La carpeta desde donde se abrió TirsoGeneraDinero ya no existe o está incompleta.
Suele pasar al abrir el .exe directamente desde dentro del ZIP.</p>
<ol><li>Cierra esta ventana.</li><li>Clic derecho en el ZIP → <b>Extraer todo…</b></li>
<li>Abre <b>TirsoGeneraDinero.exe</b> desde la carpeta extraída.</li></ol></body>"""
NOMBRE_TAREA = "TirsoGeneraDinero"
TAREA_PUBLICAR = "TirsoGeneraDinero Publicar"
URL_REPO = "https://github.com/dioniciogarcia/TirsoGeneraDinero"
EXT_DIRECTAS = {".mp3", ".wav", ".m4a"}
LIMITE_AUDIO = 60 * 1024 * 1024
MARCAS = ("→", "✓", "✗", "⚠", "…", "•")


# ---------------------------------------------------------------------------
# Trabajos en segundo plano (un solo trabajo a la vez)
# ---------------------------------------------------------------------------

class Trabajos:
    def __init__(self):
        self.lock = threading.Lock()
        self.actual: dict | None = None
        self.proceso: subprocess.Popen | None = None

    def ocupado(self) -> bool:
        return bool(self.actual and self.actual["estado"] == "corriendo")

    def iniciar(self, tipo: str, argumentos: list[str], descripcion: str, estimado: float = 0,
                modulo: str = "tirso.generar") -> dict:
        with self.lock:
            if self.ocupado():
                raise HTTPException(409, "ocupado")
            entorno = {**os.environ, "PYTHONUNBUFFERED": "1", "PYTHONUTF8": "1",
                       "PYTHONPATH": str(perfiles.RAIZ_PROYECTO)}
            self.proceso = subprocess.Popen(
                [sys.executable, "-m", modulo, *argumentos],
                cwd=perfiles.RAIZ_PROYECTO, env=entorno,
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                text=True, encoding="utf-8", errors="replace",
            )
            self.actual = {
                "id": secrets.token_hex(4), "tipo": tipo, "descripcion": descripcion,
                "estado": "corriendo", "inicio": time.time(), "fin": None,
                "lineas": deque(maxlen=400), "codigo": None, "estimado": round(estimado),
            }
            threading.Thread(target=self._leer, args=(self.proceso, self.actual),
                             daemon=True).start()
            return self.resumen()

    def _leer(self, proceso: subprocess.Popen, trabajo: dict) -> None:
        for linea in proceso.stdout:
            linea = linea.rstrip()
            # Solo mostramos los mensajes del generador, no el registro técnico.
            if linea.strip()[:1] in MARCAS or linea.startswith("Listo"):
                trabajo["lineas"].append(linea.strip())
        codigo = proceso.wait()
        trabajo.update(codigo=codigo, fin=time.time(),
                       estado="terminado" if codigo == 0 else "error")

    def cancelar(self) -> None:
        if self.ocupado() and self.proceso:
            self.proceso.terminate()

    def resumen(self) -> dict | None:
        if not self.actual:
            return None
        datos = {k: v for k, v in self.actual.items() if k != "lineas"}
        datos["lineas"] = list(self.actual["lineas"])[-60:]
        datos["transcurrido"] = round((self.actual["fin"] or time.time()) - self.actual["inicio"])
        return datos


TRABAJOS = Trabajos()
ACTUALIZADOR = actualizar.Actualizador()
_PUENTE: tirsodrive.Puente | None = None


def puente() -> tirsodrive.Puente:
    global _PUENTE
    if _PUENTE is None:
        _PUENTE = tirsodrive.Puente()
    return _PUENTE


def con_tirsodrive(funcion, tiempo: float = 600):
    if not tirsodrive.leer_config():
        raise HTTPException(400, "tirsodrive_sin_conexion")
    try:
        with puente().lock:
            return puente().correr(funcion, tiempo=tiempo)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, f"tirsodrive: {exc}") from exc
PUERTO = 8600
MODO_VENTANA = False


# ---------------------------------------------------------------------------
# Preferencias del panel (acceso desde el celular)
# ---------------------------------------------------------------------------

def archivo_preferencias() -> Path:
    return (perfiles.CARPETA_DATOS or perfiles.RAIZ_PROYECTO) / "panel.json"


def leer_preferencias() -> dict:
    try:
        return json.loads(archivo_preferencias().read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def guardar_preferencias(cambios: dict) -> dict:
    datos = {**leer_preferencias(), **cambios}
    if not datos.get("pin"):
        datos["pin"] = f"{secrets.randbelow(10**6):06d}"
    archivo_preferencias().parent.mkdir(parents=True, exist_ok=True)
    archivo_preferencias().write_text(json.dumps(datos, indent=2), encoding="utf-8")
    return datos


def es_local(request: Request) -> bool:
    from tirso.panel.remoto import viene_del_tunel

    if viene_del_tunel(request.headers):  # el túnel entra por 127.0.0.1, pero es alguien de afuera
        return False
    return (request.client.host if request.client else "") in ("127.0.0.1", "::1", "localhost", "testclient")


def ip_local() -> str:
    import socket

    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


def reiniciar_panel() -> None:
    """Versión instalada: vuelve a abrir el programa después de cerrarse."""
    exe = os.environ.get("TIRSO_EXE", "")
    if not exe or not es_windows():
        raise HTTPException(400, "reinicio_manual")
    subprocess.Popen(
        ["powershell", "-NoProfile", "-WindowStyle", "Hidden", "-Command",
         f"Wait-Process -Id {os.getpid()} -Timeout 60 -ErrorAction SilentlyContinue; "
         f"Start-Sleep -Seconds 1; Start-Process -FilePath '{exe}'"],
        creationflags=0x00000008 | 0x00000200 | 0x08000000, close_fds=True,
    )
    actualizar.cerrar_proceso(0.8)


# ---------------------------------------------------------------------------
# Lectura de la carpeta salida/
# ---------------------------------------------------------------------------

def _fecha(info: dict, carpeta: Path) -> str:
    if info.get("creado"):
        return info["creado"]
    try:
        return datetime.strptime(carpeta.name[:15], "%Y-%m-%d_%H%M").isoformat()
    except ValueError:
        return ""


def leer_paquetes(canal: str | None = None) -> list[dict]:
    resultado = []
    lista = [perfiles.buscar_perfil(canal)] if canal else perfiles.listar_perfiles(False)
    for perfil in lista:
        base = perfil.carpeta_salida
        if not base.is_dir():
            continue
        for carpeta in sorted((p for p in base.iterdir() if p.is_dir()), reverse=True):
            archivo = carpeta / "info.json"
            if not archivo.is_file():
                continue
            try:
                info = json.loads(archivo.read_text(encoding="utf-8"))
            except json.JSONDecodeError:
                continue

            def leer(nombre: str, carpeta: Path = carpeta) -> str:
                archivo_txt = carpeta / nombre
                return archivo_txt.read_text(encoding="utf-8") if archivo_txt.is_file() else ""

            voz = generar.buscar_voz(carpeta)
            resultado.append({
                "canal": perfil.id, "canal_nombre": perfil.nombre, "carpeta": carpeta.name,
                "tema": info.get("tema", ""), "estado": info.get("estado", ""),
                "creado": _fecha(info, carpeta), "guion": info.get("guion") or leer("guion.txt"),
                "titulo": leer("titulo.txt") or info.get("titulo", ""),
                "descripcion": leer("descripcion.txt"),
                "voz_real": info.get("voz_real", perfil.modo_voz == "grabacion"),
                "tiene_voz": bool(voz), "voz_archivo": voz.name if voz else "",
                "tiene_video": (carpeta / "video.mp4").is_file(),
                "link": info.get("link", ""), "publicado": info.get("publicado", ""),
                "tirsodrive": info.get("tirsodrive"),
                "publicar": generar.textos_por_red(carpeta, perfil.hashtags_fijos),
                "publicacion": info.get("publicacion") or {},
            })
    return resultado


def buscar_carpeta(canal: str, carpeta: str) -> Path:
    try:
        perfil = perfiles.buscar_perfil(canal)
    except PerfilInvalido as exc:
        raise HTTPException(404, str(exc)) from exc
    ruta = (perfil.carpeta_salida / carpeta).resolve()
    if ruta.parent != perfil.carpeta_salida.resolve() or not (ruta / "info.json").is_file():
        raise HTTPException(404, "carpeta no encontrada")
    return ruta


def perfil_a_dict(perfil: perfiles.Perfil, historial: dict | None = None) -> dict:
    historial = historial or generar.leer_historial(perfil)
    pendientes = generar.temas_pendientes(perfil, historial)
    musica = perfil.carpeta_musica
    canciones = sorted(p.name for p in musica.iterdir()
                       if p.suffix.lower() in perfiles.EXTENSIONES_MUSICA) if musica.is_dir() else []
    return {
        "id": perfil.id, "nombre": perfil.nombre, "nicho": perfil.nicho,
        "idioma": perfil.idioma, "activo": perfil.activo,
        "videos_por_dia": perfil.videos_por_dia, "modo_voz": perfil.modo_voz,
        "voz": perfil.voz, "velocidad_voz": perfil.velocidad_voz,
        "instrucciones_guion": perfil.instrucciones_guion, "parrafos": perfil.parrafos,
        "hashtags_fijos": perfil.hashtags_fijos, "firma": perfil.firma,
        "formato": perfil.formato, "transicion": perfil.transicion,
        "duracion_clip": perfil.duracion_clip, "duracion": perfil.duracion,
        "motor": perfil.motor, "estilo_visual": perfil.estilo_visual,
        "voz_proveedor": perfil.voz_proveedor, "voz_elevenlabs": perfil.voz_elevenlabs, "logo": bool(perfil.logo and (perfiles.CARPETA_LOGOS / perfil.logo).is_file()),
        "logo_palabras": perfil.logo_palabras,
        "subtitulos": perfil.subtitulos, "musica": perfil.musica,
        "canciones": canciones,
        "temas_pendientes": pendientes, "temas_total": len(generar.leer_temas(perfil)),
        "temas_usados": len(historial.get("temas_usados", [])),
        "publicar": publicar.ajustes_canal(perfil), "cuentas": publicar.estado_cuentas(perfil.id),
        "destinos": [clave for clave, _, _ in publicar.destinos(perfil)],
    }


# ---------------------------------------------------------------------------
# Configuración (config.toml)
# ---------------------------------------------------------------------------

def leer_config() -> dict:
    if not configurar.CONFIG.is_file():
        return {}
    try:
        return tomllib.loads(configurar.CONFIG.read_text(encoding="utf-8"))
    except tomllib.TOMLDecodeError:
        return {}


def guardar_config(cambios: list[tuple[str, str, object]]) -> None:
    if not configurar.CONFIG.is_file():
        configurar.CONFIG.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(configurar.EJEMPLO, configurar.CONFIG)
        cambios = [*configurar.AJUSTES_FIJOS, *cambios]
    texto = configurar.CONFIG.read_text(encoding="utf-8")
    for seccion, clave, valor in cambios:
        texto = configurar.poner_valor(texto, seccion, clave, valor)
    tomllib.loads(texto)
    configurar.CONFIG.write_text(texto, encoding="utf-8")


def estimaciones(canal: str = "", cantidad: int = 0, un_tema: bool = False) -> list[dict]:
    """Tiempo estimado por video y total para hoy, por canal (según lo medido en esta PC)."""
    from tirso import tiempos

    lista = [perfiles.buscar_perfil(canal)] if canal else [p for p in perfiles.listar_perfiles() if p.activo]
    salida = []
    for perfil in lista:
        estimado = tiempos.estimar(perfil)
        n = 1 if un_tema else (cantidad or perfil.videos_por_dia)
        if perfil.modo_voz == "grabacion":  # solo se escribe el guion; el video sale después con tu voz
            estimado = {**estimado, "por_video": 90 if perfil.viral else 25, "fuente": "guion"}
        salida.append({"canal": perfil.id, "nombre": perfil.nombre, "por_video": estimado["por_video"],
                       "fuente": estimado["fuente"], "videos": n, "total": estimado["por_video"] * n})
    return salida


def estado_estudio() -> dict:
    from tirso.estudio import render

    ok, motivo = render.disponible()
    return {"ok": ok, "motivo": motivo}


def ocultar(clave: str) -> str:
    clave = clave or ""
    return "" if not clave else ("•" * 8 + clave[-4:] if len(clave) > 6 else "••••")


def ejecutar_ia(*argumentos: str, tiempo: int = 120) -> dict:
    entorno = {**os.environ, "PYTHONUTF8": "1", "PYTHONPATH": str(perfiles.RAIZ_PROYECTO)}
    try:
        proceso = subprocess.run(
            [sys.executable, "-m", "tirso.ia", *argumentos], cwd=perfiles.RAIZ_PROYECTO,
            env=entorno, capture_output=True, text=True, encoding="utf-8",
            errors="replace", timeout=tiempo,
        )
    except subprocess.TimeoutExpired:
        return {"ok": False, "mensaje": "tiempo agotado"}
    for linea in reversed(proceso.stdout.strip().splitlines()):
        if linea.startswith("{"):
            try:
                return json.loads(linea)
            except json.JSONDecodeError:
                pass
    return {"ok": False, "mensaje": (proceso.stderr or "sin respuesta").strip()[-300:]}


def es_windows() -> bool:
    return os.name == "nt"


def pagina_simple(titulo: str, texto: str) -> str:
    import html

    return ("<!doctype html><meta charset='utf-8'><title>TirsoGeneraDinero</title>"
            "<body style='font-family:system-ui;background:#0f1420;color:#fff;display:grid;place-items:center;height:100vh'>"
            f"<div style='max-width:520px;text-align:center'><h1>{html.escape(titulo)}</h1><p>{html.escape(texto)}</p></div>")


def asegurar_tarea_publicar() -> None:
    """Tarea de Windows cada 15 minutos que publica lo programado (solo si algún canal publica solo)."""
    if not es_windows():
        return
    exe = os.environ.get("TIRSO_EXE")
    if publicar.hay_auto() and exe:
        subprocess.run(["schtasks", "/Create", "/F", "/SC", "MINUTE", "/MO", "15", "/TN", TAREA_PUBLICAR,
                        "/TR", f'"{exe}" --publicar'], capture_output=True, text=True, errors="replace")
    elif not publicar.hay_auto():
        subprocess.run(["schtasks", "/Delete", "/F", "/TN", TAREA_PUBLICAR], capture_output=True, text=True,
                       errors="replace")


def resumen_programador() -> dict:
    """Lo que el menú y el Inicio muestran del Programador."""
    try:
        config = programador.leer_config()
        siguientes = programador.proximas(config, cuantas=1)
        return {"activo": config["activo"], "generando": programador.generando(),
                "proxima": siguientes[0]["cuando"].isoformat(timespec="minutes") if siguientes else "",
                "proxima_cantidad": siguientes[0]["cantidad"] if siguientes else 0,
                "cuentas": len(programador.cuentas_elegidas(config))}
    except Exception:
        return {"activo": False, "generando": False, "proxima": "", "proxima_cantidad": 0, "cuentas": 0}


def datos_programador() -> dict:
    config = programador.leer_config()
    nombres = {p.id: p.nombre for p in perfiles.listar_perfiles(False)}
    return {
        "config": config,
        "canales": [{"id": p.id, "nombre": p.nombre, "activo": p.activo} for p in perfiles.listar_perfiles(False)],
        "cuentas": [{"clave": c, "red": r, "nombre": n, "canal": ca, "canal_nombre": nombres.get(ca, ca)}
                    for c, r, n, ca in publicar.todas_las_cuentas()],
        "proximas": [{"cuando": t["cuando"].isoformat(timespec="minutes"), "cantidad": t["cantidad"],
                      "canal": t["canal"], "canal_nombre": nombres.get(t["canal"], "")}
                     for t in programador.proximas(config, cuantas=6)],
        "historial": programador.historial(8),
        "resumen": programador.resumen(config),
        "generando": programador.generando(),
        "disponible": es_windows() and bool(os.environ.get("TIRSO_EXE")),
        "tarea_diaria": estado_programacion().get("activa", False),
    }


_CACHE_TAREA: dict = {"cuando": 0.0, "valor": None}


def estado_programacion(refrescar: bool = False) -> dict:
    """Consulta la tarea diaria antigua; se guarda 2 minutos para no llamar a schtasks en cada clic."""
    if not refrescar and _CACHE_TAREA["valor"] is not None and time.monotonic() - _CACHE_TAREA["cuando"] < 120:
        return _CACHE_TAREA["valor"]
    valor = _consultar_tarea()
    _CACHE_TAREA.update(cuando=time.monotonic(), valor=valor)
    return valor


def _consultar_tarea() -> dict:
    if not es_windows():
        return {"disponible": False, "activa": False, "hora": ""}
    proceso = subprocess.run(["schtasks", "/Query", "/TN", NOMBRE_TAREA, "/FO", "LIST", "/V"],
                             capture_output=True, text=True, errors="replace")
    if proceso.returncode != 0:
        return {"disponible": True, "activa": False, "hora": ""}
    hora = ""
    for linea in proceso.stdout.splitlines():
        if ":" in linea and any(k in linea.lower() for k in ("start time", "hora de inicio")):
            hora = linea.split(":", 1)[1].strip()[:5]
    return {"disponible": True, "activa": True, "hora": hora}


# ---------------------------------------------------------------------------
# Modelos de entrada
# ---------------------------------------------------------------------------

class PedidoGenerar(BaseModel):
    canal: str = ""
    cantidad: int = Field(0, ge=0, le=20)
    tema: str = ""
    publicar: bool = True


class PedidoAjustesPublicar(BaseModel):
    auto: bool | None = None
    redes: list[str] | None = None
    privacidad: str | None = Field(None, pattern="^(public|unlisted|private)$")
    aprobar: bool | None = None
    desde: str | None = Field(None, pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    hasta: str | None = Field(None, pattern="^([01]\\d|2[0-3]):[0-5]\\d$")


class PedidoTanda(BaseModel):
    id: str = Field("", max_length=20)
    hora: str = Field(..., pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    canal: str = ""
    cantidad: int = Field(1, ge=1, le=programador.MAX_VIDEOS_TANDA)


class PedidoProgramador(BaseModel):
    activo: bool = False
    modo: str = Field("cada", pattern="^(horas|cada)$")
    tandas: list[PedidoTanda] = Field(default_factory=list, max_length=programador.MAX_TANDAS)
    cada_horas: int = Field(5, ge=1, le=24)
    cada_inicio: str = Field("08:00", pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    cada_canal: str = ""
    cada_cantidad: int = Field(1, ge=1, le=programador.MAX_VIDEOS_TANDA)
    dias: list[int] = Field(default_factory=lambda: [0, 1, 2, 3, 4, 5, 6])
    todas_las_cuentas: bool = True
    cuentas: list[str] = Field(default_factory=list)
    subir: str = Field("al_terminar", pattern="^(al_terminar|repartir)$")
    aprobar: bool = False


class PedidoMeta(BaseModel):
    token: str = Field(..., min_length=10)
    pagina: str = ""


class PedidoPublicarVideo(BaseModel):
    modo: str = Field("cola", pattern="^(cola|ahora|quitar|aprobar)$")


class PedidoAbrir(BaseModel):
    que: str = Field("video", pattern="^(video|carpeta)$")


class PedidoIdeas(BaseModel):
    canal: str = ""


class PedidoQuitarIdea(BaseModel):
    tema: str


class PedidoCompletar(BaseModel):
    canal: str
    carpeta: str


class PedidoCanal(BaseModel):
    nombre: str
    nicho: str
    activo: bool = True
    videos_por_dia: int = 3
    modo_voz: str = "tts"
    voz: str = "es-BO-MarceloNeural-Male"
    velocidad_voz: float = 1.0
    instrucciones_guion: str = ""
    duracion: int = 60
    motor: str = Field("clasico", pattern="^(clasico|estudio|claude|masivo)$")
    estilo_visual: str = Field("2d", pattern="^(2d|3d)$")
    voz_proveedor: str = Field("edge", pattern="^(edge|elevenlabs)$")
    voz_elevenlabs: str = ""
    logo_palabras: list[str] = []
    hashtags_fijos: list[str] = []
    firma: str = ""
    subtitulos: dict = {}
    musica: dict = {}


class PedidoNuevoCanal(BaseModel):
    id: str = Field(pattern=r"^[a-z0-9][a-z0-9_-]{1,39}$")
    nombre: str
    nicho: str


class PedidoTemas(BaseModel):
    temas: list[str]


class PedidoPublicado(BaseModel):
    link: str = ""


class PedidoClaude(BaseModel):
    modelo: str | None = Field(None, pattern="^(|opus|sonnet|fable)$")
    revisiones: int | None = Field(None, ge=0, le=3)
    respaldo: bool | None = None
    director: bool | None = None


class PedidoClaves(BaseModel):
    groq: str | None = None
    pexels: str | None = None
    pixabay: str | None = None
    telegram_token: str | None = None
    proveedor_imagenes: str | None = Field(None, pattern="^(pollinations|cloudflare)$")
    youtube_clave: str | None = None
    elevenlabs_clave: str | None = None
    youtube_cliente_id: str | None = None
    youtube_cliente_secreto: str | None = None
    meta_app_id: str | None = None
    meta_app_secreto: str | None = None
    cloudflare_cuenta: str | None = None
    cloudflare_token: str | None = None
    pollinations_clave: str | None = None


class PedidoTirsoDrive(BaseModel):
    auto: bool | None = None
    canal_defecto: str | None = None


class PedidoCelular(BaseModel):
    activo: bool


class PedidoProgramacion(BaseModel):
    activa: bool
    hora: str = Field("07:30", pattern=r"^\d{2}:\d{2}$")


# ---------------------------------------------------------------------------
# Aplicación
# ---------------------------------------------------------------------------

def crear_app(pin: str = "") -> FastAPI:
    perfiles.preparar_datos()
    app = FastAPI(title="TirsoGeneraDinero", docs_url=None, redoc_url=None)

    from tirso.panel.remoto import TUNEL, viene_del_tunel

    @app.middleware("http")
    async def proteger_con_pin(request: Request, siguiente):
        local = es_local(request)
        libre = request.url.path in ("/pin", "/estilos.css", "/favicon.svg")
        if viene_del_tunel(request.headers):
            galleta = request.cookies.get("tirso_remoto", "")
            if not libre and (not TUNEL.pin or not secrets.compare_digest(galleta, TUNEL.pin)):
                if request.url.path.startswith("/api/"):
                    return JSONResponse({"detail": "pin"}, status_code=401)
                return RedirectResponse("/pin")
            return await siguiente(request)
        if pin and not local and not libre and request.cookies.get("tirso_pin") != pin:
            if request.url.path.startswith("/api/"):
                return JSONResponse({"detail": "pin"}, status_code=401)
            return RedirectResponse("/pin")
        return await siguiente(request)

    @app.get("/pin", response_class=HTMLResponse)
    def pagina_pin():
        return (ESTATICOS / "pin.html").read_text(encoding="utf-8")

    @app.post("/pin")
    async def validar_pin(request: Request):
        formulario = await request.form()
        if viene_del_tunel(request.headers):
            quien = request.headers.get("cf-connecting-ip", "?")
            if TUNEL.bloqueado(quien):
                return RedirectResponse("/pin?error=bloqueado", status_code=303)
            if TUNEL.probar_pin(quien, str(formulario.get("pin", ""))):
                respuesta = RedirectResponse("/", status_code=303)
                respuesta.set_cookie("tirso_remoto", TUNEL.pin, httponly=True, secure=True, samesite="strict",
                                     max_age=60 * 60 * 12)
                return respuesta
            return RedirectResponse("/pin?error=1", status_code=303)
        if pin and secrets.compare_digest(str(formulario.get("pin", "")), pin):
            respuesta = RedirectResponse("/", status_code=303)
            respuesta.set_cookie("tirso_pin", pin, httponly=True, samesite="strict",
                                 max_age=60 * 60 * 24 * 30)
            return respuesta
        return RedirectResponse("/pin?error=1", status_code=303)

    # --- Estado general -----------------------------------------------------

    @app.get("/api/estado")
    def estado():
        paquetes = leer_paquetes()
        mes = datetime.now().strftime("%Y-%m")
        hoy = datetime.now().strftime("%Y-%m-%d")
        canales = []
        for perfil in perfiles.listar_perfiles(False):
            historial = generar.leer_historial(perfil)
            datos = perfil_a_dict(perfil, historial)
            canales.append({k: datos[k] for k in (
                "id", "nombre", "nicho", "activo", "modo_voz", "videos_por_dia",
                "temas_total", "temas_usados", "subtitulos", "motor")} |
                {"pendientes": len(datos["temas_pendientes"]), "publica_solo": datos["publicar"]["auto"],
                 "redes_publicar": datos["destinos"]})
        config = leer_config()
        app_cfg = config.get("app", {})
        return {
            "contadores": {
                "hoy": sum(1 for p in paquetes if p["creado"].startswith(hoy)),
                "grabar": sum(1 for p in paquetes if p["estado"] == generar.ESTADO_ESPERANDO_VOZ),
                "subir": sum(1 for p in paquetes if p["estado"] == generar.ESTADO_LISTO
                             and not (p.get("publicacion") or {}).get("redes")),
                "programados": sum(1 for p in paquetes if p["estado"] == generar.ESTADO_LISTO
                                   and (p.get("publicacion") or {}).get("redes")),
                "publicados_mes": sum(1 for p in paquetes if p["estado"] == generar.ESTADO_PUBLICADO
                                      and p["publicado"].startswith(mes)),
            },
            "canales": canales,
            "listo_para_generar": bool(app_cfg.get("groq_api_key")) and (
                bool((app_cfg.get("pexels_api_keys") or [""])[0]) or bool((app_cfg.get("pixabay_api_keys") or [""])[0])
                or any(c.get("motor") in ("estudio", "claude", "masivo") for c in canales if c.get("activo", True))),
            "trabajo": TRABAJOS.resumen(),
            "tirsodrive": tirsodrive.resumen_config(),
            "elevenlabs": bool(config.get("tirso", {}).get("elevenlabs_clave")),
            "programador": resumen_programador(),
        }

    # --- Trabajos -----------------------------------------------------------

    @app.post("/api/generar")
    def iniciar_generacion(pedido: PedidoGenerar):
        argumentos: list[str] = []
        if pedido.canal:
            perfiles.buscar_perfil(pedido.canal)
            argumentos += ["--canal", pedido.canal]
        if pedido.cantidad:
            argumentos += ["--cantidad", str(pedido.cantidad)]
        if pedido.tema:
            argumentos += ["--tema", pedido.tema]
        if not pedido.publicar:
            argumentos.append("--sin-publicar")
        total = sum(c["total"] for c in estimaciones(pedido.canal, pedido.cantidad, bool(pedido.tema)))
        return TRABAJOS.iniciar("generar", argumentos, pedido.canal or "todos", estimado=total)

    @app.get("/api/estimacion")
    def estimacion(canal: str = ""):
        lista = estimaciones(canal)
        return {"canales": lista, "total": sum(c["total"] for c in lista)}

    @app.get("/api/elevenlabs/voces")
    def voces_elevenlabs():
        from tirso.estudio import voz as voz_estudio

        clave = leer_config().get("tirso", {}).get("elevenlabs_clave", "")
        if not clave:
            return {"ok": False, "voces": [], "mensaje": "sin_clave"}
        try:
            return {"ok": True, "voces": voz_estudio.elevenlabs_voces(clave)}
        except Exception as exc:
            return {"ok": False, "voces": [], "mensaje": str(exc)}

    @app.get("/api/remoto")
    def ver_remoto(request: Request):
        if not es_local(request):
            raise HTTPException(403, "solo_pc")
        return TUNEL.estado(mostrar_pin=True)

    @app.post("/api/remoto")
    def cambiar_remoto(request: Request, pedido: PedidoCelular):
        if not es_local(request):
            raise HTTPException(403, "solo_pc")
        if pedido.activo:
            import atexit

            atexit.register(TUNEL.detener)
            return TUNEL.iniciar(PUERTO)
        return TUNEL.detener()

    @app.get("/api/ideas")
    def ver_ideas(canal: str = ""):
        from tirso.viral import estadisticas, ideas

        lista = perfiles.listar_perfiles(False)
        if canal:
            lista = [perfiles.buscar_perfil(canal)]
        por_canal = {}
        for perfil in lista:
            pendientes = set(generar.leer_temas(perfil))
            por_canal[perfil.id] = [{**i, "agregada": i.get("tema") in pendientes} for i in ideas.leer(perfil)]
        return {"ideas": por_canal, "mejores": estadisticas.mejores(canal, 15),
                "youtube": bool(leer_config().get("tirso", {}).get("youtube_clave"))}

    @app.post("/api/ideas/buscar")
    def buscar_ideas(pedido: PedidoIdeas):
        argumentos = ["--ideas"]
        if pedido.canal:
            perfiles.buscar_perfil(pedido.canal)
            argumentos += ["--canal", pedido.canal]
        return TRABAJOS.iniciar("ideas", argumentos, pedido.canal or "todos")

    @app.post("/api/ideas/estadisticas")
    def actualizar_estadisticas():
        return TRABAJOS.iniciar("estadisticas", ["--estadisticas"], "estadísticas")

    @app.delete("/api/ideas/{canal}")
    def descartar_idea(canal: str, pedido: PedidoQuitarIdea):
        from tirso.viral import ideas

        perfil = perfiles.buscar_perfil(canal)
        ideas.guardar(perfil, [i for i in ideas.leer(perfil) if i.get("tema") != pedido.tema])
        return {"ok": True}

    @app.post("/api/canales/voz-ia")
    def canales_a_voz_ia():
        """Pasa los canales activos que esperan tu voz grabada a voz IA (ElevenLabs si hay clave)."""
        import dataclasses

        clave = leer_config().get("tirso", {}).get("elevenlabs_clave", "")
        cambiados = []
        for perfil in perfiles.listar_perfiles():
            if perfil.modo_voz != "grabacion":
                continue
            nuevo = dataclasses.replace(perfil, modo_voz="tts", voz_proveedor="elevenlabs" if clave else perfil.voz_proveedor)
            perfiles.guardar_perfil(nuevo)
            cambiados.append(perfil.nombre)
        return {"cambiados": cambiados, "elevenlabs": bool(clave)}

    @app.post("/api/completar-ia")
    def completar_con_voz_ia():
        """Termina con voz IA los guiones que esperaban tu grabación."""
        return TRABAJOS.iniciar("completar", ["--completar", "--voz-ia"], "todos")

    @app.post("/api/completar")
    def iniciar_completar(pedido: PedidoCompletar):
        carpeta = buscar_carpeta(pedido.canal, pedido.carpeta)
        if not generar.buscar_voz(carpeta):
            raise HTTPException(400, "falta_voz")
        return TRABAJOS.iniciar("completar", ["--completar", "--canal", pedido.canal,
                                             "--carpeta", carpeta.name], pedido.carpeta)

    @app.get("/api/trabajo")
    def trabajo():
        return TRABAJOS.resumen()

    @app.post("/api/trabajo/cancelar")
    def cancelar():
        TRABAJOS.cancelar()
        return {"ok": True}

    # --- Publicación automática ----------------------------------------------

    def redireccion_youtube(request: Request) -> str:
        return f"http://127.0.0.1:{request.url.port or PUERTO}/api/publicar/youtube/volver"

    @app.put("/api/publicar/{canal}")
    def ajustes_publicar(canal: str, pedido: PedidoAjustesPublicar):
        perfil = perfiles.buscar_perfil(canal)
        datos = publicar.ajustes_canal(perfil)
        for campo, valor in pedido.model_dump(exclude_none=True).items():
            datos[campo] = [r for r in valor if r in publicar.REDES] if campo == "redes" else valor
        perfil.publicar = datos
        perfiles.guardar_perfil(perfil)
        asegurar_tarea_publicar()
        return perfil_a_dict(perfiles.buscar_perfil(canal))

    @app.get("/api/publicar/{canal}/youtube")
    def conectar_youtube(canal: str, request: Request):
        perfiles.buscar_perfil(canal)
        if not es_local(request):
            raise HTTPException(403, "conecta YouTube desde la PC")
        try:
            return {"url": publicar.url_youtube(canal, redireccion_youtube(request))}
        except publicar.ErrorPublicar as exc:
            raise HTTPException(400, str(exc)) from exc

    @app.get("/api/publicar/youtube/volver", response_class=HTMLResponse)
    def volver_youtube(request: Request, code: str = "", state: str = "", error: str = ""):
        if error or not code:
            return HTMLResponse(pagina_simple("No se conectó YouTube", f"Google respondió: {error or 'sin código'}. "
                                              "Cierra esta ventana e inténtalo otra vez."))
        try:
            cuenta = publicar.conectar_youtube(state, code, redireccion_youtube(request))
        except publicar.ErrorPublicar as exc:
            return HTMLResponse(pagina_simple("No se conectó YouTube", str(exc)))
        return HTMLResponse(pagina_simple("✅ YouTube conectado", f"Canal: {cuenta['canal_titulo']}. Ya puedes cerrar "
                                          "esta ventana y volver al programa."))

    @app.post("/api/publicar/{canal}/meta")
    def conectar_meta(canal: str, pedido: PedidoMeta):
        perfiles.buscar_perfil(canal)
        try:
            return publicar.conectar_meta(canal, pedido.token, pedido.pagina)
        except publicar.ErrorPublicar as exc:
            raise HTTPException(400, str(exc)) from exc

    @app.delete("/api/publicar/{canal}/{red}/{cuenta}")
    def desconectar(canal: str, red: str, cuenta: str):
        perfiles.buscar_perfil(canal)
        publicar.desconectar(canal, red, cuenta)
        return publicar.estado_cuentas(canal)

    @app.post("/api/paquetes/{canal}/{carpeta}/publicar")
    def publicar_video(canal: str, carpeta: str, pedido: PedidoPublicarVideo):
        ruta = buscar_carpeta(canal, carpeta)
        perfil = perfiles.buscar_perfil(canal)
        if pedido.modo == "quitar":
            publicar.quitar_de_cola(ruta)
            return {"ok": True}
        if not publicar.destinos(perfil):
            raise HTTPException(400, "conecta al menos una cuenta y marca su red en el canal")
        if pedido.modo == "aprobar":
            info = generar.leer_info(ruta)
            if not (info.get("publicacion") or {}).get("redes"):
                publicar.programar(perfil, ruta, aprobado=True)
            else:
                info["publicacion"]["aprobado"] = True
                generar.guardar_info(ruta, info)
            return {"ok": True, "publicacion": generar.leer_info(ruta)["publicacion"]}
        pub = publicar.programar(perfil, ruta, inmediato=pedido.modo == "ahora", aprobado=True)
        if pedido.modo == "ahora":
            return TRABAJOS.iniciar("publicar", [], perfil.nombre, estimado=180, modulo="tirso.publicar")
        return {"ok": True, "publicacion": pub}

    @app.post("/api/paquetes/{canal}/{carpeta}/abrir")
    def abrir_video(canal: str, carpeta: str, pedido: PedidoAbrir, request: Request):
        ruta = buscar_carpeta(canal, carpeta)
        if not es_local(request):
            raise HTTPException(403, "solo desde la PC")
        video = ruta / "video.mp4"
        if es_windows():
            if pedido.que == "video" and video.is_file():
                os.startfile(str(video))  # noqa: S606 — abre el reproductor de Windows
            else:
                subprocess.Popen(["explorer", f"/select,{video}" if video.is_file() else str(ruta)])
        return {"ok": True}

    # --- Paquetes -----------------------------------------------------------

    @app.get("/api/paquetes")
    def paquetes(estado: str = ""):
        lista = leer_paquetes()
        return [p for p in lista if not estado or p["estado"] == estado]

    @app.get("/api/paquetes/{canal}/{carpeta}/video")
    def video(canal: str, carpeta: str):
        archivo = buscar_carpeta(canal, carpeta) / "video.mp4"
        if not archivo.is_file():
            raise HTTPException(404, "sin video")
        return FileResponse(archivo, media_type="video/mp4",
                            filename=f"{carpeta}.mp4", content_disposition_type="inline")

    @app.get("/api/paquetes/{canal}/{carpeta}/voz")
    def escuchar_voz(canal: str, carpeta: str):
        voz = generar.buscar_voz(buscar_carpeta(canal, carpeta))
        if not voz:
            raise HTTPException(404, "sin voz")
        return FileResponse(voz)

    @app.post("/api/paquetes/{canal}/{carpeta}/voz")
    async def subir_voz(canal: str, carpeta: str, archivo: UploadFile = File(...)):
        destino = buscar_carpeta(canal, carpeta)
        extension = Path(archivo.filename or "").suffix.lower() or ".webm"
        if not extension.replace(".", "").isalnum() or len(extension) > 6:
            raise HTTPException(400, "formato")
        datos = await archivo.read()
        if not datos or len(datos) > LIMITE_AUDIO:
            raise HTTPException(400, "tamano")
        temporal = destino / f"subida{extension}"
        temporal.write_bytes(datos)
        for viejo in destino.glob("voz.*"):
            viejo.unlink()
        try:
            if extension in EXT_DIRECTAS:
                temporal.rename(destino / f"voz{extension}")
            else:
                convertir_a_wav(temporal, destino / "voz.wav")
        finally:
            temporal.unlink(missing_ok=True)
        return {"ok": True, "archivo": generar.buscar_voz(destino).name}

    @app.post("/api/paquetes/{canal}/{carpeta}/publicado")
    def marcar_publicado(canal: str, carpeta: str, pedido: PedidoPublicado):
        ruta = buscar_carpeta(canal, carpeta)
        info = generar.leer_info(ruta)
        info.update(estado=generar.ESTADO_PUBLICADO, link=pedido.link.strip(),
                    publicado=datetime.now().isoformat(timespec="seconds"))
        generar.guardar_info(ruta, info)
        if pedido.link.strip():
            (ruta / "link.txt").write_text(pedido.link.strip(), encoding="utf-8")
        perfil = perfiles.buscar_perfil(canal)
        generar.registrar(perfil, info.get("tema", ""), ruta, generar.ESTADO_PUBLICADO)
        td = info.get("tirsodrive")
        if td and tirsodrive.leer_config():
            texto = tirsodrive.armar_texto(tirsodrive.info_de_paquete(ruta, perfil))
            try:
                con_tirsodrive(lambda d: d.editar(td["chat_id"], td["mensaje_id"], texto), tiempo=60)
                tirsodrive.registrar_en_indice(td["chat_id"], td.get("canal", ""), td["mensaje_id"],
                                               tirsodrive.info_de_paquete(ruta, perfil),
                                               (ruta / "video.mp4").stat().st_size)
            except HTTPException as exc:
                return {"ok": True, "tirsodrive": False, "mensaje": exc.detail}
        return {"ok": True}

    @app.post("/api/paquetes/{canal}/{carpeta}/tirsodrive")
    def subir_a_tirsodrive(canal: str, carpeta: str):
        ruta = buscar_carpeta(canal, carpeta)
        if not (ruta / "video.mp4").is_file():
            raise HTTPException(400, "sin video")
        perfil = perfiles.buscar_perfil(canal)
        if not (ruta / "miniatura.jpg").is_file():
            tirsodrive.guardar_miniatura(ruta / "video.mp4")
        return con_tirsodrive(lambda d: tirsodrive.subir_paquete(d, ruta, perfil))

    @app.get("/api/paquetes/{canal}/{carpeta}/miniatura")
    def miniatura_paquete(canal: str, carpeta: str):
        archivo = buscar_carpeta(canal, carpeta) / "miniatura.jpg"
        if not archivo.is_file():
            raise HTTPException(404, "sin miniatura")
        return FileResponse(archivo, media_type="image/jpeg")

    @app.post("/api/paquetes/{canal}/{carpeta}/telegram")
    def enviar_telegram(canal: str, carpeta: str):
        from tirso.telegram import Telegram

        ruta = buscar_carpeta(canal, carpeta)
        bot = Telegram.desde_config()
        if not bot:
            raise HTTPException(400, "telegram_no_configurado")
        bot.paquete(ruta)
        return {"ok": True}

    @app.delete("/api/paquetes/{canal}/{carpeta}")
    def descartar(canal: str, carpeta: str):
        ruta = buscar_carpeta(canal, carpeta)
        papelera = perfiles.CARPETA_SALIDA / "_descartados" / canal
        papelera.mkdir(parents=True, exist_ok=True)
        shutil.move(str(ruta), str(papelera / ruta.name))
        return {"ok": True}

    # --- Canales ------------------------------------------------------------

    @app.get("/api/canales")
    def canales():
        return [perfil_a_dict(p) for p in perfiles.listar_perfiles(False)]

    @app.put("/api/canales/{canal}")
    def guardar_canal(canal: str, pedido: PedidoCanal):
        try:
            perfil = perfiles.buscar_perfil(canal)
        except PerfilInvalido as exc:
            raise HTTPException(404, str(exc)) from exc
        for campo, valor in pedido.model_dump().items():
            if campo in ("subtitulos", "musica"):
                getattr(perfil, campo).update(valor)
            else:
                setattr(perfil, campo, valor)
        perfil.hashtags_fijos = [h.strip() for h in perfil.hashtags_fijos if h.strip()]
        perfil.logo_palabras = [p.strip() for p in perfil.logo_palabras if p.strip()]
        try:
            perfiles.guardar_perfil(perfil)
        except PerfilInvalido as exc:
            raise HTTPException(400, str(exc)) from exc
        return perfil_a_dict(perfiles.buscar_perfil(canal))

    @app.get("/api/canales/{canal}/logo")
    def ver_logo(canal: str):
        perfil = perfiles.buscar_perfil(canal)
        archivo = perfiles.CARPETA_LOGOS / perfil.logo if perfil.logo else None
        if not archivo or not archivo.is_file():
            raise HTTPException(404, "sin_logo")
        return FileResponse(archivo, media_type="image/png", headers={"Cache-Control": "no-store"})

    @app.post("/api/canales/{canal}/logo")
    async def subir_logo(canal: str, archivo: UploadFile = File(...)):
        from PIL import Image

        perfil = perfiles.buscar_perfil(canal)
        datos = await archivo.read()
        if len(datos) > 15 * 1024 * 1024:
            raise HTTPException(413, "muy_grande")
        try:
            imagen = Image.open(io.BytesIO(datos))
            imagen.load()
        except Exception as exc:
            raise HTTPException(400, "no_es_imagen") from exc
        imagen = imagen.convert("RGBA")
        imagen.thumbnail((1024, 1024))
        perfiles.CARPETA_LOGOS.mkdir(parents=True, exist_ok=True)
        nombre = f"{perfil.id}.png"
        imagen.save(perfiles.CARPETA_LOGOS / nombre, "PNG")
        perfil.logo = nombre
        perfiles.guardar_perfil(perfil)
        return perfil_a_dict(perfiles.buscar_perfil(canal))

    @app.delete("/api/canales/{canal}/logo")
    def quitar_logo(canal: str):
        perfil = perfiles.buscar_perfil(canal)
        if perfil.logo:
            (perfiles.CARPETA_LOGOS / perfil.logo).unlink(missing_ok=True)
        perfil.logo = ""
        perfiles.guardar_perfil(perfil)
        return perfil_a_dict(perfiles.buscar_perfil(canal))

    @app.post("/api/canales")
    def nuevo_canal(pedido: PedidoNuevoCanal):
        if (perfiles.CARPETA_CANALES / f"{pedido.id}.toml").exists():
            raise HTTPException(409, "existe")
        hay_eleven = bool(leer_config().get("tirso", {}).get("elevenlabs_clave", ""))
        perfil = perfiles.Perfil(id=pedido.id, nombre=pedido.nombre, nicho=pedido.nicho,
                                 modo_voz="tts", voz_proveedor="elevenlabs" if hay_eleven else "edge",
                                 subtitulos={"activados": True, "fuente": "BeVietnamPro-Bold.ttf",
                                             "tamano": 68, "color": "#FFFFFF",
                                             "color_borde": "#000000", "grosor_borde": 2.5,
                                             "posicion": "two_thirds_bottom",
                                             "modo": "word_by_word", "animacion": "pop_spring"},
                                 musica={"activada": True, "volumen": 0.15})
        try:
            perfiles.guardar_perfil(perfil)
        except PerfilInvalido as exc:
            raise HTTPException(400, str(exc)) from exc
        perfil.archivo_temas.parent.mkdir(parents=True, exist_ok=True)
        perfil.archivo_temas.touch()
        return perfil_a_dict(perfiles.buscar_perfil(pedido.id))

    @app.post("/api/canales/{canal}/temas")
    def agregar_temas(canal: str, pedido: PedidoTemas):
        perfil = perfiles.buscar_perfil(canal)
        nuevos = [t.strip().replace("\n", " ") for t in pedido.temas if t.strip()]
        actual = perfil.archivo_temas.read_text(encoding="utf-8") if perfil.archivo_temas.is_file() else ""
        if actual and not actual.endswith("\n"):
            actual += "\n"
        perfil.archivo_temas.write_text(actual + "".join(f"{t}\n" for t in nuevos), encoding="utf-8")
        return perfil_a_dict(perfil)

    @app.delete("/api/canales/{canal}/temas")
    def quitar_tema(canal: str, tema: str):
        perfil = perfiles.buscar_perfil(canal)
        if perfil.archivo_temas.is_file():
            lineas = perfil.archivo_temas.read_text(encoding="utf-8").splitlines()
            restantes = [x for x in lineas if x.strip() != tema.strip()]
            perfil.archivo_temas.write_text("\n".join(restantes) + "\n", encoding="utf-8")
        return perfil_a_dict(perfil)

    @app.post("/api/canales/{canal}/sugerir")
    def sugerir(canal: str, cantidad: int = 10):
        perfiles.buscar_perfil(canal)
        return ejecutar_ia("temas", "--canal", canal, "--cantidad", str(cantidad), tiempo=180)

    @app.post("/api/canales/{canal}/musica")
    async def subir_musica(canal: str, archivo: UploadFile = File(...)):
        perfil = perfiles.buscar_perfil(canal)
        nombre = Path(archivo.filename or "").name
        if Path(nombre).suffix.lower() not in perfiles.EXTENSIONES_MUSICA:
            raise HTTPException(400, "formato")
        perfil.carpeta_musica.mkdir(parents=True, exist_ok=True)
        (perfil.carpeta_musica / nombre).write_bytes(await archivo.read())
        return perfil_a_dict(perfil)

    @app.delete("/api/canales/{canal}/musica")
    def quitar_musica(canal: str, nombre: str):
        perfil = perfiles.buscar_perfil(canal)
        archivo = (perfil.carpeta_musica / Path(nombre).name)
        if archivo.is_file():
            archivo.unlink()
        return perfil_a_dict(perfil)

    # --- Ajustes ------------------------------------------------------------

    @app.get("/api/ajustes")
    def ajustes(request: Request):
        config = leer_config()
        preferencias = leer_preferencias()
        celular = {"activo": bool(preferencias.get("celular")), "en_uso": bool(pin),
                   "url": f"http://{ip_local()}:{PUERTO}"}
        if es_local(request) and preferencias.get("pin"):
            celular["pin"] = preferencias["pin"]
        app_cfg, tirso_cfg = config.get("app", {}), config.get("tirso", {})
        return {
            "groq": ocultar(app_cfg.get("groq_api_key", "")),
            "pexels": ocultar((app_cfg.get("pexels_api_keys") or [""])[0]),
            "pixabay": ocultar((app_cfg.get("pixabay_api_keys") or [""])[0]),
            "telegram": bool(tirso_cfg.get("telegram_token") and tirso_cfg.get("telegram_chat_id")),
            "telegram_token": ocultar(tirso_cfg.get("telegram_token", "")),
            "proveedor_imagenes": tirso_cfg.get("proveedor_imagenes", "pollinations"),
            "cloudflare_cuenta": tirso_cfg.get("cloudflare_cuenta", ""),
            "cloudflare_token": ocultar(tirso_cfg.get("cloudflare_token", "")),
            "pollinations_clave": ocultar(tirso_cfg.get("pollinations_clave", "")),
            "youtube_clave": ocultar(tirso_cfg.get("youtube_clave", "")),
            "elevenlabs_clave": ocultar(tirso_cfg.get("elevenlabs_clave", "")),
            "youtube_cliente_id": tirso_cfg.get("youtube_cliente_id", ""),
            "youtube_cliente_secreto": ocultar(tirso_cfg.get("youtube_cliente_secreto", "")),
            "meta_app_id": tirso_cfg.get("meta_app_id", ""),
            "meta_app_secreto": ocultar(tirso_cfg.get("meta_app_secreto", "")),
            "estudio": estado_estudio(),
            "programacion": estado_programacion(),
            "carpeta_salida": str(perfiles.CARPETA_SALIDA),
            "windows": es_windows(),
            "repo": URL_REPO,
            "celular": celular,
            "version": actualizar.version_actual(),
            "instalado": actualizar.instalacion() is not None,
            "datos": str(perfiles.CARPETA_DATOS or perfiles.RAIZ_PROYECTO),
        }

    @app.put("/api/ajustes/claves")
    def guardar_claves(request: Request, pedido: PedidoClaves):
        cambios = []
        if pedido.groq is not None:
            cambios += [("app", "llm_provider", "groq"), ("app", "groq_api_key", pedido.groq.strip())]
        if pedido.pixabay is not None:
            valor = pedido.pixabay.strip()
            cambios.append(("app", "pixabay_api_keys", [valor] if valor else []))
        if pedido.pexels is not None:
            valor = pedido.pexels.strip()
            cambios.append(("app", "pexels_api_keys", [valor] if valor else []))
        if pedido.telegram_token is not None:
            cambios.append(("tirso", "telegram_token", pedido.telegram_token.strip()))
        for campo in ("proveedor_imagenes", "cloudflare_cuenta", "cloudflare_token", "pollinations_clave",
                      "youtube_clave", "elevenlabs_clave", "youtube_cliente_id", "youtube_cliente_secreto",
                      "meta_app_id", "meta_app_secreto"):
            valor = getattr(pedido, campo)
            if valor is not None:
                cambios.append(("tirso", campo, valor.strip()))
        guardar_config(cambios)
        return ajustes(request)

    @app.post("/api/ajustes/probar/{servicio}")
    def probar(servicio: str):
        config = leer_config()
        if servicio == "groq":
            return ejecutar_ia("probar", tiempo=60)
        if servicio == "pixabay":
            clave = (config.get("app", {}).get("pixabay_api_keys") or [""])[0]
            if not clave:
                return {"ok": False, "mensaje": "sin_clave"}
            try:
                r = requests.get("https://pixabay.com/api/videos/", params={"key": clave, "q": "nature", "per_page": 3},
                                 timeout=20)
                return {"ok": r.status_code == 200, "mensaje": f"HTTP {r.status_code}"}
            except requests.RequestException as exc:
                return {"ok": False, "mensaje": str(exc)}
        if servicio == "pexels":
            clave = (config.get("app", {}).get("pexels_api_keys") or [""])[0]
            if not clave:
                return {"ok": False, "mensaje": "sin_clave"}
            try:
                r = requests.get("https://api.pexels.com/videos/search",
                                 params={"query": "nature", "per_page": 1},
                                 headers={"Authorization": clave}, timeout=20)
                return {"ok": r.status_code == 200, "mensaje": f"HTTP {r.status_code}"}
            except requests.RequestException as exc:
                return {"ok": False, "mensaje": str(exc)}
        if servicio in ("elevenlabs", "elevenlabs_clave"):
            from tirso.estudio import voz as voz_estudio

            clave = config.get("tirso", {}).get("elevenlabs_clave", "")
            if not clave:
                return {"ok": False, "mensaje": "sin_clave"}
            try:
                return {"ok": True, "mensaje": f"{len(voz_estudio.elevenlabs_voces(clave))} voces"}
            except Exception as exc:
                return {"ok": False, "mensaje": str(exc)}
        if servicio in ("youtube", "youtube_clave"):
            from tirso.viral import fuentes

            clave = config.get("tirso", {}).get("youtube_clave", "")
            if not clave:
                return {"ok": False, "mensaje": "sin_clave"}
            datos = fuentes.youtube_estadisticas(clave, ["dQw4w9WgXcQ"])
            return {"ok": bool(datos), "mensaje": "OK" if datos else "la clave no funciona o no tiene YouTube Data API v3"}
        if servicio == "imagenes":
            from tirso import estudio
            from tirso.estudio import imagenes

            ajustes = estudio.ajustes_imagenes()
            nombre = ajustes["proveedor_imagenes"]
            try:
                fn = imagenes._cloudflare if nombre == "cloudflare" else imagenes._pollinations
                datos = fn("a red apple" + imagenes.ESTILO, ajustes, 1)
                return {"ok": len(datos) > 1000, "mensaje": f"{nombre}: OK ({len(datos) // 1024} KB)"}
            except Exception as exc:
                return {"ok": False, "mensaje": f"{nombre}: {exc}"}
        if servicio == "telegram":
            from tirso.telegram import Telegram

            bot = Telegram.desde_config()
            if not bot:
                return {"ok": False, "mensaje": "sin_configurar"}
            try:
                bot._llamar("sendMessage", data={"chat_id": bot.chat_id,
                                                 "text": "✅ TirsoGeneraDinero conectado"})
                return {"ok": True, "mensaje": ""}
            except Exception as exc:
                return {"ok": False, "mensaje": str(exc)}
        raise HTTPException(404, "servicio")

    @app.post("/api/ajustes/telegram/buscar-chat")
    def buscar_chat():
        token = leer_config().get("tirso", {}).get("telegram_token", "")
        if not token:
            return {"ok": False, "mensaje": "sin_token"}
        chat = configurar.buscar_chat_id(token)
        if not chat:
            return {"ok": False, "mensaje": "sin_mensaje"}
        guardar_config([("tirso", "telegram_chat_id", chat)])
        return {"ok": True, "chat_id": chat}

    # --- Programador ----------------------------------------------------------

    @app.get("/api/programador")
    def ver_programador():
        return datos_programador()

    @app.put("/api/programador")
    def guardar_programador(pedido: PedidoProgramador):
        datos = pedido.model_dump()
        programador.guardar_config(datos)
        asegurar_tarea_publicar()
        if pedido.activo and es_windows():  # el Programador reemplaza a la tarea diaria de una sola hora
            try:
                subprocess.run(["schtasks", "/Delete", "/F", "/TN", NOMBRE_TAREA], capture_output=True, text=True,
                               errors="replace")
            except OSError:
                pass
            _CACHE_TAREA["valor"] = None
        return datos_programador()

    @app.post("/api/programador/ahora")
    def programador_ahora():
        if programador.generando():
            raise HTTPException(409, "ya_generando")
        total = sum(c["total"] for c in estimaciones("", 1, False)[:1])
        return TRABAJOS.iniciar("generar", ["--ahora"], "programador", estimado=total, modulo="tirso.programador")

    @app.put("/api/ajustes/programacion")
    def programar(pedido: PedidoProgramacion):
        if not es_windows():
            raise HTTPException(400, "solo_windows")
        if pedido.activa:
            exe = os.environ.get("TIRSO_EXE")
            tarea = f'"{exe}" --generar' if exe else f'"{perfiles.RAIZ_PROYECTO / "GENERAR.bat"}" --automatico'
            comando = ["schtasks", "/Create", "/F", "/SC", "DAILY", "/ST", pedido.hora,
                       "/TN", NOMBRE_TAREA, "/TR", tarea]
        else:
            comando = ["schtasks", "/Delete", "/F", "/TN", NOMBRE_TAREA]
        proceso = subprocess.run(comando, capture_output=True, text=True, errors="replace")
        _CACHE_TAREA["valor"] = None
        if proceso.returncode != 0 and pedido.activa:
            raise HTTPException(500, proceso.stderr.strip() or proceso.stdout.strip())
        return estado_programacion()

    # --- Motor Claude (tu Claude Pro) ----------------------------------------

    @app.get("/api/claude")
    def estado_claude():
        from tirso import claude
        from tirso.claude import cli as claude_cli

        config = claude.ajustes()
        return {**claude_cli.estado(config["cli"]), "modelo": config["modelo"], "revisiones": config["revisiones"],
                "respaldo": config["respaldo"], "director": config["director"], "motor": estado_estudio(),
                "windows": es_windows()}

    @app.put("/api/claude")
    def guardar_claude(pedido: PedidoClaude):
        cambios = []
        if pedido.modelo is not None:
            cambios.append(("tirso", "claude_modelo", pedido.modelo))
        if pedido.revisiones is not None:
            cambios.append(("tirso", "claude_revisiones", pedido.revisiones))
        if pedido.respaldo is not None:
            cambios.append(("tirso", "claude_respaldo", pedido.respaldo))
        if pedido.director is not None:
            cambios.append(("tirso", "claude_director", pedido.director))
        if cambios:
            guardar_config(cambios)
        return estado_claude()

    @app.post("/api/claude/{accion}")
    def accion_claude(accion: str, request: Request):
        from tirso import claude
        from tirso.claude import cli as claude_cli

        if accion == "probar":
            config = claude.ajustes()
            return claude_cli.probar(config["cli"], config["modelo"])
        if not es_local(request):  # abrir ventanas en la PC solo desde la propia PC
            raise HTTPException(403, "solo_en_la_pc")
        try:
            if accion == "instalar":
                claude_cli.abrir_instalador()
            elif accion == "sesion":
                claude_cli.abrir_inicio_sesion(claude.ajustes()["cli"])
            else:
                raise HTTPException(404, "accion")
        except claude_cli.ErrorClaude as exc:
            return {"ok": False, "mensaje": str(exc)}
        return {"ok": True}

    @app.post("/api/abrir-carpeta")
    def abrir_carpeta(canal: str = "", carpeta: str = ""):
        ruta = buscar_carpeta(canal, carpeta) if canal and carpeta else perfiles.CARPETA_SALIDA
        ruta.mkdir(parents=True, exist_ok=True)
        if not es_windows():
            raise HTTPException(400, "solo_windows")
        os.startfile(str(ruta))  # type: ignore[attr-defined]
        return {"ok": True}

    # --- TirsoDrive -----------------------------------------------------------

    @app.get("/api/tirsodrive")
    def estado_tirsodrive():
        return tirsodrive.resumen_config()

    @app.post("/api/tirsodrive/conexion")
    async def cargar_conexion(request: Request, archivo: UploadFile = File(...)):
        if not es_local(request):
            raise HTTPException(403, "solo_pc")
        try:
            datos = json.loads((await archivo.read()).decode("utf-8-sig"))
            return tirsodrive.resumen_config(tirsodrive.guardar_config(datos))
        except (ValueError, UnicodeDecodeError) as exc:
            raise HTTPException(400, str(exc) if str(exc).startswith("archivo_invalido") else "archivo_invalido") from exc

    @app.put("/api/tirsodrive/ajustes")
    def ajustes_tirsodrive(pedido: PedidoTirsoDrive):
        cambios = {k: v for k, v in pedido.model_dump().items() if v is not None}
        try:
            return tirsodrive.resumen_config(tirsodrive.ajustar(cambios))
        except ValueError as exc:
            raise HTTPException(400, str(exc)) from exc

    @app.delete("/api/tirsodrive/conexion")
    def quitar_conexion(request: Request):
        if not es_local(request):
            raise HTTPException(403, "solo_pc")
        tirsodrive.desconectar()
        return tirsodrive.resumen_config()

    @app.post("/api/tirsodrive/probar")
    def probar_tirsodrive():
        return {"ok": True, **con_tirsodrive(lambda d: d.probar(), tiempo=90)}

    @app.get("/api/biblioteca")
    def biblioteca():
        indice = tirsodrive.leer_indice()
        return {"videos": [{k: v for k, v in x.items() if k != "texto"} for x in tirsodrive.lista_biblioteca(indice)],
                "actualizado": indice.get("actualizado", ""), **tirsodrive.resumen_config()}

    @app.post("/api/biblioteca/sincronizar")
    def sincronizar_biblioteca():
        indice = con_tirsodrive(lambda d: tirsodrive.sincronizar(d), tiempo=300)
        return {"ok": True, "total": len(tirsodrive.lista_biblioteca(indice)), "actualizado": indice.get("actualizado")}

    def _video_biblioteca(chat_id: int, mensaje_id: int) -> dict:
        for video in tirsodrive.lista_biblioteca():
            if video["chat_id"] == chat_id and video["mensaje_id"] == mensaje_id:
                return video
        raise HTTPException(404, "no_encontrado")

    @app.get("/api/biblioteca/{chat_id}/{mensaje_id}/miniatura")
    def miniatura_biblioteca(chat_id: int, mensaje_id: int):
        _video_biblioteca(chat_id, mensaje_id)
        destino = tirsodrive.carpeta_cache() / f"{chat_id}_{mensaje_id}.jpg"
        if not destino.is_file():
            ruta = con_tirsodrive(lambda d: d.descargar(chat_id, mensaje_id, destino, miniatura=True), tiempo=60)
            if not ruta:
                raise HTTPException(404, "sin miniatura")
        return FileResponse(destino, media_type="image/jpeg")

    @app.get("/api/biblioteca/{chat_id}/{mensaje_id}/video")
    def video_biblioteca(chat_id: int, mensaje_id: int):
        video = _video_biblioteca(chat_id, mensaje_id)
        destino = tirsodrive.carpeta_cache() / f"{chat_id}_{mensaje_id}.mp4"
        if not destino.is_file():
            ruta = con_tirsodrive(lambda d: d.descargar(chat_id, mensaje_id, destino), tiempo=900)
            if not ruta:
                raise HTTPException(404, "sin video")
        return FileResponse(destino, media_type="video/mp4", content_disposition_type="inline",
                            filename=tirsodrive.nombre_archivo(video["titulo"]))

    @app.post("/api/biblioteca/{chat_id}/{mensaje_id}/publicado")
    def publicado_biblioteca(chat_id: int, mensaje_id: int, pedido: PedidoPublicado):
        video = _video_biblioteca(chat_id, mensaje_id)
        nuevo = {**video, "estado": "publicado", "link": pedido.link.strip() or video.get("link", "")}
        texto = tirsodrive.armar_texto(nuevo)
        con_tirsodrive(lambda d: d.editar(chat_id, mensaje_id, texto), tiempo=60)
        tirsodrive.registrar_en_indice(chat_id, video["canal_td"], mensaje_id, nuevo, video.get("tamano", 0))
        return {"ok": True}

    # --- Versión, actualizaciones y ciclo de vida ----------------------------

    @app.get("/api/version")
    def version():
        return {"version": actualizar.version_actual(), "instalado": actualizar.instalacion() is not None,
                "releases": actualizar.URL_RELEASES, "ventana": MODO_VENTANA,
                "carpeta": os.environ.get("TIRSO_INSTALACION", "")}

    @app.post("/api/ventana/mostrar")
    def mostrar_ventana(request: Request):
        if not es_local(request):
            raise HTTPException(403, "solo_pc")
        from tirso.panel import ventana

        return {"ok": ventana.traer_al_frente()}

    @app.post("/api/ventana/atencion")
    def atencion_ventana(request: Request):
        if not es_local(request):
            raise HTTPException(403, "solo_pc")
        from tirso.panel import ventana

        return {"ok": ventana.llamar_atencion()}

    @app.post("/api/accesos-directos")
    def accesos_directos(request: Request):
        if not es_local(request):
            raise HTTPException(403, "solo_pc")
        exe = os.environ.get("TIRSO_EXE", "")
        if not exe or not es_windows():
            raise HTTPException(400, "solo_instalado")
        from tirso import lanzador

        if not lanzador.crear_accesos_directos(Path(exe)):
            raise HTTPException(500, "no_se_pudo")
        return {"ok": True}

    @app.get("/api/actualizacion")
    def buscar_actualizacion():
        try:
            return {"ok": True, **actualizar.consultar()}
        except actualizar.ErrorActualizacion as exc:
            return {"ok": False, "mensaje": str(exc), "actual": actualizar.version_actual()}
        except requests.RequestException as exc:
            return {"ok": False, "mensaje": f"sin_conexion: {exc}", "actual": actualizar.version_actual()}

    @app.post("/api/actualizacion")
    def iniciar_actualizacion(request: Request):
        if not es_local(request):
            raise HTTPException(403, "solo_pc")
        if TRABAJOS.ocupado():
            raise HTTPException(409, "ocupado")
        if not actualizar.instalacion():
            raise HTTPException(400, "solo_instalado")
        try:
            info = actualizar.consultar()
        except (actualizar.ErrorActualizacion, requests.RequestException) as exc:
            raise HTTPException(502, str(exc)) from exc
        if not info.get("plan"):
            raise HTTPException(400, "sin_actualizacion")
        try:
            ACTUALIZADOR.iniciar(info["plan"], actualizar.cerrar_proceso)
        except actualizar.ErrorActualizacion as exc:
            raise HTTPException(409, str(exc)) from exc
        return {"ok": True, "plan": info["plan"]}

    @app.get("/api/actualizacion/estado")
    def estado_actualizacion():
        return ACTUALIZADOR.estado

    @app.get("/api/actualizacion/resultado")
    def resultado_actualizacion(request: Request):
        """Cómo terminó la última actualización; se muestra una sola vez al abrir el panel."""
        return actualizar.resultado_anterior(borrar=es_local(request)) or {}

    @app.put("/api/ajustes/celular")
    def ajustar_celular(request: Request, pedido: PedidoCelular):
        if not es_local(request):
            raise HTTPException(403, "solo_pc")
        guardar_preferencias({"celular": pedido.activo})
        return ajustes(request)

    @app.post("/api/reiniciar")
    def reiniciar(request: Request):
        if not es_local(request):
            raise HTTPException(403, "solo_pc")
        if TRABAJOS.ocupado():
            raise HTTPException(409, "ocupado")
        reiniciar_panel()
        return {"ok": True}

    @app.post("/api/salir")
    def salir(request: Request):
        if not es_local(request):
            raise HTTPException(403, "solo_pc")
        TRABAJOS.cancelar()
        actualizar.cerrar_proceso(0.5)
        return {"ok": True}

    # --- Página -------------------------------------------------------------

    @app.get("/", response_class=HTMLResponse)
    def inicio():
        # La ventana del programa guarda copias de los archivos: con «?v=<versión>» y sin caché,
        # cada actualización muestra el diseño y las funciones nuevas al instante.
        try:
            html = (ESTATICOS / "index.html").read_text(encoding="utf-8")
        except OSError:
            return HTMLResponse(PAGINA_FALTAN_ARCHIVOS, status_code=500)
        try:
            v = actualizar.version_actual()
        except Exception:
            v = str(int(time.time()))
        for nombre in ("estilos.css", "app.js"):
            html = html.replace(f'"{nombre}"', f'"{nombre}?v={v}"').replace(f'"/{nombre}"', f'"/{nombre}?v={v}"')
        return HTMLResponse(html, headers={"Cache-Control": "no-store"})

    @app.middleware("http")
    async def sin_cache(request: Request, siguiente):
        respuesta = await siguiente(request)
        if request.url.path.endswith((".js", ".css", ".html")) or request.url.path == "/":
            respuesta.headers["Cache-Control"] = "no-cache"
        return respuesta

    app.mount("/", StaticFiles(directory=ESTATICOS), name="estaticos")
    return app


def convertir_a_wav(origen: Path, destino: Path) -> None:
    """Convierte grabaciones del navegador o del celular (webm, ogg, opus...) a WAV."""
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        import imageio_ffmpeg

        ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    proceso = subprocess.run(
        [ffmpeg, "-y", "-loglevel", "error", "-i", str(origen), "-ac", "1", "-ar", "44100",
         str(destino)], capture_output=True, text=True, errors="replace",
    )
    if proceso.returncode != 0 or not destino.is_file():
        raise HTTPException(400, "audio_invalido")
