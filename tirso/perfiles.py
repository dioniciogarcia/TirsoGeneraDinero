"""Carga y valida los perfiles de canal (tirso/canales/*.toml)."""

from __future__ import annotations

import tomllib
from dataclasses import dataclass, field
from pathlib import Path

RAIZ_PROYECTO = Path(__file__).resolve().parent.parent
CARPETA_CANALES = RAIZ_PROYECTO / "tirso" / "canales"
CARPETA_TEMAS = RAIZ_PROYECTO / "tirso" / "temas"
CARPETA_MUSICA = RAIZ_PROYECTO / "tirso" / "musica"
CARPETA_SALIDA = RAIZ_PROYECTO / "salida"

MODOS_VOZ = ("tts", "grabacion")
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
    instrucciones_guion: str = ""
    parrafos: int = 1
    hashtags_fijos: list[str] = field(default_factory=list)
    firma: str = ""
    fuente_videos: str = "pexels"
    formato: str = "9:16"
    transicion: str = ""
    duracion_clip: int = 3
    subtitulos: dict = field(default_factory=dict)
    musica: dict = field(default_factory=dict)
    archivo: Path | None = None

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
        instrucciones_guion=str(guion.get("instrucciones", "")),
        parrafos=int(guion.get("parrafos", 1)),
        hashtags_fijos=[str(h) for h in publicacion.get("hashtags_fijos", [])],
        firma=str(publicacion.get("firma", "")),
        fuente_videos=str(video.get("fuente", "pexels")),
        formato=str(video.get("formato", "9:16")),
        transicion=str(video.get("transicion", "")),
        duracion_clip=int(video.get("duracion_clip", 3)),
        subtitulos=dict(datos.get("subtitulos", {})),
        musica=dict(datos.get("musica", {})),
        archivo=archivo,
    )

    _exigir(perfil.nicho != "", archivo, "falta 'nicho' en [canal]")
    _exigir(perfil.modo_voz in MODOS_VOZ, archivo,
            f"[voz] modo debe ser uno de {MODOS_VOZ}")
    _exigir(1 <= perfil.videos_por_dia <= 20, archivo,
            "videos_por_dia debe estar entre 1 y 20")
    _exigir(1 <= perfil.parrafos <= 10, archivo, "parrafos debe estar entre 1 y 10")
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
