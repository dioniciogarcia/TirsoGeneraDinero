"""Carga y valida los perfiles de canal (tirso/canales/*.toml)."""

from __future__ import annotations

import os
import shutil
import tomllib
from dataclasses import dataclass, field
from pathlib import Path

RAIZ_PROYECTO = Path(__file__).resolve().parent.parent
CANALES_INCLUIDOS = RAIZ_PROYECTO / "tirso" / "canales"
TEMAS_INCLUIDOS = RAIZ_PROYECTO / "tirso" / "temas"

# Versión instalada (TirsoGeneraDinero.exe): los datos del usuario viven fuera
# del programa (por defecto Documentos\TirsoGeneraDinero) para que las
# actualizaciones puedan reemplazar el programa sin tocar nada del usuario.
CARPETA_DATOS = Path(os.environ["TIRSO_DATOS"]) if os.environ.get("TIRSO_DATOS") else None

if CARPETA_DATOS:
    CARPETA_CANALES = CARPETA_DATOS / "canales"
    CARPETA_TEMAS = CARPETA_DATOS / "temas"
    CARPETA_MUSICA = CARPETA_DATOS / "musica"
    CARPETA_SALIDA = CARPETA_DATOS / "salida"
    CARPETA_LOGOS = CARPETA_DATOS / "logos"
    CARPETA_ESTUDIO = CARPETA_DATOS / "estudio"
    CARPETA_IDEAS = CARPETA_DATOS / "ideas"
else:
    CARPETA_CANALES = CANALES_INCLUIDOS
    CARPETA_TEMAS = TEMAS_INCLUIDOS
    CARPETA_MUSICA = RAIZ_PROYECTO / "tirso" / "musica"
    CARPETA_SALIDA = RAIZ_PROYECTO / "salida"
    CARPETA_LOGOS = RAIZ_PROYECTO / "tirso" / "logos"
    CARPETA_ESTUDIO = RAIZ_PROYECTO / "estudio_cache"
    CARPETA_IDEAS = RAIZ_PROYECTO / "ideas_cache"


def raiz_ejecucion() -> Path:
    """Carpeta de config.toml y storage/ de MoneyPrinterTurbo (MPT_HOME)."""
    return Path(os.environ["MPT_HOME"]) if os.environ.get("MPT_HOME") else RAIZ_PROYECTO


def preparar_datos() -> None:
    """Primera ejecución de la versión instalada: copia los canales de ejemplo."""
    if not CARPETA_DATOS:
        return
    for origen, destino in ((CANALES_INCLUIDOS, CARPETA_CANALES), (TEMAS_INCLUIDOS, CARPETA_TEMAS)):
        if not destino.exists():
            shutil.copytree(origen, destino)
    for carpeta in (CARPETA_MUSICA, CARPETA_SALIDA):
        carpeta.mkdir(parents=True, exist_ok=True)

MODOS_VOZ = ("tts", "grabacion")
MOTORES = ("clasico", "estudio", "claude", "masivo")
EXTENSIONES_LOGO = (".png", ".webp")
POSICIONES_SUBTITULO = ("top", "center", "bottom", "two_thirds_bottom", "custom")
EXTENSIONES_MUSICA = (".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg")


class PerfilInvalido(ValueError):
    """El archivo de perfil tiene un error que el usuario debe corregir."""


@dataclass
class Perfil:
    id: str
    nombre: str
    nicho: str
    idioma: str = "es"
    activo: bool = True
    videos_por_dia: int = 3
    modo_voz: str = "tts"
    voz: str = "es-BO-MarceloNeural-Male"
    velocidad_voz: float = 1.0
    voz_proveedor: str = "edge"
    voz_elevenlabs: str = ""
    instrucciones_guion: str = ""
    parrafos: int = 1
    hashtags_fijos: list[str] = field(default_factory=list)
    firma: str = ""
    fuente_videos: str = "pexels"
    formato: str = "9:16"
    transicion: str = ""
    duracion_clip: int = 3
    duracion: int = 60
    viral: bool = True
    motor: str = "clasico"
    estilo_visual: str = "2d"
    logo: str = ""
    logo_palabras: list[str] = field(default_factory=list)
    subtitulos: dict = field(default_factory=dict)
    musica: dict = field(default_factory=dict)
    publicar: dict = field(default_factory=dict)
    archivo: Path | None = None

    def logo_para(self, tema: str) -> Path | None:
        """Logo del canal; si tiene palabras, solo cuando el tema las menciona."""
        if not self.logo:
            return None
        archivo = CARPETA_LOGOS / self.logo
        if not archivo.is_file():
            return None
        if self.logo_palabras:
            import unicodedata

            def simple(t: str) -> str:
                return "".join(c for c in unicodedata.normalize("NFKD", t.lower()) if not unicodedata.combining(c))

            tema_simple = simple(tema)
            if not any(simple(p).strip() and simple(p).strip() in tema_simple for p in self.logo_palabras):
                return None
        return archivo

    @property
    def archivo_temas(self) -> Path:
        return CARPETA_TEMAS / f"{self.id}.txt"

    @property
    def carpeta_musica(self) -> Path:
        return CARPETA_MUSICA / self.id

    @property
    def carpeta_salida(self) -> Path:
        return CARPETA_SALIDA / self.id


def _exigir(condicion: bool, archivo: Path, mensaje: str) -> None:
    if not condicion:
        raise PerfilInvalido(f"{archivo.name}: {mensaje}")


def cargar_perfil(archivo: Path) -> Perfil:
    archivo = Path(archivo)
    try:
        datos = tomllib.loads(archivo.read_text(encoding="utf-8"))
    except tomllib.TOMLDecodeError as exc:
        raise PerfilInvalido(f"{archivo.name}: formato incorrecto ({exc})") from exc

    canal = datos.get("canal", {})
    voz = datos.get("voz", {})
    guion = datos.get("guion", {})
    video = datos.get("video", {})
    publicacion = datos.get("publicacion", {})

    perfil = Perfil(
        id=archivo.stem,
        nombre=str(canal.get("nombre", archivo.stem)),
        nicho=str(canal.get("nicho", "")),
        idioma=str(canal.get("idioma", "es")),
        activo=bool(canal.get("activo", True)),
        videos_por_dia=int(canal.get("videos_por_dia", 3)),
        modo_voz=str(voz.get("modo", "tts")),
        voz=str(voz.get("nombre", "es-BO-MarceloNeural-Male")),
        velocidad_voz=float(voz.get("velocidad", 1.0)),
        voz_proveedor=str(voz.get("proveedor", "edge")),
        voz_elevenlabs=str(voz.get("elevenlabs", "")),
        instrucciones_guion=str(guion.get("instrucciones", "")),
        parrafos=int(guion.get("parrafos", 1)),
        viral=bool(guion.get("viral", True)),
        hashtags_fijos=[str(h) for h in publicacion.get("hashtags_fijos", [])],
        firma=str(publicacion.get("firma", "")),
        fuente_videos=str(video.get("fuente", "pexels")),
        formato=str(video.get("formato", "9:16")),
        transicion=str(video.get("transicion", "")),
        duracion_clip=int(video.get("duracion_clip", 3)),
        duracion=int(video.get("duracion", 60)),
        motor=str(video.get("motor", "clasico")),
        estilo_visual=str(video.get("estilo", "2d")),
        logo=str(datos.get("marca", {}).get("logo", "")),
        logo_palabras=[str(p) for p in datos.get("marca", {}).get("palabras", [])],
        subtitulos=dict(datos.get("subtitulos", {})),
        musica=dict(datos.get("musica", {})),
        publicar=dict(datos.get("publicar_auto", {})),
        archivo=archivo,
    )

    _exigir(perfil.nicho != "", archivo, "falta 'nicho' en [canal]")
    _exigir(perfil.modo_voz in MODOS_VOZ, archivo,
            f"[voz] modo debe ser uno de {MODOS_VOZ}")
    _exigir(1 <= perfil.videos_por_dia <= 20, archivo,
            "videos_por_dia debe estar entre 1 y 20")
    _exigir(1 <= perfil.parrafos <= 10, archivo, "parrafos debe estar entre 1 y 10")
    from tirso.guiones import DURACIONES

    _exigir(perfil.voz_proveedor in ("edge", "elevenlabs"), archivo, "voz.proveedor debe ser edge o elevenlabs")
    _exigir(perfil.motor in MOTORES, archivo, f"video.motor debe ser uno de {MOTORES}")
    _exigir(perfil.estilo_visual in ("2d", "3d"), archivo, "video.estilo debe ser 2d o 3d")
    _exigir(perfil.duracion in DURACIONES, archivo,
            f"video.duracion debe ser uno de {DURACIONES} (segundos)")
    _exigir(0.5 <= perfil.velocidad_voz <= 2.0, archivo,
            "velocidad de voz debe estar entre 0.5 y 2.0")
    _exigir(perfil.formato in ("9:16", "16:9", "1:1"), archivo,
            "formato debe ser 9:16, 16:9 o 1:1")
    posicion = perfil.subtitulos.get("posicion", "bottom")
    _exigir(posicion in POSICIONES_SUBTITULO, archivo,
            f"subtitulos.posicion debe ser uno de {POSICIONES_SUBTITULO}")
    return perfil


def listar_perfiles(solo_activos: bool = True) -> list[Perfil]:
    perfiles = [cargar_perfil(a) for a in sorted(CARPETA_CANALES.glob("*.toml"))]
    if solo_activos:
        perfiles = [p for p in perfiles if p.activo]
    return perfiles


def buscar_perfil(identificador: str) -> Perfil:
    archivo = CARPETA_CANALES / f"{identificador}.toml"
    if not archivo.is_file():
        disponibles = ", ".join(p.stem for p in CARPETA_CANALES.glob("*.toml"))
        raise PerfilInvalido(
            f"No existe el canal '{identificador}'. Canales disponibles: {disponibles}"
        )
    return cargar_perfil(archivo)


def elegir_musica(perfil: Perfil, azar) -> str:
    """Devuelve un archivo de música del canal o "" si no hay ninguno."""
    if not perfil.musica.get("activada", True):
        return ""
    carpeta = perfil.carpeta_musica
    if not carpeta.is_dir():
        return ""
    canciones = sorted(
        p for p in carpeta.iterdir()
        if p.is_file() and p.suffix.lower() in EXTENSIONES_MUSICA
    )
    return str(azar.choice(canciones)) if canciones else ""


# ---------------------------------------------------------------------------
# Escritura (usada por el panel)
# ---------------------------------------------------------------------------

def _toml(valor) -> str:
    import json

    if isinstance(valor, bool):
        return "true" if valor else "false"
    if isinstance(valor, (int, float)):
        return repr(valor)
    if isinstance(valor, list):
        return "[" + ", ".join(_toml(v) for v in valor) + "]"
    texto = str(valor)
    if "\n" in texto:
        return '"""\n' + texto.strip("\n").replace('"""', '\\"\\"\\"') + '\n"""'
    return json.dumps(texto, ensure_ascii=False)


def perfil_a_toml(perfil: Perfil) -> str:
    secciones = {
        "canal": {
            "nombre": perfil.nombre, "nicho": perfil.nicho, "idioma": perfil.idioma,
            "activo": perfil.activo, "videos_por_dia": perfil.videos_por_dia,
        },
        "voz": {"modo": perfil.modo_voz, "proveedor": perfil.voz_proveedor, "elevenlabs": perfil.voz_elevenlabs,
                "nombre": perfil.voz,
                "velocidad": perfil.velocidad_voz},
        "guion": {"viral": perfil.viral, "parrafos": perfil.parrafos, "instrucciones": perfil.instrucciones_guion},
        "video": {"motor": perfil.motor, "estilo": perfil.estilo_visual, "duracion": perfil.duracion, "fuente": perfil.fuente_videos, "formato": perfil.formato,
                  "duracion_clip": perfil.duracion_clip, "transicion": perfil.transicion},
        "subtitulos": dict(perfil.subtitulos),
        "musica": dict(perfil.musica),
        "marca": {"logo": perfil.logo, "palabras": list(perfil.logo_palabras)},
        "publicacion": {"hashtags_fijos": list(perfil.hashtags_fijos), "firma": perfil.firma},
        "publicar_auto": dict(perfil.publicar),
    }
    lineas = [
        f"# Perfil del canal «{perfil.nombre}». Se puede editar aquí o desde el panel.",
        '# voz.modo: "grabacion" (tu voz) o "tts" (voz automática).',
        "",
    ]
    for nombre, valores in secciones.items():
        lineas.append(f"[{nombre}]")
        for clave, valor in valores.items():
            if valor is None:
                continue
            lineas.append(f"{clave} = {_toml(valor)}")
        lineas.append("")
    return "\n".join(lineas)


def guardar_perfil(perfil: Perfil) -> Path:
    """Valida y guarda el perfil en tirso/canales/<id>.toml."""
    archivo = CARPETA_CANALES / f"{perfil.id}.toml"
    texto = perfil_a_toml(perfil)
    temporal = archivo.with_suffix(".toml.tmp")
    temporal.write_text(texto, encoding="utf-8")
    try:
        cargar_perfil(temporal)  # lanza PerfilInvalido si algo está mal
    except PerfilInvalido as exc:
        temporal.unlink(missing_ok=True)
        raise PerfilInvalido(str(exc).replace(temporal.name, archivo.name)) from exc
    temporal.replace(archivo)
    return archivo
