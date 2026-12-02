"""Motor "Claude": tu Claude Pro dibuja cada video a la medida, con el método de los ejemplos.

Flujo (Director 2.0, activado por defecto):
tema → Claude Director investiga y escribe la producción (prompt de 25 secciones + JSON validado) →
voz final con el guion del director → los planos se ajustan a la voz real → Claude anima plano por
plano en Remotion (2.5D / 3D) → el programa compila y le manda fotogramas cada ~2 s y los tramos sin
movimiento para que se revise → video final a −14 LUFS + miniatura + paquete de publicación.

Sin director: guion de la IA de textos → voz → Claude dibuja con el método de los ejemplos.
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
NO_TOCAR = ("Raiz.jsx", "index.js", "Subs.jsx", "Capa.jsx", "util.js", "Cine.jsx", "Tres.jsx", "datos.json",
            "palabras.json")
INTOCABLES = ("Raiz.jsx", "index.js", "Subs.jsx", "Capa.jsx", "util.js", "Cine.jsx", "Tres.jsx")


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
            "respaldo": bool(tirso.get("claude_respaldo", True)), "cli": str(tirso.get("claude_cli", "") or ""),
            "director": bool(tirso.get("claude_director", True))}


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

EMOJI_SVG = Path(__file__).resolve().parent / "emoji_svg"  # Noto Emoji en SVG (Apache 2.0)
ENLACES = ("node_modules", "public/emoji/svg")


def enlazar(origen: Path, destino: Path) -> None:
    """Atajo a una carpeta (junction en Windows: no necesita permisos de administrador)."""
    if destino.exists() or destino.is_symlink():
        return
    destino.parent.mkdir(parents=True, exist_ok=True)
    if os.name == "nt":
        import _winapi

        _winapi.CreateJunction(str(origen), str(destino))
    else:
        destino.symlink_to(origen, target_is_directory=True)


def enlazar_modulos(proyecto: Path, modulos: Path) -> None:
    """node_modules del proyecto apunta al del motor Estudio (sin copiar 300 MB); los emojis, a emoji_svg."""
    enlazar(modulos, proyecto / "node_modules")
    if EMOJI_SVG.is_dir():
        enlazar(EMOJI_SVG, proyecto / "public" / "emoji" / "svg")


def quitar_enlace(proyecto: Path) -> None:
    """Quita los atajos (solo los atajos; el motor y los emojis quedan intactos)."""
    for nombre in ENLACES:
        enlace = proyecto / nombre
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


def copiar_plantilla(proyecto: Path) -> None:
    shutil.copytree(PLANTILLA, proyecto, dirs_exist_ok=True)


def preparar(perfil, tema: str, guion: str, proyecto: Path, palabras: list[dict], duracion: float,
             con_plan: bool = False) -> None:
    from tirso.estudio import render

    copiar_plantilla(proyecto)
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
             "cierre_seguir": momento_seguir(palabras), "produccion": con_plan}
    (proyecto / "src" / "datos.json").write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf-8")


def huella(proyecto: Path) -> dict:
    """Fecha de cambio de cada archivo editable (para saber si Claude cambió algo)."""
    return {p.name: p.stat().st_mtime_ns for p in (proyecto / "src").glob("*") if p.is_file() and p.name not in NO_TOCAR}


def restaurar_intocables(proyecto: Path) -> None:
    """Si Claude cambió algo que no debía (subtítulos, raíz…), vuelve a la versión de la plantilla."""
    for nombre in INTOCABLES:
        original = PLANTILLA / "src" / nombre
        actual = proyecto / "src" / nombre
        if original.is_file() and (not actual.is_file() or actual.read_bytes() != original.read_bytes()):
            shutil.copy2(original, actual)


# ---------------------------------------------------------------------------
# Revisión con fotogramas
# ---------------------------------------------------------------------------

PASO_REVISION = 2.0   # un fotograma cada ~2 s (Director 2.0)
DESFASE_MOVIMIENTO = 0.4  # segundo fotograma para medir si algo se mueve
UMBRAL_QUIETO = 1.2   # diferencia media de píxeles (0–255) por debajo de la cual el tramo se ve quieto


def segundos_revision(duracion: float, paso: float = PASO_REVISION) -> list[float]:
    n = max(4, int((duracion - 1.0) // paso) + 1)
    paso = max(0.8, (duracion - 1.0) / n)
    return [round(0.6 + i * paso, 2) for i in range(n) if 0.6 + i * paso < duracion - 0.2]


def sacar_fotos(proyecto: Path, duracion: float, carpeta: Path, movimiento: bool = False) -> dict:
    """Compila y saca fotogramas. Con movimiento=True saca además uno 0,4 s después de cada uno."""
    from tirso.estudio import render

    if carpeta.exists():
        shutil.rmtree(carpeta, ignore_errors=True)
    segundos = segundos_revision(duracion)
    if movimiento:
        segundos = sorted(set(segundos + [round(s + DESFASE_MOVIMIENTO, 2) for s in segundos
                                         if s + DESFASE_MOVIMIENTO < duracion - 0.1]))
    r = subprocess.run([render.node(), "revisar.mjs", str(carpeta), ",".join(str(s) for s in segundos), "0.3"],
                       cwd=proyecto, capture_output=True, text=True, encoding="utf-8", errors="replace",
                       timeout=900, creationflags=cli.SIN_VENTANA)
    lineas = [x for x in (r.stdout or "").splitlines() if x.strip().startswith("{")]
    try:
        return json.loads(lineas[-1]) if lineas else {"ok": False, "error": (r.stderr or "sin salida")[-3000:]}
    except ValueError:
        return {"ok": False, "error": (r.stdout or r.stderr or "")[-3000:]}


def separar_fotos(fotos: list[dict], duracion: float) -> tuple[list[dict], list[tuple[dict, dict]]]:
    """Devuelve (fotos de revisión, pares para medir movimiento)."""
    base = set(segundos_revision(duracion))
    principales = [f for f in fotos if round(f["segundo"], 2) in base]
    por_segundo = {round(f["segundo"], 2): f for f in fotos}
    pares = [(f, por_segundo[round(f["segundo"] + DESFASE_MOVIMIENTO, 2)]) for f in principales
             if round(f["segundo"] + DESFASE_MOVIMIENTO, 2) in por_segundo]
    return principales or fotos, pares


def tramos_quietos(pares: list[tuple[dict, dict]], umbral: float = UMBRAL_QUIETO) -> list[dict]:
    """Mide cuánto cambia la imagen en 0,4 s; los tramos casi idénticos se ven como diapositiva."""
    from PIL import Image, ImageChops, ImageStat

    quietos = []
    for a, b in pares:
        try:
            ia = Image.open(a["archivo"]).convert("L")
            ib = Image.open(b["archivo"]).convert("L").resize(ia.size)
        except OSError:
            continue
        cambio = ImageStat.Stat(ImageChops.difference(ia, ib)).mean[0]
        if cambio < umbral:
            quietos.append({"desde": a["segundo"], "hasta": b["segundo"], "cambio": round(cambio, 2)})
    return quietos


def hojas(fotos: list[dict], carpeta: Path, por_hoja: int = 12) -> list[Path]:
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

def prompt_inicial(perfil, tema: str, datos_extra: str = "", con_plan: bool = False) -> str:
    if con_plan:
        return (
            "Eres el animador de un canal de videos cortos. En esta carpeta hay un proyecto de video listo para "
            "dibujar y el plan aprobado del director.\n\n"
            "1. Lee METODO.md completo (sobre todo «Si hay un plan del director» y el estilo 2.5D).\n"
            "2. Lee produccion/produccion_sincronizada.json: storyboard plano por plano con los tiempos YA "
            "ajustados a la voz real. Lee también produccion/produccion.txt (dirección artística, personajes, "
            "escenarios, sonido y transiciones).\n"
            "3. Lee ejemplos/LEEME.md y el código de ejemplos/tierra/ (referencia de calidad).\n"
            "4. Lee src/datos.json y src/palabras.json, y src/Cine.jsx y src/Tres.jsx (herramientas listas).\n"
            "5. Escribe src/Video.jsx (y los archivos de escenas que necesites), src/claves.js y "
            "src/Miniatura.jsx (la portada del concepto elegido en thumbnail).\n\n"
            f"Tema del video: {tema}\n"
            f"Canal: {perfil.nombre} ({perfil.nicho})\n"
            f"{datos_extra}"
            "Implementa TODOS los planos en su tiempo, con profundidad (capas, luz, partículas, cámara en "
            "movimiento) y algo visual nuevo cada 1–2 segundos. "
            "Cuando termines, responde en una sola línea qué dibujaste y qué planos no pudiste hacer igual al plan."
        )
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


def prompt_revision(hojas_png: list[Path], ronda: int, quietos: list[dict] | None = None,
                    con_plan: bool = False) -> str:
    lista = "\n".join(f"- revision/{p.name}" for p in hojas_png)
    aviso = ""
    if quietos:
        tramos = ", ".join(f"{q['desde']:.1f}–{q['hasta']:.1f} s" for q in quietos[:12])
        aviso = (f"\nEl programa midió el movimiento y en estos momentos la imagen casi no cambia (se ve como "
                 f"diapositiva): {tramos}. Agrega movimiento de cámara, parallax, partículas o acción secundaria ahí.\n")
    plan = ("- ¿Cada plano de produccion/produccion_sincronizada.json se ve en su segundo, con su cámara, luz y "
            "efectos? ¿Hay profundidad (capas, desenfoque, luz) o se ve plano?\n") if con_plan else ""
    return (
        f"Tu video compiló. Estas hojas tienen fotogramas del video (el segundo está arriba a la izquierda de cada uno):\n{lista}\n\n"
        "Ábrelas con Read y revísalas como lo haría el dueño del canal, contra METODO.md:\n"
        "- ¿Algo importante queda debajo de los subtítulos (arriba) o fuera de la pantalla?\n"
        "- ¿Hay fotogramas vacíos, oscuros o donde no se entiende qué es cada cosa?\n"
        "- ¿Algo se ve roto (colores negros raros, piezas encimadas, texto cortado, cajas con bordes duros en transiciones)?\n"
        "- ¿Lo que se ve coincide con lo que dice la voz en ese segundo (mira src/palabras.json)?\n"
        "- ¿Se siente como un mundo continuo con movimiento, o como diapositivas?\n"
        f"{plan}{aviso}\n"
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


def cuadro_miniatura(proyecto: Path) -> int:
    """Cuadro del video que se usa de portada: el del plan masivo, el de datos.json o la mitad."""
    src = proyecto / "src"
    try:
        datos = json.loads((src / "datos.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        datos = {}
    duracion = float(datos.get("duracion") or 10)
    segundo = datos.get("miniatura_segundo")
    try:
        plan = json.loads((src / "plan.json").read_text(encoding="utf-8"))
        segundo = (plan.get("miniatura") or {}).get("segundo") or segundo
    except (OSError, ValueError):
        pass
    if segundo is None:
        segundo = duracion / 2
    return max(0, min(int(duracion * 30) - 1, round(float(segundo) * 30)))


def renderizar_miniatura(proyecto: Path, salida: Path) -> Path | None:
    """Portada del video (composición «Miniatura»). Si falla, el video sigue sin miniatura."""
    from tirso.estudio import render

    comando = [render.node(), str(render.MOTOR / "node_modules" / "@remotion" / "cli" / "remotion-cli.js"), "still",
               "src/index.js", "Miniatura", str(salida), f"--frame={cuadro_miniatura(proyecto)}", "--log=error",
               "--gl=swangle"]
    navegador = os.environ.get("TIRSO_CHROME")
    if navegador:
        comando.append(f"--browser-executable={navegador}")
    try:
        r = subprocess.run(comando, cwd=proyecto, capture_output=True, text=True, encoding="utf-8", errors="replace",
                           timeout=600, creationflags=cli.SIN_VENTANA)
    except (OSError, subprocess.TimeoutExpired):
        return None
    return salida if r.returncode == 0 and salida.is_file() else None


def versiones(config: dict) -> dict:
    """Datos para reproducir el video (versiones del programa, del motor y de Claude Code)."""
    from tirso.estudio import render

    info = {"tirso": (Path(__file__).resolve().parents[1] / "VERSION").read_text(encoding="utf-8").strip()
            if (Path(__file__).resolve().parents[1] / "VERSION").is_file() else "",
            "modelo_claude": config.get("modelo") or "predeterminado de tu plan",
            "revisiones": config.get("revisiones"), "director": config.get("director")}
    try:
        info["remotion"] = json.loads((render.MOTOR / "node_modules" / "remotion" / "package.json")
                                      .read_text(encoding="utf-8")).get("version", "")
    except (OSError, ValueError):
        info["remotion"] = ""
    ruta = cli.buscar(config.get("cli", ""))
    if ruta:
        try:
            r = subprocess.run([ruta, "--version"], capture_output=True, text=True, timeout=30,
                               env=cli.entorno(), creationflags=cli.SIN_VENTANA)
            info["claude_code"] = (r.stdout or "").strip()[:60]
        except (OSError, subprocess.TimeoutExpired):
            info["claude_code"] = ""
    return info


def hacer_video(perfil, tema: str, guion: str, carpeta: Path, audio: str = "", avisar=print,
                guion_respaldo=None) -> Path:
    """Crea carpeta/render.mp4 con el motor Claude y devuelve su ruta.

    Con el director activado, `guion` puede venir vacío: el director lo escribe. Si viene lleno (por
    ejemplo, una voz grabada), el director lo respeta palabra por palabra. `guion_respaldo` es una
    función que escribe un guion con la IA de textos si el director falla.
    """
    from tirso import estudio
    from tirso.claude import director
    from tirso.estudio import voz

    ok, motivo = disponible()
    if not ok:
        raise ErrorClaude(f"Motor Claude no disponible: {motivo}")
    config = ajustes()
    proyecto = carpeta / "claude"
    (proyecto / "public").mkdir(parents=True, exist_ok=True)
    copiar_plantilla(proyecto)

    plan = None
    if config["director"]:
        try:
            plan = director.dirigir(perfil, tema, proyecto, perfil.duracion, guion_fijo=guion, avisar=avisar,
                                    config=config)
            guion = guion or str(plan["script"]).strip()
        except ErrorClaude as exc:
            if "límite" in str(exc).lower():
                raise  # sin plan disponible tampoco se puede animar: que pase al respaldo
            avisar(f"    ⚠ director: {str(exc)[:200]}; se sigue sin director")
    if not guion:
        if guion_respaldo is None:
            raise ErrorClaude("No hay guion para el video")
        guion = guion_respaldo()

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
    try:
        preparar(perfil, tema, guion, proyecto, palabras, duracion, con_plan=plan is not None)
        if plan is not None:
            director.guardar_sincronizada(proyecto, plan, palabras, duracion)
        salida, calidad = _dibujar(proyecto, carpeta, perfil, tema, duracion, config, avisar, con_plan=plan is not None)
        if plan is not None:
            avisar("    … miniatura y paquete de publicación")
            renderizar_miniatura(proyecto, carpeta / "miniatura.png")
            director.entregables(proyecto, carpeta, {**calidad, "duracion_real_s": duracion}, versiones(config))
        return salida
    finally:
        quitar_enlace(proyecto)


def _dibujar(proyecto: Path, carpeta: Path, perfil, tema: str, duracion: float, config: dict, avisar,
             con_plan: bool = False) -> tuple[Path, dict]:
    sesion = str(uuid.uuid4())
    avisar("    … Claude está animando " + ("los planos del director (10–25 min)" if con_plan else "las escenas (5–15 min)"))
    cli.ejecutar(prompt_inicial(perfil, tema, con_plan=con_plan), proyecto, sesion, modelo=config["modelo"],
                 max_turnos=120 if con_plan else 80, tiempo=3000 if con_plan else 1800, avisar=avisar,
                 configurado=config["cli"])
    restaurar_intocables(proyecto)

    rondas = config["revisiones"]
    intentos_error = 0
    ronda = 0
    calidad: dict = {"rondas_revision": 0, "tramos_quietos": [], "notas_revision": ""}
    while True:
        avisar("    … compilando el borrador")
        fotos = sacar_fotos(proyecto, duracion, proyecto / "revision", movimiento=True)
        if not fotos.get("ok"):
            intentos_error += 1
            if intentos_error > 3:
                raise ErrorClaude("El video de Claude no compila: " + str(fotos.get("error", ""))[-300:])
            avisar("    … Claude corrige un error de compilación")
            cli.ejecutar(prompt_error(str(fotos.get("error", ""))), proyecto, sesion, reanudar=True,
                         modelo=config["modelo"], max_turnos=30, tiempo=900, avisar=avisar, configurado=config["cli"])
            restaurar_intocables(proyecto)
            continue
        principales, pares = separar_fotos(fotos["fotos"], duracion)
        quietos = tramos_quietos(pares)
        calidad["tramos_quietos"] = quietos
        calidad["fotogramas_revisados"] = len(principales)
        if ronda >= rondas:
            break
        ronda += 1
        antes = huella(proyecto)
        hojas_png = hojas(principales, proyecto / "revision")
        avisar(f"    … Claude revisa {len(principales)} fotogramas (ronda {ronda} de {rondas})"
               + (f"; {len(quietos)} tramos sin movimiento" if quietos else ""))
        respuesta = cli.ejecutar(prompt_revision(hojas_png, ronda, quietos, con_plan), proyecto, sesion,
                                 reanudar=True, modelo=config["modelo"], max_turnos=40, tiempo=1200, avisar=avisar,
                                 configurado=config["cli"])
        restaurar_intocables(proyecto)
        calidad["rondas_revision"] = ronda
        calidad["notas_revision"] = respuesta["texto"].strip()[:600]
        if huella(proyecto) == antes:  # no cambió nada: Claude lo dio por bueno
            break
        avisar(f"      Claude: {respuesta['texto'].strip()[:120]}")

    crudo = proyecto / "crudo.mp4"
    renderizar(proyecto, crudo, duracion, avisar)
    salida = normalizar_volumen(crudo, carpeta / "render.mp4")
    crudo.unlink(missing_ok=True)
    return salida, calidad
