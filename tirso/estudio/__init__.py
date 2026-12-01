"""Motor "Estudio": videos con ilustraciones, números animados y subtítulos palabra por palabra.

Flujo: guion → voz (con tiempo de cada palabra) → director (escenas) → ilustraciones →
música y efectos → plan.json → video (Remotion).
"""

from __future__ import annotations

import json
import shutil
import tomllib
from collections import Counter
from pathlib import Path

from tirso.estudio import director, imagenes, plan, render, sonidos, voz


def ajustes_imagenes() -> dict:
    from tirso import configurar

    try:
        datos = tomllib.loads(configurar.CONFIG.read_text(encoding="utf-8")) if configurar.CONFIG.is_file() else {}
    except tomllib.TOMLDecodeError:
        datos = {}
    tirso = datos.get("tirso", {})
    return {
        "proveedor_imagenes": tirso.get("proveedor_imagenes", "pollinations"),
        "cloudflare_cuenta": tirso.get("cloudflare_cuenta", ""),
        "cloudflare_token": tirso.get("cloudflare_token", ""),
        "pollinations_clave": tirso.get("pollinations_clave", ""),
        "elevenlabs_clave": tirso.get("elevenlabs_clave", ""),
    }


def hacer_video(perfil, tema: str, guion: str, carpeta: Path, audio: str = "",
                musica_propia: str = "", avisar=print) -> Path:
    """Crea carpeta/render.mp4 con el motor Estudio y devuelve su ruta."""
    from tirso.perfiles import CARPETA_ESTUDIO

    trabajo = carpeta / "estudio"
    publico = trabajo / "publico"
    publico.mkdir(parents=True, exist_ok=True)

    avisar("    … voz")
    if audio:
        _, palabras = voz.voz_grabada(guion, Path(audio), publico, perfil.idioma)
    elif perfil.voz_proveedor == "elevenlabs":
        _, palabras = voz.voz_elevenlabs(guion, ajustes_imagenes().get("elevenlabs_clave", ""), perfil.voz_elevenlabs,
                                         publico, perfil.idioma, perfil.velocidad_voz)
    else:
        _, palabras = voz.voz_automatica(guion, perfil.voz, perfil.velocidad_voz, publico, perfil.idioma)
    voz.guardar(palabras, trabajo / "palabras.json")

    avisar("    … escenas (director IA)")
    escenas = director.dirigir(guion, tema, perfil.nicho, perfil.idioma, estilo=perfil.estilo_visual)
    (trabajo / "director.json").write_text(json.dumps(escenas, ensure_ascii=False, indent=1), encoding="utf-8")

    avisar(f"    … ilustraciones ({len(escenas['objetos'])})")
    ajustes = ajustes_imagenes()
    rutas = {}
    for n, (clave, prompt) in enumerate(escenas["objetos"].items()):
        try:
            imagenes.generar(prompt, publico / "img" / f"{clave}.png", CARPETA_ESTUDIO / "cache",
                             ajustes, semilla=7 + n, carpeta_modelos=CARPETA_ESTUDIO / "modelos",
                             estilo=perfil.estilo_visual)
            rutas[clave] = f"img/{clave}.png"
        except Exception as exc:  # una imagen que falla no detiene el video
            avisar(f"    ⚠ sin ilustración para «{clave}»: {exc}")

    fin_voz = palabras[-1]["fin"] if palabras else 5.0
    duracion = round(fin_voz + 1.8, 2)
    ambiente = Counter(e.get("fondo", "calida") for e in escenas["escenas"]).most_common(1)[0][0]
    if musica_propia:
        shutil.copy2(musica_propia, publico / "musica.mp3")
        volumen = perfil.musica.get("volumen", 0.12)
    else:
        sonidos.musica(publico / "musica.mp3", duracion, ambiente if ambiente in sonidos.AMBIENTES else "calida")
        volumen = 0.13
    sonidos.copiar_efectos(publico / "sfx")

    servicio = {"cloudflare": "Cloudflare Workers AI", "pollinations": "Pollinations.ai"}.get(
        ajustes["proveedor_imagenes"] if ajustes.get("cloudflare_token") or ajustes["proveedor_imagenes"] != "cloudflare"
        else "pollinations", "")
    credito = ("Ilustraciones generadas con IA" if perfil.idioma.startswith("es") else "AI-generated illustrations")
    extra = {"estilo": perfil.estilo_visual, "idioma": perfil.idioma, "formato": perfil.formato if perfil.formato in ("9:16", "16:9") else "9:16",
             "credito": f"{credito} · {servicio}" if rutas else "",
             "audio": {"voz": "voz.mp3", "musica": "musica.mp3", "volumen_musica": volumen}}
    logo = perfil.logo_para(tema)
    if logo:
        shutil.copy2(logo, publico / ("logo" + logo.suffix.lower()))
        extra["logo"] = {"archivo": "logo" + logo.suffix.lower()}
    datos = plan.armar(escenas, palabras, duracion, rutas, extra)
    cierre = datos["escenas"][-1]
    if cierre.get("tipo") == "cierre" and duracion - cierre["ini"] < 2.6:
        datos["duracion"] = duracion = round(cierre["ini"] + 2.6, 2)
        cierre["fin"] = duracion
    return render.renderizar(datos, publico, carpeta / "render.mp4", avisar)
