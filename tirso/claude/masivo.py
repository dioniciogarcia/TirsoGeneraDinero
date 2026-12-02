"""Motor «masivo»: Claude solo dirige; el programa anima con su biblioteca de escenas 2.5D.

Flujo: tema → Claude Director (modo masivo: elige escenas del catálogo, 3–8 min) → voz → los planos se
ajustan a la voz real → el programa dibuja el video (sin Claude) → miniatura y paquete de publicación.

Para hacer muchos videos seguidos, `Cadena` dirige el siguiente tema mientras la PC dibuja el actual.
"""

from __future__ import annotations

import json
import re
import threading
from pathlib import Path

from tirso.claude import cli, director
from tirso.claude.cli import ErrorClaude

VIDEO_JSX = "// Lo escribe el programa (modo masivo).\nexport { VideoMasivo as Video } from './masivo/VideoMasivo';\n"
MINIATURA_JSX = "// Lo escribe el programa (modo masivo).\nexport { MiniaturaMasiva as Miniatura } from './masivo/VideoMasivo';\n"


def proyecto_de(carpeta: Path) -> Path:
    return Path(carpeta) / "claude"


def plan_listo(proyecto: Path, perfil, guion_fijo: str = "") -> dict | None:
    """Si el director ya dejó una producción válida en esta carpeta (trabajo en cadena), la devuelve."""
    datos, error = director.leer_produccion(proyecto)
    if error or not datos:
        return None
    lim = director.limites(perfil.duracion, perfil.idioma, getattr(perfil, "velocidad_voz", 1.0), "masivo")
    return None if director.validar(datos, lim, guion_fijo) else datos


def dirigir(perfil, tema: str, carpeta: Path, guion_fijo: str = "", avisar=print) -> dict:
    from tirso import claude

    proyecto = proyecto_de(carpeta)
    (proyecto / "public").mkdir(parents=True, exist_ok=True)
    claude.copiar_plantilla(proyecto)
    previo = plan_listo(proyecto, perfil, guion_fijo)
    if previo:
        return previo
    return director.dirigir(perfil, tema, proyecto, perfil.duracion, guion_fijo=guion_fijo, avisar=avisar,
                            config=claude.ajustes(), modo="masivo")


def claves_de(plan: dict) -> list[str]:
    """Palabras que los subtítulos marcan con recuadro: las de los textos en pantalla."""
    palabras: list[str] = []
    for p in plan.get("planos", []):
        for w in re.findall(r"[\wáéíóúñü]+", str(p.get("texto", "")).lower()):
            if len(w) > 3 and w not in palabras:
                palabras.append(w)
    return palabras[:14]


def escribir_proyecto(proyecto: Path, plan: dict) -> None:
    src = proyecto / "src"
    (src / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
    (src / "Video.jsx").write_text(VIDEO_JSX, encoding="utf-8")
    (src / "Miniatura.jsx").write_text(MINIATURA_JSX, encoding="utf-8")
    claves = ", ".join(json.dumps(w, ensure_ascii=False) for w in claves_de(plan))
    (src / "claves.js").write_text(f"export const CLAVES = new Set([{claves}]);\n", encoding="utf-8")


def hacer_video(perfil, tema: str, guion: str, carpeta: Path, audio: str = "", avisar=print) -> Path:
    """Crea carpeta/render.mp4 con el motor masivo y devuelve su ruta."""
    from tirso import claude, estudio
    from tirso.estudio import voz

    ok, motivo = claude.disponible()
    if not ok:
        raise ErrorClaude(f"El modo masivo necesita Claude para dirigir: {motivo}")
    config = claude.ajustes()
    proyecto = proyecto_de(carpeta)
    datos = dirigir(perfil, tema, carpeta, guion_fijo=guion, avisar=avisar)
    guion = guion or str(datos["script"]).strip()

    avisar("    … voz")
    publico = proyecto / "public"
    if audio:
        _, palabras = voz.voz_grabada(guion, Path(audio), publico, perfil.idioma)
    elif perfil.voz_proveedor == "elevenlabs":
        _, palabras = voz.voz_elevenlabs(guion, estudio.ajustes_imagenes().get("elevenlabs_clave", ""),
                                         perfil.voz_elevenlabs, publico, perfil.idioma, perfil.velocidad_voz)
    else:
        _, palabras = voz.voz_automatica(guion, perfil.voz, perfil.velocidad_voz, publico, perfil.idioma)
    duracion = round((palabras[-1]["fin"] if palabras else 5.0) + 1.6, 2)
    try:
        claude.preparar(perfil, tema, guion, proyecto, palabras, duracion, con_plan=True)
        sincronizada = director.guardar_sincronizada(proyecto, datos, palabras, duracion)
        escribir_proyecto(proyecto, director.plan_masivo(sincronizada))
        avisar(f"    … dibujando el video ({round(duracion)} s); esto tarda unos minutos")
        crudo = proyecto / "crudo.mp4"
        claude.renderizar(proyecto, crudo, duracion, avisar=lambda *_: None)
        salida = claude.normalizar_volumen(crudo, carpeta / "render.mp4")
        crudo.unlink(missing_ok=True)
        claude.renderizar_miniatura(proyecto, carpeta / "miniatura.png")
        director.entregables(proyecto, carpeta, {"motor": "masivo", "duracion_real_s": duracion,
                                                 "escenas": sorted({p["escena"] for p in director.plan_masivo(sincronizada)["planos"]})},
                             {**claude.versiones(config), "motor": "masivo"})
        return salida
    finally:
        claude.quitar_enlace(proyecto)


class Cadena:
    """Dirige el tema siguiente en segundo plano mientras se dibuja el actual."""

    def __init__(self, perfil, avisar=print):
        self.perfil = perfil
        self.avisar = avisar
        self.hilo: threading.Thread | None = None
        self.carpeta: Path | None = None

    def adelantar(self, tema: str, carpeta: Path) -> None:
        self.esperar()
        self.carpeta = carpeta

        def trabajar():
            try:
                dirigir(self.perfil, tema, carpeta, avisar=lambda *_: None)
            except Exception:  # si falla, se vuelve a intentar cuando le toque su turno
                pass

        self.hilo = threading.Thread(target=trabajar, daemon=True)
        self.hilo.start()

    def esperar(self) -> None:
        if self.hilo is not None:
            self.hilo.join()
            self.hilo = None
