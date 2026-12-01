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


def escribir_paquete(perfil: Perfil, carpeta: Path, tema: str, guion: str,
                     video: Path, textos: dict, uso_ia_voz: bool) -> Path:
    destino_video = carpeta / "video.mp4"
    shutil.copy2(video, destino_video)

    hashtags = unir_hashtags(perfil.hashtags_fijos, textos["hashtags"])
    descripcion = textos["descripcion"].strip()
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

def escribir_guion(perfil: Perfil, tema: str) -> str:
    """Guion a la medida de la duración elegida para el canal."""
    from tirso import guiones

    return guiones.escribir_guion(tema, perfil.nicho, perfil.duracion, perfil.idioma,
                                  perfil.instrucciones_guion, perfil.velocidad_voz)


def terminar_video(perfil: Perfil, carpeta: Path, tema: str, guion: str,
                   audio: str, azar) -> Path:
    if not guion:
        guion = escribir_guion(perfil, tema)
    if perfil.motor == "estudio":
        from tirso import estudio

        cancion = elegir_musica(perfil, azar)
        videos = [str(estudio.hacer_video(perfil, tema, guion, carpeta, audio=audio, musica_propia=cancion or ""))]
        guion_final = guion
    else:
        musica = preparar_musica(perfil, azar)
        resultado = ejecutar_mpt(construir_argumentos(
            perfil, tema, guion=guion, audio=audio, musica=musica,
        ))
        videos = resultado.get("videos") or []
        if not videos:
            raise RuntimeError("MoneyPrinterTurbo terminó sin devolver un video")
        guion_final = resultado.get("script") or guion
    textos = generar_textos(tema, guion_final, perfil.idioma)
    video = escribir_paquete(perfil, carpeta, tema, guion_final, Path(videos[0]),
                             textos, uso_ia_voz=not audio)
    if perfil.motor == "estudio":  # el paquete ya tiene su copia (video.mp4)
        (carpeta / "render.mp4").unlink(missing_ok=True)
    info = leer_info(carpeta) if (carpeta / "info.json").is_file() else {}
    info.setdefault("creado", datetime.now().isoformat(timespec="seconds"))
    info.update({"canal": perfil.id, "tema": tema, "estado": ESTADO_LISTO,
                 "titulo": textos["titulo"], "voz_real": bool(audio),
                 "listo": datetime.now().isoformat(timespec="seconds")})
    guardar_info(carpeta, info)
    registrar(perfil, tema, carpeta, ESTADO_LISTO)
    guardar_en_tirsodrive(perfil, carpeta)
    return video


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
    for tema in temas:
        print(f"  → {perfil.nombre}: «{tema}»")
        carpeta = nueva_carpeta(perfil, tema, datetime.now())
        try:
            if perfil.modo_voz == "grabacion":
                guion = escribir_guion(perfil, tema)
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
                terminar_video(perfil, carpeta, tema, "", "", azar)
                print(f"    ✓ Video listo: {carpeta}")
                if avisar:
                    avisar.paquete(carpeta)
            hechos.append(carpeta)
        except Exception as exc:  # seguimos con el siguiente tema
            print(f"    ✗ Error con «{tema}»: {exc}")
            ERRORES.append(str(exc))
            shutil.rmtree(carpeta, ignore_errors=True)
    return hechos


def buscar_voz(carpeta: Path) -> Path | None:
    for ext in EXTENSIONES_VOZ:
        candidato = carpeta / f"voz{ext}"
        if candidato.is_file():
            return candidato
    return None


def completar_grabaciones(perfiles: list[Perfil], azar=None, avisar=None,
                          solo_carpeta: str = "") -> list[Path]:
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
            if not voz:
                print(f"  … {carpeta.name}: falta la grabación (voz.m4a / voz.mp3 / voz.wav)")
                continue
            print(f"  → {perfil.nombre}: armando video con tu voz «{info['tema']}»")
            try:
                terminar_video(perfil, carpeta, info["tema"], info.get("guion", ""),
                               str(voz), azar)
                print(f"    ✓ Video listo: {carpeta}")
                if avisar:
                    avisar.paquete(carpeta)
                hechos.append(carpeta)
            except Exception as exc:
                print(f"    ✗ Error: {exc}")
                ERRORES.append(str(exc))
    return hechos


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
    parser.add_argument("--completar", action="store_true",
                        help="terminar los videos que ya tienen tu grabación de voz")
    parser.add_argument("--carpeta", default="",
                        help="con --completar: solo esta carpeta (nombre dentro de salida/<canal>)")
    parser.add_argument("--listar", action="store_true", help="mostrar canales y temas")
    parser.add_argument("--sin-telegram", action="store_true", help="no enviar nada a Telegram")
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

    avisar = None
    if not args.sin_telegram:
        from tirso.telegram import Telegram
        avisar = Telegram.desde_config()

    if args.completar:
        hechos = completar_grabaciones(perfiles, avisar=avisar, solo_carpeta=args.carpeta)
    else:
        hechos = []
        for perfil in perfiles:
            cantidad = args.cantidad or perfil.videos_por_dia
            hechos += generar_para_canal(perfil, cantidad, args.tema, avisar=avisar)

    print(f"\nListo: {len(hechos)} elemento(s). Revisa la carpeta 'salida'.")
    return 0 if hechos or not ERRORES else 1


if __name__ == "__main__":
    raise SystemExit(main())
