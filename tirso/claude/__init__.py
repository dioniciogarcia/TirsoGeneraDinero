"""Motor "Claude": tu Claude Pro dibuja cada video a la medida, con el método de los ejemplos.

Flujo: guion → voz (con el tiempo de cada palabra) → proyecto Remotion desde la plantilla →
Claude Code escribe las escenas → el programa compila y le manda fotogramas para que se revise
(1–2 rondas) → video final → volumen a −14 LUFS.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import tomllib
import uuid
from pathlib import Path

from tirso.claude import cli
from tirso.claude.cli import ErrorClaude

PLANTILLA = Path(__file__).resolve().parent / "plantilla"
NO_TOCAR = ("Raiz.jsx", "index.js", "Subs.jsx", "Capa.jsx", "util.js", "datos.json", "palabras.json")


def ajustes() -> dict:
    from tirso import configurar

    try:
        datos = tomllib.loads(configurar.CONFIG.read_text(encoding="utf-8")) if configurar.CONFIG.is_file() else {}
    except tomllib.TOMLDecodeError:
        datos = {}
    tirso = datos.get("tirso", {})
    try:
        revisiones = max(0, min(3, int(tirso.get("claude_revisiones", 2))))
    except (TypeError, ValueError):
        revisiones = 2
    return {"modelo": str(tirso.get("claude_modelo", "") or ""), "revisiones": revisiones,
            "respaldo": bool(tirso.get("claude_respaldo", True)), "cli": str(tirso.get("claude_cli", "") or "")}


def disponible() -> tuple[bool, str]:
    from tirso.estudio import render

    ok, motivo = render.disponible()
    if not ok:
        return False, motivo
    info = cli.estado(ajustes()["cli"])
    if not info["instalado"]:
        return False, "Claude Code no está instalado (Ajustes → Claude)"
    if not info["sesion"]:
        return False, "Claude Code no tiene la sesión iniciada (Ajustes → Claude)"
    return True, ""


# ---------------------------------------------------------------------------
# Proyecto
# ---------------------------------------------------------------------------

def enlazar_modulos(proyecto: Path, modulos: Path) -> None:
    """node_modules del proyecto apunta al del motor Estudio (sin copiar 300 MB)."""
    destino = proyecto / "node_modules"
    if destino.exists() or destino.is_symlink():
        return
    if os.name == "nt":
        import _winapi

        _winapi.CreateJunction(str(modulos), str(destino))  # no necesita permisos de administrador
    else:
        destino.symlink_to(modulos, target_is_directory=True)


def quitar_enlace(proyecto: Path) -> None:
    """Quita el atajo a node_modules (solo el atajo; el motor queda intacto)."""
    enlace = proyecto / "node_modules"
    try:
        if enlace.is_symlink() or (os.name == "nt" and getattr(os.path, "isjunction", lambda _: False)(enlace)):
            os.unlink(enlace) if enlace.is_symlink() else os.rmdir(enlace)
    except OSError:
        pass


def momento_seguir(palabras: list[dict]) -> float | None:
    for p in palabras:
        limpio = re.sub(r"[^\wáéíóúñü]", "", p["texto"].lower())
        if limpio.startswith(("sígueme", "sigueme", "síguenos", "siguenos", "follow", "suscríbete", "suscribete")):
            return round(p["ini"], 2)
    return None


def preparar(perfil, tema: str, guion: str, proyecto: Path, palabras: list[dict], duracion: float) -> None:
    from tirso.estudio import render

    shutil.copytree(PLANTILLA, proyecto, dirs_exist_ok=True)
    for fuente in (render.MOTOR / "public").glob("*.ttf"):
        shutil.copy2(fuente, proyecto / "public" / fuente.name)
    (proyecto / "package.json").write_text('{"private": true}\n', encoding="utf-8")
    enlazar_modulos(proyecto, render.MOTOR / "node_modules")
    (proyecto / "guion.txt").write_text(guion.strip() + "\n", encoding="utf-8")
    (proyecto / "src" / "palabras.json").write_text(json.dumps(palabras, ensure_ascii=False), encoding="utf-8")
    logo = perfil.logo_para(tema)
    nombre_logo = ""
    if logo:
        nombre_logo = "logo" + logo.suffix.lower()
        shutil.copy2(logo, proyecto / "public" / nombre_logo)
    datos = {"duracion": duracion, "ancho": 1080, "alto": 1920, "tema": tema, "canal": perfil.nombre,
             "nicho": perfil.nicho, "idioma": perfil.idioma, "logo": nombre_logo,
             "cierre_seguir": momento_seguir(palabras)}
    (proyecto / "src" / "datos.json").write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf-8")


def huella(proyecto: Path) -> dict:
    """Fecha de cambio de cada archivo editable (para saber si Claude cambió algo)."""
    return {p.name: p.stat().st_mtime_ns for p in (proyecto / "src").glob("*") if p.is_file() and p.name not in NO_TOCAR}


def restaurar_intocables(proyecto: Path) -> None:
    """Si Claude cambió algo que no debía (subtítulos, raíz…), vuelve a la versión de la plantilla."""
    for nombre in ("Raiz.jsx", "index.js", "Subs.jsx", "Capa.jsx", "util.js"):
        original = PLANTILLA / "src" / nombre
        actual = proyecto / "src" / nombre
        if original.is_file() and (not actual.is_file() or actual.read_bytes() != original.read_bytes()):
            shutil.copy2(original, actual)


# ---------------------------------------------------------------------------
# Revisión con fotogramas
# ---------------------------------------------------------------------------

def segundos_revision(duracion: float, n: int = 16) -> list[float]:
    paso = max(1.0, (duracion - 1.0) / n)
    return [round(0.6 + i * paso, 2) for i in range(n) if 0.6 + i * paso < duracion - 0.2]


def sacar_fotos(proyecto: Path, duracion: float, carpeta: Path) -> dict:
    from tirso.estudio import render

    if carpeta.exists():
        shutil.rmtree(carpeta, ignore_errors=True)
    segundos = segundos_revision(duracion)
    r = subprocess.run([render.node(), "revisar.mjs", str(carpeta), ",".join(str(s) for s in segundos), "0.3"],
                       cwd=proyecto, capture_output=True, text=True, encoding="utf-8", errors="replace",
                       timeout=900, creationflags=cli.SIN_VENTANA)
    lineas = [x for x in (r.stdout or "").splitlines() if x.strip().startswith("{")]
    try:
        return json.loads(lineas[-1]) if lineas else {"ok": False, "error": (r.stderr or "sin salida")[-3000:]}
    except ValueError:
        return {"ok": False, "error": (r.stdout or r.stderr or "")[-3000:]}


def hojas(fotos: list[dict], carpeta: Path, por_hoja: int = 8) -> list[Path]:
    """Une los fotogramas en hojas (4 columnas) con el segundo escrito encima."""
    from PIL import Image, ImageDraw

    salida = []
    for k in range(0, len(fotos), por_hoja):
        grupo = fotos[k:k + por_hoja]
        imagenes = [Image.open(f["archivo"]).convert("RGB") for f in grupo]
        w, h = imagenes[0].size
        cols = 4
        filas = (len(imagenes) + cols - 1) // cols
        hoja = Image.new("RGB", (w * cols, h * filas), "black")
        for i, (im, f) in enumerate(zip(imagenes, grupo)):
            dibujo = ImageDraw.Draw(im)
            dibujo.rectangle((0, 0, 92, 30), fill="black")
            dibujo.text((6, 8), f"{f['segundo']:.1f} s", fill="yellow")
            hoja.paste(im, ((i % cols) * w, (i // cols) * h))
        destino = carpeta / f"hoja{k // por_hoja + 1}.png"
        hoja.save(destino)
        salida.append(destino)
    return salida


# ---------------------------------------------------------------------------
# Instrucciones para Claude
# ---------------------------------------------------------------------------

def prompt_inicial(perfil, tema: str, datos_extra: str = "") -> str:
    return (
        "Eres el animador de un canal de videos cortos. En esta carpeta hay un proyecto de video listo para dibujar.\n\n"
        "1. Lee METODO.md completo y síguelo al pie de la letra. Es el estándar de calidad del canal.\n"
        "2. Lee ejemplos/LEEME.md y al menos un ejemplo completo (el más parecido al tema).\n"
        "3. Lee src/datos.json, guion.txt y src/palabras.json, y anota los golpes con su segundo exacto.\n"
        "4. Escribe src/Video.jsx (y los archivos de escenas que necesites) y src/claves.js.\n\n"
        f"Tema del video: {tema}\n"
        f"Canal: {perfil.nombre} ({perfil.nicho})\n"
        f"{datos_extra}"
        "Haz el video con la misma calidad que los ejemplos o mejor: mundo continuo, personajes con cara, "
        "un hilo visible y algo nuevo cada 1,5–3 segundos, sincronizado con la voz. "
        "Cuando termines, responde en una sola línea qué dibujaste."
    )


def prompt_error(error: str) -> str:
    return (
        "El programa intentó compilar tu video y falló con este error:\n\n"
        f"{error[-3000:]}\n\n"
        "Corrige el código (src/Video.jsx y tus otros archivos) para que compile. No edites Raiz.jsx, index.js, "
        "Subs.jsx, Capa.jsx ni util.js. Responde en una línea qué arreglaste."
    )


def prompt_revision(hojas_png: list[Path], ronda: int) -> str:
    lista = "\n".join(f"- revision/{p.name}" for p in hojas_png)
    return (
        f"Tu video compiló. Estas hojas tienen fotogramas del video (el segundo está arriba a la izquierda de cada uno):\n{lista}\n\n"
        "Ábrelas con Read y revísalas como lo haría el dueño del canal, contra METODO.md:\n"
        "- ¿Algo importante queda debajo de los subtítulos (arriba) o fuera de la pantalla?\n"
        "- ¿Hay fotogramas vacíos, oscuros o donde no se entiende qué es cada cosa?\n"
        "- ¿Algo se ve roto (colores negros raros, piezas encimadas, texto cortado, cajas con bordes duros en transiciones)?\n"
        "- ¿Lo que se ve coincide con lo que dice la voz en ese segundo (mira src/palabras.json)?\n"
        "- ¿Se siente como un mundo continuo con movimiento, o como diapositivas?\n\n"
        "Corrige todo lo que encuentres editando tus archivos. "
        + ("Si todo está bien, no cambies nada y responde solo: LISTO." if ronda > 1 else
           "Mejora lo que haga falta; si de verdad todo está bien, no cambies nada y responde solo: LISTO.")
    )


# ---------------------------------------------------------------------------
# Video final
# ---------------------------------------------------------------------------

def renderizar(proyecto: Path, salida: Path, duracion: float, avisar=print) -> Path:
    from tirso.estudio import render

    comando = [render.node(), str(render.MOTOR / "node_modules" / "@remotion" / "cli" / "remotion-cli.js"), "render",
               "src/index.js", "Video", str(salida), f"--concurrency={render.hilos()}", "--log=error", "--crf=20",
               "--gl=swangle"]
    navegador = os.environ.get("TIRSO_CHROME")
    if navegador:
        comando.append(f"--browser-executable={navegador}")
    avisar(f"    … dibujando el video final ({duracion:.0f} s); esto tarda unos minutos")
    proceso = subprocess.run(comando, cwd=proyecto, capture_output=True, text=True, encoding="utf-8", errors="replace",
                             creationflags=cli.SIN_VENTANA)
    if proceso.returncode != 0 or not salida.is_file():
        ultimo = [x for x in (proceso.stderr or proceso.stdout or "").splitlines() if x.strip()]
        raise RuntimeError("El motor de video falló: " + (ultimo[-1][:300] if ultimo else "sin detalle"))
    return salida


def normalizar_volumen(entrada: Path, salida: Path) -> Path:
    from tirso.estudio import sonidos

    r = subprocess.run([sonidos.ffmpeg(), "-y", "-loglevel", "error", "-i", str(entrada), "-c:v", "copy",
                        "-af", "loudnorm=I=-14:TP=-1.2:LRA=9", "-ar", "48000", str(salida)],
                       capture_output=True, text=True, encoding="utf-8", errors="replace", creationflags=cli.SIN_VENTANA)
    if r.returncode != 0 or not salida.is_file():
        shutil.copy2(entrada, salida)  # si falla, el video sigue sirviendo con su volumen original
    return salida


def hacer_video(perfil, tema: str, guion: str, carpeta: Path, audio: str = "", avisar=print) -> Path:
    """Crea carpeta/render.mp4 con el motor Claude y devuelve su ruta."""
    from tirso import estudio
    from tirso.estudio import voz

    ok, motivo = disponible()
    if not ok:
        raise ErrorClaude(f"Motor Claude no disponible: {motivo}")
    config = ajustes()
    proyecto = carpeta / "claude"
    (proyecto / "public").mkdir(parents=True, exist_ok=True)

    avisar("    … voz")
    publico = proyecto / "public"
    if audio:
        _, palabras = voz.voz_grabada(guion, Path(audio), publico, perfil.idioma)
    elif perfil.voz_proveedor == "elevenlabs":
        _, palabras = voz.voz_elevenlabs(guion, estudio.ajustes_imagenes().get("elevenlabs_clave", ""),
                                         perfil.voz_elevenlabs, publico, perfil.idioma, perfil.velocidad_voz)
    else:
        _, palabras = voz.voz_automatica(guion, perfil.voz, perfil.velocidad_voz, publico, perfil.idioma)
    fin_voz = palabras[-1]["fin"] if palabras else 5.0
    duracion = round(fin_voz + 1.6, 2)
    preparar(perfil, tema, guion, proyecto, palabras, duracion)

    try:
        return _dibujar(proyecto, carpeta, perfil, tema, duracion, config, avisar)
    finally:
        quitar_enlace(proyecto)


def _dibujar(proyecto: Path, carpeta: Path, perfil, tema: str, duracion: float, config: dict, avisar) -> Path:
    sesion = str(uuid.uuid4())
    avisar("    … Claude está dibujando las escenas (5–15 min)")
    cli.ejecutar(prompt_inicial(perfil, tema), proyecto, sesion, modelo=config["modelo"], max_turnos=80,
                 tiempo=1800, avisar=avisar, configurado=config["cli"])
    restaurar_intocables(proyecto)

    rondas = config["revisiones"]
    intentos_error = 0
    ronda = 0
    while True:
        avisar("    … compilando el borrador")
        fotos = sacar_fotos(proyecto, duracion, proyecto / "revision")
        if not fotos.get("ok"):
            intentos_error += 1
            if intentos_error > 3:
                raise ErrorClaude("El video de Claude no compila: " + str(fotos.get("error", ""))[-300:])
            avisar("    … Claude corrige un error de compilación")
            cli.ejecutar(prompt_error(str(fotos.get("error", ""))), proyecto, sesion, reanudar=True,
                         modelo=config["modelo"], max_turnos=30, tiempo=900, avisar=avisar, configurado=config["cli"])
            restaurar_intocables(proyecto)
            continue
        if ronda >= rondas:
            break
        ronda += 1
        antes = huella(proyecto)
        hojas_png = hojas(fotos["fotos"], proyecto / "revision")
        avisar(f"    … Claude revisa los fotogramas (ronda {ronda} de {rondas})")
        respuesta = cli.ejecutar(prompt_revision(hojas_png, ronda), proyecto, sesion, reanudar=True,
                                 modelo=config["modelo"], max_turnos=40, tiempo=1200, avisar=avisar,
                                 configurado=config["cli"])
        restaurar_intocables(proyecto)
        if huella(proyecto) == antes:  # no cambió nada: Claude lo dio por bueno
            break
        avisar(f"      Claude: {respuesta['texto'].strip()[:120]}")

    crudo = proyecto / "crudo.mp4"
    renderizar(proyecto, crudo, duracion, avisar)
    salida = normalizar_volumen(crudo, carpeta / "render.mp4")
    crudo.unlink(missing_ok=True)
    return salida
