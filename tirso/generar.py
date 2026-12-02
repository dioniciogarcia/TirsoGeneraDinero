"""Generador por lotes de TirsoGeneraDinero.

Uso (desde la carpeta del proyecto):

    uv run python -m tirso.generar                    # todos los canales activos
    uv run python -m tirso.generar --canal curiosidades --cantidad 1
    uv run python -m tirso.generar --canal curiosidades --tema "El origen del café"
    uv run python -m tirso.generar --completar        # termina los videos con tu voz grabada
    uv run python -m tirso.generar --listar           # muestra canales y temas pendientes

Cada video termina en salida/<canal>/<fecha>_<tema>/ con el MP4 y un archivo
PARA_SUBIR.txt con título, descripción y hashtags listos para copiar al subir
el video desde el celular.
"""

from __future__ import annotations

import argparse
import time
import difflib
import json
import os
import random
import re
import shutil
import subprocess
import sys
import unicodedata
from datetime import datetime
from pathlib import Path

from tirso.perfiles import (
    RAIZ_PROYECTO,
    Perfil,
    PerfilInvalido,
    buscar_perfil,
    elegir_musica,
    listar_perfiles,
    preparar_datos,
)

UMBRAL_PARECIDO = 0.85
ERRORES: list[str] = []
EXTENSIONES_VOZ = (".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg")
ESTADO_ESPERANDO_VOZ = "esperando_voz"
ESTADO_LISTO = "listo_para_subir"
ESTADO_PUBLICADO = "publicado"


# ---------------------------------------------------------------------------
# Utilidades de texto
# ---------------------------------------------------------------------------

def normalizar(texto: str) -> str:
    texto = unicodedata.normalize("NFKD", texto.lower())
    texto = "".join(c for c in texto if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", texto).strip()


def slug(texto: str, largo: int = 40) -> str:
    return normalizar(texto).replace(" ", "-")[:largo].strip("-") or "video"


def es_parecido(tema: str, anteriores: list[str], umbral: float = UMBRAL_PARECIDO) -> bool:
    base = normalizar(tema)
    return any(
        difflib.SequenceMatcher(None, base, normalizar(otro)).ratio() >= umbral
        for otro in anteriores
    )


# ---------------------------------------------------------------------------
# Historial y temas
# ---------------------------------------------------------------------------

def archivo_historial(perfil: Perfil) -> Path:
    return perfil.carpeta_salida / "historial.json"


def leer_historial(perfil: Perfil) -> dict:
    ruta = archivo_historial(perfil)
    if ruta.is_file():
        return json.loads(ruta.read_text(encoding="utf-8"))
    return {"temas_usados": [], "videos": []}


def guardar_historial(perfil: Perfil, historial: dict) -> None:
    ruta = archivo_historial(perfil)
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(historial, ensure_ascii=False, indent=2), encoding="utf-8")


def leer_temas(perfil: Perfil) -> list[str]:
    if not perfil.archivo_temas.is_file():
        return []
    temas = []
    for linea in perfil.archivo_temas.read_text(encoding="utf-8").splitlines():
        linea = linea.strip()
        if linea and not linea.startswith("#"):
            temas.append(linea)
    return temas


def temas_pendientes(perfil: Perfil, historial: dict) -> list[str]:
    usados = list(historial.get("temas_usados", []))
    pendientes = []
    for tema in leer_temas(perfil):
        if es_parecido(tema, usados + pendientes):
            continue
        pendientes.append(tema)
    return pendientes


# ---------------------------------------------------------------------------
# Llamadas a MoneyPrinterTurbo
# ---------------------------------------------------------------------------

def preparar_musica(perfil: Perfil, azar) -> str:
    """Copia una canción del canal a storage/bgm (la carpeta permitida)."""
    cancion = elegir_musica(perfil, azar)
    if not cancion:
        return ""
    raiz = Path(os.environ["MPT_HOME"]) if os.environ.get("MPT_HOME") else RAIZ_PROYECTO
    destino_dir = raiz / "storage" / "bgm"
    destino_dir.mkdir(parents=True, exist_ok=True)
    origen = Path(cancion)
    destino = destino_dir / f"tirso_{perfil.id}_{slug(origen.stem, 60)}{origen.suffix.lower()}"
    if not destino.exists():
        shutil.copy2(origen, destino)
    return str(destino)


def fuente_efectiva(fuente: str) -> str:
    """Pexels pausó las claves nuevas: si no hay clave de Pexels pero sí de Pixabay, se usa Pixabay."""
    if fuente not in ("pexels", "pixabay"):
        return fuente
    import tomllib

    from tirso.configurar import CONFIG

    try:
        app_cfg = tomllib.loads(CONFIG.read_text(encoding="utf-8")).get("app", {}) if CONFIG.is_file() else {}
    except tomllib.TOMLDecodeError:
        app_cfg = {}
    tiene = {nombre: bool([k for k in (app_cfg.get(f"{nombre}_api_keys") or []) if str(k).strip()])
             for nombre in ("pexels", "pixabay")}
    if tiene.get(fuente):
        return fuente
    otra = "pixabay" if fuente == "pexels" else "pexels"
    return otra if tiene.get(otra) else fuente


def construir_argumentos(
    perfil: Perfil,
    tema: str,
    *,
    guion: str = "",
    audio: str = "",
    musica: str = "",
    solo_guion: bool = False,
) -> list[str]:
    args = [
        "--video-subject", tema,
        "--video-language", perfil.idioma,
        "--paragraph-number", str(perfil.parrafos),
        "--video-source", fuente_efectiva(perfil.fuente_videos),
        "--video-aspect", perfil.formato,
        "--video-clip-duration", str(perfil.duracion_clip),
    ]
    instrucciones = " ".join(
        parte for parte in (
            f"Canal sobre: {perfil.nicho}.",
            perfil.instrucciones_guion.strip(),
        ) if parte
    )
    args += ["--video-script-prompt", instrucciones]
    if guion:
        args += ["--video-script", guion]
    if solo_guion:
        args += ["--stop-at", "script"]
        return args

    if perfil.transicion:
        args += ["--video-transition-mode", perfil.transicion]

    if audio:
        args += ["--custom-audio-file", audio]
    else:
        args += ["--voice-name", perfil.voz, "--voice-rate", str(perfil.velocidad_voz)]

    if musica:
        args += ["--bgm-type", "custom", "--bgm-file", musica,
                 "--bgm-volume", str(perfil.musica.get("volumen", 0.2))]
    else:
        args += ["--bgm-type", "none"]

    sub = perfil.subtitulos
    if not sub.get("activados", True):
        args.append("--no-subtitle-enabled")
        return args
    args.append("--subtitle-enabled")
    opciones_sub = {
        "--font-name": sub.get("fuente"),
        "--font-size": sub.get("tamano"),
        "--text-fore-color": sub.get("color"),
        "--stroke-color": sub.get("color_borde"),
        "--stroke-width": sub.get("grosor_borde"),
        "--subtitle-position": sub.get("posicion"),
        "--subtitle-display-mode": sub.get("modo"),
        "--subtitle-animation": sub.get("animacion"),
    }
    for opcion, valor in opciones_sub.items():
        if valor is not None and valor != "":
            args += [opcion, str(valor)]
    return args


def ejecutar_mpt(argumentos: list[str]) -> dict:
    """Ejecuta cli.py y devuelve el resultado JSON."""
    comando = [sys.executable, str(RAIZ_PROYECTO / "cli.py"), *argumentos]
    proceso = subprocess.run(
        comando, cwd=RAIZ_PROYECTO, capture_output=True, text=True,
        encoding="utf-8", errors="replace",
    )
    salida = None
    for linea in reversed(proceso.stdout.strip().splitlines()):
        try:
            salida = json.loads(linea)
            break
        except json.JSONDecodeError:
            continue
    if proceso.returncode != 0 or not salida:
        raise RuntimeError(resumir_error(proceso.stderr))
    return salida.get("result", {})


def resumir_error(stderr: str) -> str:
    """La línea más útil del registro de MoneyPrinterTurbo, en una sola línea."""
    lineas = [x.strip() for x in (stderr or "").splitlines() if x.strip()]
    for linea in reversed(lineas):
        if "ERROR" in linea or "Error" in linea or "error" in linea:
            return linea.split(" - ", 1)[-1][:300]
    return (lineas[-1] if lineas else "error desconocido")[:300]


def generar_textos(tema: str, guion: str, idioma: str) -> dict:
    """Título, descripción y hashtags con la IA configurada (con respaldo)."""
    from app.services import llm  # importación tardía: requiere config.toml

    datos = llm.generate_social_metadata(
        video_subject=tema, video_script=guion, language=idioma,
        platform="youtube_shorts",
    )
    return {
        "titulo": datos.get("title", tema),
        "descripcion": datos.get("caption", ""),
        "hashtags": list(datos.get("hashtags", [])),
    }


# ---------------------------------------------------------------------------
# Paquetes para subir
# ---------------------------------------------------------------------------

def nueva_carpeta(perfil: Perfil, tema: str, ahora: datetime) -> Path:
    base = perfil.carpeta_salida / f"{ahora:%Y-%m-%d_%H%M}_{slug(tema)}"
    carpeta, n = base, 2
    while carpeta.exists():
        carpeta = base.with_name(f"{base.name}-{n}")
        n += 1
    carpeta.mkdir(parents=True)
    return carpeta


def unir_hashtags(fijos: list[str], generados: list[str]) -> list[str]:
    resultado: list[str] = []
    for etiqueta in [*fijos, *generados]:
        etiqueta = etiqueta.strip()
        if not etiqueta:
            continue
        if not etiqueta.startswith("#"):
            etiqueta = "#" + etiqueta
        if etiqueta.lower() not in (h.lower() for h in resultado):
            resultado.append(etiqueta)
    return resultado


REDES = ("youtube", "tiktok", "instagram", "facebook")
# Instagram solo acepta 5 hashtags por Reel (desde diciembre de 2025); en las demás se deja un máximo prudente.
MAX_HASHTAGS = {"instagram": 5, "youtube": 15, "tiktok": 8, "facebook": 10}


def separar_hashtags(texto: str) -> tuple[str, list[str]]:
    """Separa los #hashtags del resto de la descripción."""
    etiquetas = re.findall(r"#[\wáéíóúñü]+", texto or "", flags=re.IGNORECASE)
    limpio = re.sub(r"(?:^|\s)#[\wáéíóúñü]+", "", texto or "", flags=re.IGNORECASE).strip()
    return limpio, etiquetas


def textos_por_red(carpeta: Path, fijos: list[str] | None = None) -> dict:
    """Títulos, descripción y hashtags para cada red social de un video ya hecho.

    Con el director (motores Claude y Masivo) usa lo que él escribió para cada red; si no, reparte la
    descripción del paquete. Los hashtags fijos del canal van primero en todas las redes.
    """
    fijos = list(fijos or [])

    def leer(nombre: str) -> str:
        archivo = carpeta / nombre
        return archivo.read_text(encoding="utf-8").strip() if archivo.is_file() else ""

    titulo = leer("titulo.txt")
    base_desc, base_tags = separar_hashtags(leer("descripcion.txt"))
    meta: dict = {}
    try:
        meta = json.loads((carpeta / "produccion" / "produccion.json").read_text(encoding="utf-8")).get(
            "publishing_metadata") or {}
    except (OSError, ValueError, AttributeError):
        meta = {}
    titulos = [str(t).strip() for t in meta.get("titles") or [] if str(t).strip()]
    if titulo and titulo not in titulos:
        titulos.insert(0, titulo)
    elif titulo:
        titulos.remove(titulo)
        titulos.insert(0, titulo)
    descripciones = meta.get("descriptions") or {}
    etiquetas = meta.get("hashtags") or {}
    redes = {}
    for red in REDES:
        desc, tags_desc = separar_hashtags(str(descripciones.get(red) or "")) if descripciones.get(red) else (base_desc, [])
        propias = [str(h) for h in etiquetas.get(red) or []] or tags_desc or base_tags
        if red == "youtube" and "#shorts" not in (h.lower() for h in propias):
            propias = [*propias, "#Shorts"]
        hashtags = unir_hashtags(fijos, propias)
        if red == "youtube" and "#shorts" in (h.lower() for h in hashtags):  # #Shorts siempre entra
            hashtags = [h for h in hashtags if h.lower() != "#shorts"][:MAX_HASHTAGS[red] - 1] + ["#Shorts"]
        hashtags = hashtags[:MAX_HASHTAGS.get(red, 15)]
        redes[red] = {"descripcion": desc, "hashtags": " ".join(hashtags),
                      "completo": (desc + "\n\n" + " ".join(hashtags)).strip()}
    return {"titulos": titulos or ([titulo] if titulo else []), "redes": redes,
            "comentario": str(meta.get("pinned_comment") or "").strip()}


def escribir_paquete(perfil: Perfil, carpeta: Path, tema: str, guion: str,
                     video: Path, textos: dict, uso_ia_voz: bool) -> Path:
    destino_video = carpeta / "video.mp4"
    shutil.copy2(video, destino_video)

    hashtags = unir_hashtags(perfil.hashtags_fijos, textos["hashtags"])
    investigacion = leer_investigacion(carpeta)
    titulos = [t for t in investigacion.get("titulos", []) if t]
    if titulos:
        textos = {**textos, "titulo": titulos[0]}
    descripcion = textos["descripcion"].strip()
    fuentes_txt = "\n".join(f"• {f['titulo']}: {f['url']}" for f in investigacion.get("fuentes", []) if f.get("url"))
    if fuentes_txt:
        descripcion = f"{descripcion}\n\nFuentes:\n{fuentes_txt}"
    if perfil.firma:
        descripcion = f"{descripcion}\n\n{perfil.firma.strip()}".strip()
    descripcion_completa = f"{descripcion}\n\n{' '.join(hashtags)}".strip()

    (carpeta / "titulo.txt").write_text(textos["titulo"], encoding="utf-8")
    (carpeta / "descripcion.txt").write_text(descripcion_completa, encoding="utf-8")
    (carpeta / "guion.txt").write_text(guion, encoding="utf-8")

    aviso_ia = (
        "[ ] Marcar 'Contenido alterado o sintético' = SÍ (la voz la generó una IA)"
        if uso_ia_voz else
        "[ ] Contenido alterado o sintético: tu voz es real; márcalo solo si el video "
        "muestra imágenes realistas creadas con IA"
    )
    (carpeta / "PARA_SUBIR.txt").write_text(
        f"CANAL: {perfil.nombre}\n"
        f"TEMA: {tema}\n\n"
        f"=== TÍTULO ===\n{textos['titulo']}\n\n"
        + ("=== OTROS TÍTULOS (para probar) ===\n" + "\n".join(titulos[1:]) + "\n\n" if len(titulos) > 1 else "")
        + resumen_verificacion(investigacion) +
        f"=== DESCRIPCIÓN (copiar todo) ===\n{descripcion_completa}\n\n"
        "=== ANTES DE PUBLICAR ===\n"
        "[ ] Mira el video completo: ¿los clips coinciden con lo que se dice?\n"
        "[ ] Revisa que los datos del guion sean correctos\n"
        f"{aviso_ia}\n"
        "[ ] Público: 'No, no es contenido para niños'\n"
        "[ ] Después de publicar, copia el link en el archivo link.txt\n",
        encoding="utf-8",
    )
    return destino_video


def resumen_verificacion(investigacion: dict) -> str:
    verificacion = investigacion.get("verificacion") or {}
    afirmaciones = verificacion.get("afirmaciones") or []
    if not afirmaciones:
        return ""
    lineas = [f"=== DATOS REVISADOS POR LA IA ({len(afirmaciones)}) ==="]
    for a in afirmaciones[:12]:
        marca = {"ok": "✓", "dudoso": "?", "falso": "✗"}.get(a.get("estado"), "·")
        extra = f" → corregido: {a['correccion']}" if a.get("estado") != "ok" and a.get("correccion") else ""
        lineas.append(f"{marca} {a['texto']}{extra}")
    critica = investigacion.get("critica") or {}
    if critica.get("promedio"):
        lineas.append(f"Nota del editor IA: {critica['promedio']}/10")
    return "\n".join(lineas) + "\n\n"


def gancho_de_tema(perfil: Perfil, tema: str) -> str:
    """Si el tema vino del buscador de ideas, usa su gancho como punto de partida."""
    try:
        from tirso.viral import ideas

        for idea in ideas.leer(perfil):
            if idea.get("tema") == tema:
                return str(idea.get("gancho", ""))
    except Exception:
        pass
    return ""


def guardar_info(carpeta: Path, info: dict) -> None:
    (carpeta / "info.json").write_text(
        json.dumps(info, ensure_ascii=False, indent=2), encoding="utf-8"
    )


def leer_info(carpeta: Path) -> dict:
    return json.loads((carpeta / "info.json").read_text(encoding="utf-8"))


def registrar(perfil: Perfil, tema: str, carpeta: Path, estado: str) -> None:
    historial = leer_historial(perfil)
    if tema not in historial["temas_usados"]:
        historial["temas_usados"].append(tema)
    historial["videos"] = [v for v in historial["videos"] if v.get("carpeta") != carpeta.name]
    historial["videos"].append({
        "fecha": datetime.now().isoformat(timespec="seconds"),
        "tema": tema,
        "carpeta": carpeta.name,
        "estado": estado,
    })
    guardar_historial(perfil, historial)


# ---------------------------------------------------------------------------
# Flujos principales
# ---------------------------------------------------------------------------

def escribir_guion(perfil: Perfil, tema: str, carpeta: Path | None = None, gancho: str = "") -> str:
    """Guion a la medida de la duración. Con modo viral: investiga, elige gancho, critica y verifica."""
    from tirso import guiones

    if perfil.viral:
        from tirso.viral import guion_viral

        try:
            resultado = guion_viral.crear(perfil, tema, gancho)
            if carpeta is not None:
                extra = {k: resultado[k] for k in ("gancho", "titulos", "fuentes", "verificacion", "critica")}
                (carpeta / "investigacion.json").write_text(json.dumps(extra, ensure_ascii=False, indent=1),
                                                            encoding="utf-8")
            if resultado["guion"].strip():
                return resultado["guion"]
        except Exception as exc:  # si algo falla, el guion simple sigue funcionando
            print(f"    ⚠ modo viral no disponible ({str(exc)[:120]}); se usa el guion simple")
    return guiones.escribir_guion(tema, perfil.nicho, perfil.duracion, perfil.idioma,
                                  perfil.instrucciones_guion, perfil.velocidad_voz)


def leer_investigacion(carpeta: Path) -> dict:
    try:
        return json.loads((carpeta / "investigacion.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def video_masivo(perfil: Perfil, tema: str, guion: str, carpeta: Path, audio: str, azar) -> Path:
    """Motor masivo (Claude dirige, el programa anima). Si falla y está permitido, usa el motor Estudio."""
    from tirso import claude
    from tirso.claude import masivo

    try:
        salida = masivo.hacer_video(perfil, tema, guion, carpeta, audio=audio)
        borrar_carpeta(carpeta / "claude")  # ocupa espacio; la producción ya se copió al paquete
        return salida
    except Exception as exc:
        if not claude.ajustes()["respaldo"]:
            raise
        print(f"    ⚠ motor masivo: {str(exc)[:300]}")
        print("    … se usa el motor Estudio para no perder el video")
        from tirso import estudio
        from tirso.claude import director

        if not guion:
            plan = director.leer_paquete(carpeta / "claude")
            guion = (plan[0] if plan else "") or escribir_guion(perfil, tema, carpeta, gancho_de_tema(perfil, tema))
        cancion = elegir_musica(perfil, azar)
        return estudio.hacer_video(perfil, tema, guion, carpeta, audio=audio, musica_propia=cancion or "")


def video_con_claude(perfil: Perfil, tema: str, guion: str, carpeta: Path, audio: str, azar) -> Path:
    """Motor Claude; si falla (sin sesión, límite del plan…) y está permitido, usa el motor Estudio.

    Con Claude Director activado y sin guion, el director escribe el guion; si falla, se usa la IA de textos.
    """
    from tirso import claude

    def respaldo() -> str:
        return escribir_guion(perfil, tema, carpeta, gancho_de_tema(perfil, tema))

    try:
        return claude.hacer_video(perfil, tema, guion, carpeta, audio=audio, guion_respaldo=respaldo)
    except Exception as exc:
        if not claude.ajustes()["respaldo"]:
            raise
        print(f"    ⚠ motor Claude: {str(exc)[:300]}")
        print("    … se usa el motor Estudio para no perder el video")
        from tirso import estudio
        from tirso.claude import director

        if not guion:
            plan = director.leer_paquete(carpeta / "claude")
            guion = (plan[0] if plan else "") or respaldo()

        cancion = elegir_musica(perfil, azar)
        return estudio.hacer_video(perfil, tema, guion, carpeta, audio=audio, musica_propia=cancion or "")


def terminar_video(perfil: Perfil, carpeta: Path, tema: str, guion: str,
                   audio: str, azar) -> Path:
    textos = None
    if perfil.motor == "masivo":
        from tirso.claude import director

        videos = [str(video_masivo(perfil, tema, guion, carpeta, audio, azar))]
        paquete = director.leer_paquete(carpeta)
        guion_final = (paquete[0] if paquete else "") or guion or leer_guion_usado(carpeta)
        return _cerrar_paquete(perfil, carpeta, tema, guion_final, videos, audio, paquete[1] if paquete else None)
    if perfil.motor == "claude":
        from tirso import claude
        from tirso.claude import director

        if not guion and not claude.ajustes()["director"]:
            guion = escribir_guion(perfil, tema, carpeta, gancho_de_tema(perfil, tema))
        videos = [str(video_con_claude(perfil, tema, guion, carpeta, audio, azar))]
        guion_final = guion
        paquete = director.leer_paquete(carpeta)  # el director ya escribió guion, títulos y descripciones
        if paquete:
            guion_final = paquete[0] or guion
            textos = paquete[1]
        elif not guion_final:
            guion_final = leer_guion_usado(carpeta)
        return _cerrar_paquete(perfil, carpeta, tema, guion_final, videos, audio, textos)
    if not guion:
        guion = escribir_guion(perfil, tema, carpeta, gancho_de_tema(perfil, tema))
    if perfil.motor == "estudio":
        from tirso import estudio

        cancion = elegir_musica(perfil, azar)
        videos = [str(estudio.hacer_video(perfil, tema, guion, carpeta, audio=audio, musica_propia=cancion or ""))]
        guion_final = guion
    else:
        musica = preparar_musica(perfil, azar)
        audio_mpt = audio
        if not audio and perfil.voz_proveedor == "elevenlabs":
            from tirso import estudio
            from tirso.estudio import voz as voz_estudio

            audio_mpt = str(voz_estudio.voz_elevenlabs(guion, estudio.ajustes_imagenes().get("elevenlabs_clave", ""),
                                                       perfil.voz_elevenlabs, _subcarpeta(carpeta, "elevenlabs"),
                                                       perfil.idioma,
                                                       perfil.velocidad_voz)[0])
        resultado = ejecutar_mpt(construir_argumentos(
            perfil, tema, guion=guion, audio=audio_mpt, musica=musica,
        ))
        videos = resultado.get("videos") or []
        if not videos:
            raise RuntimeError("MoneyPrinterTurbo terminó sin devolver un video")
        guion_final = resultado.get("script") or guion
    return _cerrar_paquete(perfil, carpeta, tema, guion_final, videos, audio, None)


def leer_guion_usado(carpeta: Path) -> str:
    """Guion que terminó usando el motor Claude (lo deja en claude/guion.txt)."""
    try:
        return (carpeta / "claude" / "guion.txt").read_text(encoding="utf-8").strip()
    except OSError:
        return ""


def _cerrar_paquete(perfil: Perfil, carpeta: Path, tema: str, guion_final: str, videos: list,
                    audio: str, textos: dict | None) -> Path:
    if textos is None:
        textos = generar_textos(tema, guion_final, perfil.idioma)
    video = escribir_paquete(perfil, carpeta, tema, guion_final, Path(videos[0]),
                             textos, uso_ia_voz=not audio)
    if perfil.motor in ("estudio", "claude", "masivo"):  # el paquete ya tiene su copia (video.mp4)
        (carpeta / "render.mp4").unlink(missing_ok=True)
    info = leer_info(carpeta) if (carpeta / "info.json").is_file() else {}
    info.setdefault("creado", datetime.now().isoformat(timespec="seconds"))
    info.update({"canal": perfil.id, "tema": tema, "estado": ESTADO_LISTO,
                 "titulo": textos["titulo"], "voz_real": bool(audio),
                 "listo": datetime.now().isoformat(timespec="seconds")})
    guardar_info(carpeta, info)
    registrar(perfil, tema, carpeta, ESTADO_LISTO)
    guardar_en_tirsodrive(perfil, carpeta)
    programar_publicacion(perfil, carpeta)
    return video


PUBLICAR_AL_TERMINAR = True  # «Generar sin publicar» lo apaga para esa tanda
# El Programador fija aquí a qué cuentas y cuándo se sube cada video de su tanda:
# {"lista": [(clave, red, nombre, canal)], "inmediato": bool, "aprobado": bool}
PUBLICACION_PROGRAMADOR: dict | None = None


def programar_publicacion(perfil: Perfil, carpeta: Path) -> None:
    """Si el canal publica solo, el video entra en la cola con su horario."""
    from tirso import publicar

    if PUBLICACION_PROGRAMADOR is not None and PUBLICAR_AL_TERMINAR:
        lista = PUBLICACION_PROGRAMADOR.get("lista") or []
        if not lista:
            print("    ⚠ el Programador no tiene cuentas elegidas: el video queda en Mis videos")
            return
        try:
            pub = publicar.programar(perfil, carpeta, inmediato=PUBLICACION_PROGRAMADOR.get("inmediato", True),
                                     aprobado=PUBLICACION_PROGRAMADOR.get("aprobado", True), lista=lista)
            print(f"    📅 se subirá a {len(lista)} cuenta(s) {pub['hora'].replace('T', ' a las ')}"
                  + ("" if pub["aprobado"] else " (cuando lo apruebes)"))
        except Exception as exc:  # noqa: BLE001
            print(f"    ⚠ no se pudo programar la publicación: {exc}")
        return
    if not PUBLICAR_AL_TERMINAR or not publicar.ajustes_canal(perfil)["auto"]:
        return
    if not publicar.destinos(perfil):
        print("    ⚠ el canal publica solo, pero no tiene cuentas conectadas: el video queda en Mis videos")
        return
    try:
        pub = publicar.programar(perfil, carpeta)
        print(f"    📅 se publicará {pub['hora'].replace('T', ' a las ')}"
              + ("" if pub["aprobado"] else " (cuando lo apruebes)"))
    except Exception as exc:  # noqa: BLE001 — el video ya está listo; publicar es aparte
        print(f"    ⚠ no se pudo programar la publicación: {exc}")


def guardar_en_tirsodrive(perfil: Perfil, carpeta: Path) -> None:
    """Sube el video con su título, descripción y hashtags al canal de TirsoDrive."""
    from tirso import tirsodrive

    try:
        tirsodrive.guardar_miniatura(carpeta / "video.mp4")
    except Exception:
        pass
    datos = tirsodrive.leer_config()
    if not datos or not datos.get("tgd", {}).get("auto", True):
        return
    try:
        destino = tirsodrive.ejecutar(lambda d: tirsodrive.subir_paquete(d, carpeta, perfil), datos)
        print(f"    ✓ Guardado en TirsoDrive ({destino['canal']})")
    except Exception as exc:  # el video queda listo igual; se puede reintentar desde el panel
        print(f"    ⚠ No se pudo guardar en TirsoDrive: {exc}")


def generar_para_canal(perfil: Perfil, cantidad: int, tema_forzado: str = "",
                       azar=None, avisar=None) -> list[Path]:
    azar = azar or random.Random()
    if perfil.modo_voz == "grabacion":  # ya no se graba la voz a mano: siempre voz IA
        perfil.modo_voz = "tts"
    historial = leer_historial(perfil)
    if tema_forzado:
        temas = [tema_forzado]
    else:
        temas = temas_pendientes(perfil, historial)[:cantidad]
    if not temas:
        print(f"  ⚠ {perfil.nombre}: no quedan temas nuevos. "
              f"Agrega más en {perfil.archivo_temas}")
        return []

    hechos: list[Path] = []
    from tirso import tiempos

    # Modo masivo: Claude dirige el siguiente tema mientras la PC dibuja el actual.
    cadena = None
    adelantadas: dict[int, Path] = {}
    if perfil.motor == "masivo" and perfil.modo_voz != "grabacion" and len(temas) > 1:
        from tirso.claude import masivo

        cadena = masivo.Cadena(perfil)

    for k, tema in enumerate(temas):
        print(f"  → {perfil.nombre}: «{tema}» (tiempo estimado {tiempos.texto(tiempos.estimar(perfil)['por_video'])})")
        inicio = time.monotonic()
        if cadena is not None:
            cadena.esperar()
        carpeta = adelantadas.pop(k, None) or nueva_carpeta(perfil, tema, datetime.now())
        if cadena is not None and k + 1 < len(temas):
            siguiente = nueva_carpeta(perfil, temas[k + 1], datetime.now())
            adelantadas[k + 1] = siguiente
            cadena.adelantar(temas[k + 1], siguiente)
        try:
            if perfil.modo_voz == "grabacion":
                guion = escribir_guion(perfil, tema, carpeta, gancho_de_tema(perfil, tema))
                (carpeta / "GUION_PARA_GRABAR.txt").write_text(
                    f"TEMA: {tema}\n\nLee este texto en voz alta y graba con el celular.\n"
                    "Guarda la grabación en esta carpeta con el nombre voz "
                    "(voz.m4a, voz.mp3 o voz.wav).\n"
                    "Después ejecuta COMPLETAR_GRABACIONES.bat\n\n"
                    f"--- GUION ---\n{guion}\n",
                    encoding="utf-8",
                )
                guardar_info(carpeta, {"canal": perfil.id, "tema": tema,
                                       "estado": ESTADO_ESPERANDO_VOZ, "guion": guion,
                                       "creado": datetime.now().isoformat(timespec="seconds")})
                registrar(perfil, tema, carpeta, ESTADO_ESPERANDO_VOZ)
                print(f"    ✓ Guion listo para grabar: {carpeta}")
                if avisar:
                    avisar.texto(f"🎙 {perfil.nombre}: nuevo guion para grabar\n\n"
                                 f"TEMA: {tema}\n\n{guion}")
            else:
                video = terminar_video(perfil, carpeta, tema, "", "", azar)
                tiempos.registrar(perfil, time.monotonic() - inicio, duracion_de(video, perfil))
                print(f"    ✓ Video listo en {tiempos.texto(time.monotonic() - inicio)}: {carpeta}")
                if avisar:
                    avisar.paquete(carpeta)
            hechos.append(carpeta)
        except Exception as exc:  # seguimos con el siguiente tema
            print(f"    ✗ Error con «{tema}»: {exc}")
            ERRORES.append(str(exc))
            borrar_carpeta(carpeta)
    if cadena is not None:
        cadena.esperar()
    for sobrante in adelantadas.values():
        borrar_carpeta(sobrante)
    return hechos


def borrar_carpeta(carpeta: Path) -> None:
    """Borra una carpeta de video quitando antes los atajos del motor Claude (nunca borra lo que enlazan)."""
    from tirso import claude

    claude.quitar_enlace(carpeta / "claude")
    claude.quitar_enlace(carpeta)
    shutil.rmtree(carpeta, ignore_errors=True)


def _subcarpeta(carpeta: Path, nombre: str) -> Path:
    destino = carpeta / nombre
    destino.mkdir(parents=True, exist_ok=True)
    return destino


def duracion_de(video: Path, perfil: Perfil) -> float:
    """Duración real del video (para medir la velocidad de la PC)."""
    try:
        import imageio_ffmpeg

        return float(imageio_ffmpeg.count_frames_and_secs(str(video))[1])
    except Exception:
        return float(perfil.duracion)


def buscar_voz(carpeta: Path) -> Path | None:
    for ext in EXTENSIONES_VOZ:
        candidato = carpeta / f"voz{ext}"
        if candidato.is_file():
            return candidato
    return None


def completar_grabaciones(perfiles: list[Perfil], azar=None, avisar=None,
                          solo_carpeta: str = "", voz_ia: bool = False) -> list[Path]:
    azar = azar or random.Random()
    hechos = []
    for perfil in perfiles:
        if not perfil.carpeta_salida.is_dir():
            continue
        for carpeta in sorted(p for p in perfil.carpeta_salida.iterdir() if p.is_dir()):
            info_archivo = carpeta / "info.json"
            if solo_carpeta and carpeta.name != solo_carpeta:
                continue
            if not info_archivo.is_file():
                continue
            info = leer_info(carpeta)
            if info.get("estado") != ESTADO_ESPERANDO_VOZ:
                continue
            voz = buscar_voz(carpeta)
            if not voz and not voz_ia:
                print(f"  … {carpeta.name}: falta la grabación (voz.m4a / voz.mp3 / voz.wav)")
                continue
            if voz:
                print(f"  → {perfil.nombre}: armando video con tu voz «{info['tema']}»")
            else:
                proveedor = "ElevenLabs" if perfil.voz_proveedor == "elevenlabs" else "voz IA gratis"
                print(f"  → {perfil.nombre}: armando video con {proveedor} «{info['tema']}»")
            try:
                terminar_video(perfil, carpeta, info["tema"], info.get("guion", ""),
                               str(voz) if voz else "", azar)
                print(f"    ✓ Video listo: {carpeta}")
                if avisar:
                    avisar.paquete(carpeta)
                hechos.append(carpeta)
            except Exception as exc:
                print(f"    ✗ Error: {exc}")
                ERRORES.append(str(exc))
    return hechos


def clave_youtube() -> str:
    import tomllib

    from tirso.configurar import CONFIG

    try:
        return tomllib.loads(CONFIG.read_text(encoding="utf-8")).get("tirso", {}).get("youtube_clave", "")
    except (OSError, tomllib.TOMLDecodeError):
        return ""


def buscar_ideas(perfiles: list[Perfil], solo_estadisticas: bool = False) -> int:
    from tirso.viral import estadisticas, ideas

    clave = clave_youtube()
    if clave:
        datos = estadisticas.actualizar(listar_perfiles(False), clave)
        print(f"  ✓ Estadísticas: {len(datos)} video(s) publicados con vistas")
    elif solo_estadisticas:
        print("  ⚠ Falta la clave de YouTube (Ajustes) para leer las vistas")
        return 1
    if solo_estadisticas:
        return 0
    total = 0
    for perfil in perfiles:
        print(f"→ {perfil.nombre}: buscando ideas")
        historial = leer_historial(perfil)
        usados = leer_temas(perfil) + historial.get("temas_usados", [])
        exitosos = [f"{v.get('titulo') or v['tema']} ({v.get('vistas', 0):,} vistas)"
                    for v in estadisticas.mejores(perfil.id)]
        try:
            nuevas = ideas.buscar(perfil, 15, clave, usados, exitosos, avisar=print)
        except Exception as exc:
            print(f"  ✗ {perfil.nombre}: {str(exc)[:200]}")
            ERRORES.append(str(exc))
            continue
        anteriores = [i for i in ideas.leer(perfil) if not es_parecido(i.get("tema", ""), [n["tema"] for n in nuevas])]
        ideas.guardar(perfil, sorted(nuevas + anteriores, key=lambda x: x.get("puntaje", 0), reverse=True))
        total += len(nuevas)
        for idea in nuevas[:3]:
            print(f"  ✓ {idea['puntaje']:.1f} · {idea['tema']}")
    print(f"Listo: {total} idea(s) nuevas.")
    return 0 if total or not ERRORES else 1


def mostrar_estado(perfiles: list[Perfil]) -> None:
    for perfil in perfiles:
        historial = leer_historial(perfil)
        pendientes = temas_pendientes(perfil, historial)
        esperando = sum(1 for v in historial["videos"] if v["estado"] == ESTADO_ESPERANDO_VOZ)
        print(f"• {perfil.nombre} [{perfil.id}] — voz: {perfil.modo_voz}, "
              f"{perfil.videos_por_dia}/día, temas pendientes: {len(pendientes)}, "
              f"esperando grabación: {esperando}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Genera videos por canal.")
    parser.add_argument("--canal", help="id del canal (nombre del archivo en tirso/canales)")
    parser.add_argument("--cantidad", type=int, help="videos a generar (por defecto videos_por_dia)")
    parser.add_argument("--tema", default="", help="usar este tema en lugar de la lista")
    parser.add_argument("--voz-ia", action="store_true",
                        help="con --completar: los guiones sin grabación se terminan con voz IA")
    parser.add_argument("--completar", action="store_true",
                        help="terminar los videos que ya tienen tu grabación de voz")
    parser.add_argument("--carpeta", default="",
                        help="con --completar: solo esta carpeta (nombre dentro de salida/<canal>)")
    parser.add_argument("--listar", action="store_true", help="mostrar canales y temas")
    parser.add_argument("--sin-telegram", action="store_true", help="no enviar nada a Telegram")
    parser.add_argument("--ideas", action="store_true", help="buscar ideas virales para los canales")
    parser.add_argument("--estadisticas", action="store_true", help="actualizar vistas de los videos publicados")
    parser.add_argument("--sin-publicar", action="store_true",
                        help="dejar los videos en la lista sin programar su publicación")
    args = parser.parse_args(argv)
    preparar_datos()

    try:
        perfiles = [buscar_perfil(args.canal)] if args.canal else listar_perfiles()
    except PerfilInvalido as exc:
        print(f"✗ {exc}")
        return 2
    if not perfiles:
        print("✗ No hay canales activos en tirso/canales/")
        return 2

    if args.listar:
        mostrar_estado(perfiles)
        return 0

    if args.ideas or args.estadisticas:
        return buscar_ideas(perfiles, solo_estadisticas=args.estadisticas and not args.ideas)

    avisar = None
    if not args.sin_telegram:
        from tirso.telegram import Telegram
        avisar = Telegram.desde_config()

    global PUBLICAR_AL_TERMINAR
    PUBLICAR_AL_TERMINAR = not args.sin_publicar
    if args.completar:
        hechos = completar_grabaciones(perfiles, avisar=avisar, solo_carpeta=args.carpeta, voz_ia=args.voz_ia)
    else:
        hechos = []
        for perfil in perfiles:
            cantidad = args.cantidad or perfil.videos_por_dia
            hechos += generar_para_canal(perfil, cantidad, args.tema, avisar=avisar)

    print(f"\nListo: {len(hechos)} elemento(s). Revisa la carpeta 'salida'.")
    return 0 if hechos or not ERRORES else 1


if __name__ == "__main__":
    raise SystemExit(main())
