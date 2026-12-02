"""Claude Director 2.0: con solo el tema, Claude investiga y escribe la producción completa.

Etapas (ver plantilla/director/INSTRUCCIONES_MAESTRAS.md):
1. Director: Claude (con búsqueda web) escribe produccion/produccion.txt (25 secciones) y
   produccion/produccion.json (contrato validado por este módulo).
2. El programa valida el contrato (duración del guion, planos, fuentes, puntaje ≥ 90…) y, si algo
   falla, le devuelve la lista a Claude para que lo corrija (hasta 3 veces).
3. Con la voz final ya grabada, `sincronizar` ajusta los tiempos de cada plano a las palabras reales.
4. El animador dibuja el video plano por plano y, al final, `entregables` guarda el paquete.

Uso de prueba (solo el prompt, sin dibujar el video):
    python -m tirso.claude.director --tema "¿Qué pasaría si…?" [--segundos 60] [--salida carpeta]
Marcar un video aprobado como referencia para los siguientes:
    python -m tirso.claude.director --referencia <carpeta_del_video>
"""

from __future__ import annotations

import argparse
import difflib
import json
import re
import shutil
import unicodedata
import uuid
from datetime import datetime
from pathlib import Path

from tirso.claude import cli
from tirso.claude.cli import ErrorClaude

PLANTILLA = Path(__file__).resolve().parent / "plantilla"
MAXIMOS = {"gancho": 15, "interes": 10, "narrativa": 15, "variedad_visual": 15, "direccion": 15,
           "retencion": 10, "sonido": 5, "precision": 10, "viabilidad": 5}
CAMPOS = ("schema_version", "video_id", "topic", "language", "duration_target_s", "hook_candidates", "hook",
          "script", "sources", "scenario_assumptions", "style_profile", "character_bible", "assets",
          "audio_config", "technical_config", "shots", "thumbnail", "publishing_metadata", "evaluation",
          "deliverables")
CAMPOS_MASIVO = ("schema_version", "video_id", "topic", "language", "duration_target_s", "hook", "script", "sources",
                 "shots", "thumbnail", "publishing_metadata", "evaluation")
CAMPOS_PLANO = ("shot_id", "scene_id", "start_time", "end_time", "narration", "environment", "characters",
                "action", "secondary_action", "composition", "camera_type", "camera_movement",
                "character_motion", "environment_motion", "lighting", "palette", "animation_style",
                "visual_effects", "sound_effects", "subtitles", "on_screen_text", "transition",
                "emotional_goal", "required_assets", "rendering_method")
# Campos de plano que deben tener texto concreto (los demás pueden ir vacíos si no aplica).
CAMPOS_PLANO_LLENOS = ("environment", "action", "secondary_action", "composition", "camera_type",
                       "camera_movement", "environment_motion", "lighting", "animation_style", "transition",
                       "emotional_goal", "rendering_method")
RELLENOS = {"…", "...", "-", "—", "igual", "idem", "ídem", "igual que el anterior", "n/a", "tbd", "pendiente"}
METODOS = {"svg", "three", "mixto"}

# Modo masivo: lo que sabe dibujar el motor propio (debe coincidir con src/masivo/*.jsx y director/CATALOGO.md).
ESCENAS = {"pregunta", "objeto", "objetos", "dato", "comparacion", "grafico", "lista", "pantalla", "personaje", "interior",
           "ciudad", "naturaleza", "oceano", "espacio", "micro", "cuerpo", "linea_tiempo", "alerta", "cierre"}
CAMARAS = {"fijo", "dolly_in", "dolly_out", "paneo_der", "paneo_izq", "grua_arriba", "grua_abajo", "orbita", "empuje",
           "temblor"}
EFECTOS = {"particulas", "polvo", "chispas", "brasas", "nieve", "lluvia", "burbujas", "confeti", "rayos", "niebla", "humo",
           "brillo", "destello", "temblor"}
TRANSICIONES = {"corte", "zoom", "barrido", "giro", "fundido", "destello"}
SONIDOS = {"whoosh", "pop", "ding", "boom", "clic", "tic", "temblor", "alerta", "viento", "rugido"}
CAMPOS_PLANO_MASIVO = ("shot_id", "start_time", "end_time", "narration", "escena", "parametros", "camara", "transicion")
OBLIGATORIOS = {"pregunta": "texto", "objeto": "emoji", "objetos": "emojis", "dato": "valor", "comparacion": "a",
                "grafico": "valores", "lista": "items", "linea_tiempo": "eventos"}
SECCIONES = 25
INTENTOS = 3


# ---------------------------------------------------------------------------
# Carpeta de aprendizaje (registro y referencias)
# ---------------------------------------------------------------------------

def carpeta_aprendizaje() -> Path:
    from tirso import perfiles

    base = perfiles.CARPETA_DATOS if perfiles.CARPETA_DATOS else perfiles.RAIZ_PROYECTO / "claude_cache"
    destino = Path(base) / "claude"
    destino.mkdir(parents=True, exist_ok=True)
    return destino


def registrar(entrada: dict) -> None:
    """Agrega una línea al registro de aprendizaje (registro.jsonl)."""
    entrada = {"fecha": datetime.now().isoformat(timespec="seconds"), **entrada}
    try:
        with (carpeta_aprendizaje() / "registro.jsonl").open("a", encoding="utf-8") as f:
            f.write(json.dumps(entrada, ensure_ascii=False) + "\n")
    except OSError:
        pass


def ultimos_registros(n: int = 8) -> list[dict]:
    archivo = carpeta_aprendizaje() / "registro.jsonl"
    if not archivo.is_file():
        return []
    salida = []
    for linea in archivo.read_text(encoding="utf-8", errors="replace").splitlines()[-n:]:
        try:
            salida.append(json.loads(linea))
        except ValueError:
            continue
    return salida


def marcar_referencia(carpeta_video: Path) -> Path:
    """Guarda la producción de un video aprobado como referencia para los siguientes."""
    carpeta_video = Path(carpeta_video)
    origen = carpeta_video / "produccion"
    if not (origen / "produccion.json").is_file():
        raise FileNotFoundError(f"No encontré produccion/produccion.json en {carpeta_video}")
    destino = carpeta_aprendizaje() / "referencias" / carpeta_video.name
    destino.mkdir(parents=True, exist_ok=True)
    for nombre in ("produccion.txt", "produccion.json"):
        if (origen / nombre).is_file():
            shutil.copy2(origen / nombre, destino / nombre)
    calidad = carpeta_video / "calidad.json"
    if calidad.is_file():
        shutil.copy2(calidad, destino / "calidad.json")
    registrar({"evento": "referencia", "video": carpeta_video.name})
    return destino


# ---------------------------------------------------------------------------
# Límites y validación del contrato
# ---------------------------------------------------------------------------

def limites(duracion: float, idioma: str = "es", velocidad: float = 1.0, modo: str = "premium") -> dict:
    from tirso import guiones

    objetivo = guiones.palabras_objetivo(int(round(duracion)), idioma, velocidad)
    masivo = modo == "masivo"
    return {"duracion": int(round(duracion)), "objetivo": objetivo, "modo": modo,
            "min_palabras": round(objetivo * 0.85), "max_palabras": round(objetivo * 1.12),
            "min_planos": max(8, round(duracion * (0.38 if masivo else 0.45))),
            "max_planos": max(16, round(duracion * (0.75 if masivo else 0.8)))}


def normalizar(texto: str) -> list[str]:
    sin_acentos = unicodedata.normalize("NFKD", texto.lower())
    sin_acentos = "".join(c for c in sin_acentos if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9ñ]+", sin_acentos)


def _vacio(valor) -> bool:
    if valor is None:
        return True
    if isinstance(valor, str):
        return valor.strip().lower() in RELLENOS or not valor.strip()
    if isinstance(valor, (list, dict)):
        return len(valor) == 0
    return False


def _numero(valor) -> float | None:
    try:
        return float(valor)
    except (TypeError, ValueError):
        return None


def validar(datos: dict, lim: dict, guion_fijo: str = "") -> list[str]:
    """Devuelve la lista de problemas del contrato (vacía si todo está bien)."""
    from tirso import guiones

    if not isinstance(datos, dict):
        return ["produccion.json no es un objeto JSON"]
    campos = CAMPOS_MASIVO if lim.get("modo") == "masivo" else CAMPOS
    problemas = [f"falta el campo «{c}»" for c in campos if c not in datos]

    guion = str(datos.get("script") or "")
    palabras = guiones.contar_palabras(guion)
    if palabras < lim["min_palabras"] or palabras > lim["max_palabras"]:
        problemas.append(f"el guion (script) tiene {palabras} palabras; debe tener entre {lim['min_palabras']} y "
                         f"{lim['max_palabras']} para durar ~{lim['duracion']} s. "
                         + ("Recórtalo (quita frases del medio, conserva gancho y cierre)." if palabras > lim["max_palabras"]
                            else "Agrega contenido útil, no relleno."))
    if guion_fijo and difflib.SequenceMatcher(None, normalizar(guion), normalizar(guion_fijo)).ratio() < 0.97:
        problemas.append("el script debe ser EXACTAMENTE el guion de director/guion_fijo.txt (la voz ya está grabada)")

    planos = datos.get("shots") if isinstance(datos.get("shots"), list) else []
    if not planos:
        problemas.append("no hay planos (shots)")
    elif not lim["min_planos"] <= len(planos) <= lim["max_planos"]:
        problemas.append(f"hay {len(planos)} planos; deben ser entre {lim['min_planos']} y {lim['max_planos']}")
    anterior_fin = 0.0
    for i, p in enumerate(planos):
        nombre = (p.get("shot_id") if isinstance(p, dict) else None) or f"plano {i + 1}"
        if not isinstance(p, dict):
            problemas.append(f"{nombre}: no es un objeto")
            continue
        if lim.get("modo") == "masivo":
            problemas += problemas_plano_masivo(p, nombre)
        else:
            faltan = [c for c in CAMPOS_PLANO if c not in p]
            if faltan:
                problemas.append(f"{nombre}: faltan campos {', '.join(faltan)}")
            vacios = [c for c in CAMPOS_PLANO_LLENOS if c in p and _vacio(p[c])]
            if vacios:
                problemas.append(f"{nombre}: campos sin contenido concreto: {', '.join(vacios)}")
            if not isinstance(p.get("palette"), list) or not p.get("palette"):
                problemas.append(f"{nombre}: palette debe ser una lista de colores")
            if str(p.get("rendering_method", "")).strip().lower() not in METODOS:
                problemas.append(f"{nombre}: rendering_method debe ser svg, three o mixto")
        ini, fin = _numero(p.get("start_time")), _numero(p.get("end_time"))
        if ini is None or fin is None or fin <= ini:
            problemas.append(f"{nombre}: start_time/end_time inválidos")
            continue
        if abs(ini - anterior_fin) > 0.05:
            problemas.append(f"{nombre}: empieza en {ini} s pero el plano anterior termina en {anterior_fin} s "
                             "(deben ser contiguos, sin huecos ni solapamientos)")
        if fin - ini > 4.0:
            problemas.append(f"{nombre}: dura {fin - ini:.1f} s; máximo 4 s por plano (algo nuevo cada 1–2 s)")
        anterior_fin = fin
    if planos and not (lim["duracion"] * 0.8 <= anterior_fin <= lim["duracion"] * 1.25):
        problemas.append(f"el último plano termina en {anterior_fin} s; debe terminar cerca de {lim['duracion']} s")

    if lim.get("modo") == "masivo" and planos:
        escenas = [str(p.get("escena", "")) for p in planos if isinstance(p, dict)]
        if len(set(escenas)) < 7:
            problemas.append(f"solo hay {len(set(escenas))} escenas distintas; usa al menos 7 del catálogo")
        for k in range(len(escenas) - 2):
            if escenas[k] == escenas[k + 1] == escenas[k + 2]:
                problemas.append(f"la escena «{escenas[k]}» se repite 3 planos seguidos (desde el plano {k + 1}); varía")
                break
        if escenas[-1] != "cierre":
            problemas.append("el último plano debe ser la escena «cierre»")

    narracion = " ".join(str(p.get("narration") or "") for p in planos if isinstance(p, dict))
    if guion and planos:
        parecido = difflib.SequenceMatcher(None, normalizar(narracion), normalizar(guion)).ratio()
        if parecido < 0.9:
            problemas.append(f"los textos «narration» de los planos no reproducen el script completo y en orden "
                             f"(coinciden al {round(parecido * 100)} %); repártelo sin omitir ni cambiar palabras")

    fuentes = [f for f in datos.get("sources") or [] if isinstance(f, dict) and str(f.get("url", "")).startswith("http")]
    if len(fuentes) < 2:
        problemas.append("faltan fuentes: al menos 2 con URL real")

    evaluacion = datos.get("evaluation") if isinstance(datos.get("evaluation"), dict) else {}
    puntajes = evaluacion.get("scores") if isinstance(evaluacion.get("scores"), dict) else {}
    total = 0.0
    for clave_p, maximo in MAXIMOS.items():
        valor = _numero(puntajes.get(clave_p))
        if valor is None:
            problemas.append(f"evaluation.scores: falta «{clave_p}»")
        elif not 0 <= valor <= maximo:
            problemas.append(f"evaluation.scores.{clave_p} = {valor}; el máximo es {maximo}")
        else:
            total += valor
    if puntajes and total < 90:
        problemas.append(f"la evaluación suma {total:g}/100; debe ser ≥ 90. Mejora el prompt donde perdió puntos "
                         "y vuelve a evaluar con honestidad (no subas puntajes sin cambiar nada)")

    meta = datos.get("publishing_metadata") if isinstance(datos.get("publishing_metadata"), dict) else {}
    if len([t for t in meta.get("titles") or [] if str(t).strip()]) < 5:
        problemas.append("publishing_metadata.titles: deben ser 5 títulos")
    for red in ("instagram", "tiktok", "youtube", "facebook"):
        if _vacio((meta.get("descriptions") or {}).get(red)):
            problemas.append(f"publishing_metadata.descriptions.{red} está vacío")
    miniatura = datos.get("thumbnail") if isinstance(datos.get("thumbnail"), dict) else {}
    if len(miniatura.get("concepts") or []) < 3:
        problemas.append("thumbnail.concepts: deben ser 3 conceptos")
    return problemas


def problemas_plano_masivo(p: dict, nombre: str) -> list[str]:
    problemas = []
    faltan = [c for c in CAMPOS_PLANO_MASIVO if c not in p]
    if faltan:
        problemas.append(f"{nombre}: faltan campos {', '.join(faltan)}")
    escena = str(p.get("escena", ""))
    if escena not in ESCENAS:
        problemas.append(f"{nombre}: la escena «{escena}» no existe en el catálogo")
    parametros = p.get("parametros")
    if not isinstance(parametros, dict):
        problemas.append(f"{nombre}: parametros debe ser un objeto")
    elif escena in OBLIGATORIOS and _vacio(parametros.get(OBLIGATORIOS[escena])):
        problemas.append(f"{nombre}: la escena «{escena}» necesita el parámetro «{OBLIGATORIOS[escena]}»")
    if str(p.get("camara", "")) not in CAMARAS:
        problemas.append(f"{nombre}: camara «{p.get('camara')}» no existe (usa: {', '.join(sorted(CAMARAS))})")
    if str(p.get("transicion", "")) not in TRANSICIONES:
        problemas.append(f"{nombre}: transicion «{p.get('transicion')}» no existe")
    malos = [e for e in p.get("efectos") or [] if e not in EFECTOS] + [x for x in p.get("sonidos") or [] if x not in SONIDOS]
    if malos:
        problemas.append(f"{nombre}: efectos o sonidos que no existen: {', '.join(map(str, malos))}")
    return problemas


def leer_produccion(proyecto: Path) -> tuple[dict | None, str]:
    archivo = proyecto / "produccion" / "produccion.json"
    if not archivo.is_file():
        return None, "no existe produccion/produccion.json"
    texto = archivo.read_text(encoding="utf-8", errors="replace").strip()
    texto = re.sub(r"^```(?:json)?\s*|\s*```$", "", texto)
    try:
        return json.loads(texto), ""
    except ValueError as exc:
        return None, f"produccion/produccion.json no es JSON válido ({exc})"


def problemas_txt(proyecto: Path) -> list[str]:
    archivo = proyecto / "produccion" / "produccion.txt"
    if not archivo.is_file():
        return ["no existe produccion/produccion.txt"]
    texto = archivo.read_text(encoding="utf-8", errors="replace")
    if len(texto) < 6000:
        return [f"produccion.txt es muy corto ({len(texto)} caracteres); debe tener las {SECCIONES} secciones completas "
                "y el storyboard plano por plano"]
    return []


# ---------------------------------------------------------------------------
# Instrucciones
# ---------------------------------------------------------------------------

def preparar(proyecto: Path, perfil, tema: str, lim: dict, guion_fijo: str = "") -> None:
    """Deja en proyecto/director/ el contrato con los números de este video y los datos del canal."""
    carpeta = proyecto / "director"
    carpeta.mkdir(parents=True, exist_ok=True)
    for archivo in ("CONTRATO.md", "CONTRATO_MASIVO.md"):
        contrato = (PLANTILLA / "director" / archivo).read_text(encoding="utf-8")
        for nombre in ("min_palabras", "max_palabras", "duracion", "min_planos", "max_planos"):
            contrato = contrato.replace("{" + nombre + "}", str(lim[nombre]))
        (carpeta / archivo).write_text(contrato, encoding="utf-8")
    canal = {"tema": tema, "canal": perfil.nombre, "nicho": perfil.nicho, "idioma": perfil.idioma,
             "duracion_objetivo_s": lim["duracion"], "palabras_objetivo": lim["objetivo"],
             "instrucciones_del_canal": getattr(perfil, "instrucciones_guion", "") or ""}
    (carpeta / "canal.json").write_text(json.dumps(canal, ensure_ascii=False, indent=1), encoding="utf-8")
    if guion_fijo:
        (carpeta / "guion_fijo.txt").write_text(guion_fijo.strip() + "\n", encoding="utf-8")
    # Aprendizaje: últimos videos y referencias marcadas por el usuario.
    registros = ultimos_registros()
    if registros:
        (carpeta / "registro_reciente.json").write_text(json.dumps(registros, ensure_ascii=False, indent=1),
                                                        encoding="utf-8")
    referencias = carpeta_aprendizaje() / "referencias"
    if referencias.is_dir():
        for ref in sorted(referencias.iterdir())[-3:]:
            if (ref / "produccion.json").is_file():
                shutil.copytree(ref, carpeta / "referencias" / ref.name, dirs_exist_ok=True)
    (proyecto / "produccion").mkdir(exist_ok=True)


def prompt_director(tema: str, lim: dict, guion_fijo: bool) -> str:
    extra = ""
    if guion_fijo:
        extra = ("IMPORTANTE: la voz ya está grabada. El script debe ser EXACTAMENTE el texto de "
                 "director/guion_fijo.txt (no lo cambies); tu trabajo es la dirección del video.\n")
    if lim.get("modo") == "masivo":
        return (
            "Eres CLAUDE DIRECTOR 2.0 en MODO MASIVO: director creativo, guionista e investigador de un canal de "
            "videos cortos verticales. El programa anima solo con su biblioteca de escenas 2.5D; tú eliges y "
            "diriges cada plano.\n\n"
            "1. Lee director/CATALOGO.md (escenas, parámetros, cámaras, efectos, transiciones, sonidos).\n"
            "2. Lee director/CONTRATO_MASIVO.md y el ejemplo aprobado ejemplos/masivo/produccion.json.\n"
            "3. Lee director/canal.json y, si existe, director/registro_reciente.json.\n"
            "4. Investiga el tema con WebSearch/WebFetch (1–3 búsquedas). Guarda las fuentes con URL.\n"
            "5. Escribe SOLO produccion/produccion.json.\n\n"
            f"Tema: {tema}\n"
            f"Duración objetivo: {lim['duracion']} s → script entre {lim['min_palabras']} y {lim['max_palabras']} "
            "palabras (lo más importante: un guion largo hace un video largo).\n"
            f"Planos: entre {lim['min_planos']} y {lim['max_planos']}, contiguos, máximo 4 s cada uno, al menos 7 "
            "escenas distintas, el último es «cierre».\n"
            f"{extra}"
            "Haz un video que enganche: gancho fuerte en el primer segundo, un dato o giro cada 8–10 s, emojis "
            "exactos del tema, cámara distinta en planos seguidos. No dibujes nada, no generes la voz, no publiques. "
            "No prometas viralidad. Evalúa con la rúbrica /100 con honestidad (≥ 90). Responde al final en una "
            "línea: puntaje y número de planos."
        )
    return (
        "Eres CLAUDE DIRECTOR 2.0, director creativo, guionista, investigador y supervisor de calidad de un "
        "canal de videos cortos verticales.\n\n"
        "1. Lee director/INSTRUCCIONES_MAESTRAS.md completo: son tus instrucciones permanentes.\n"
        "2. Lee director/CONTRATO.md: dice exactamente qué archivos entregar y qué comprueba el programa.\n"
        "3. Lee director/canal.json (tema, canal, duración) y, si existen, director/registro_reciente.json "
        "(cómo salieron los últimos videos) y director/referencias/ (videos que el dueño aprobó).\n"
        "4. Lee ejemplos/tierra/produccion.txt y ejemplos/tierra/produccion.json: un video aprobado. El tuyo "
        "debe tener ese nivel o más detalle.\n"
        "5. Lee METODO.md para saber qué puede dibujar el animador (2.5D en SVG con capas, luz, partículas y "
        "cámara; 3D real con @remotion/three). No existe Blender.\n"
        "6. Investiga el tema con WebSearch/WebFetch (2–5 búsquedas bastan). Separa hechos, estimaciones e "
        "hipótesis y guarda las fuentes con su URL.\n"
        "7. Escribe produccion/produccion.txt (las 25 secciones) y produccion/produccion.json (el contrato).\n\n"
        f"Tema: {tema}\n"
        f"Duración objetivo: {lim['duracion']} s → el script debe tener entre {lim['min_palabras']} y "
        f"{lim['max_palabras']} palabras (es lo que más importa: un guion largo hace un video largo).\n"
        f"Planos: entre {lim['min_planos']} y {lim['max_planos']} (recomendado 30–40 por minuto), contiguos, "
        "con algo visual nuevo cada 1–2 s y todos sus campos.\n"
        f"{extra}"
        "Estilo: elige el que mejor sirva al tema (2.5D con profundidad es el estándar del canal; usa 3D real "
        "solo en planos donde aporte y sea viable).\n\n"
        "En esta etapa NO dibujes el video, NO generes la voz, NO publiques nada ni uses servicios de pago: "
        "el programa hace esas partes después con tu plan (la voz final se graba con tu script y luego el "
        "programa ajusta los tiempos de tus planos a la voz real). No prometas viralidad.\n"
        "Antes de terminar, evalúa el prompt con la rúbrica /100 con honestidad; si da menos de 90, corrígelo y "
        "vuelve a evaluar. Responde al final en una sola línea: puntaje y número de planos."
    )


def prompt_correccion(problemas: list[str]) -> str:
    lista = "\n".join(f"- {p}" for p in problemas[:40])
    return (
        "El programa revisó produccion/produccion.json y produccion/produccion.txt y encontró esto:\n"
        f"{lista}\n\n"
        "Corrige los dos archivos (que sigan diciendo lo mismo entre sí). No cambies lo que ya está bien. "
        "Responde en una línea qué corregiste."
    )


# ---------------------------------------------------------------------------
# Etapa del director
# ---------------------------------------------------------------------------

def dirigir(perfil, tema: str, proyecto: Path, duracion: float, guion_fijo: str = "", avisar=print,
            config: dict | None = None, modo: str = "premium") -> dict:
    """Claude escribe y corrige la producción hasta que el contrato es válido. Devuelve el JSON."""
    if config is None:
        from tirso import claude

        config = claude.ajustes()
    lim = limites(duracion, perfil.idioma, getattr(perfil, "velocidad_voz", 1.0), modo)
    preparar(proyecto, perfil, tema, lim, guion_fijo)
    sesion = str(uuid.uuid4())
    masivo = modo == "masivo"
    avisar("    … Claude Director investiga el tema y " + ("elige las escenas (3–8 min)" if masivo
                                                         else "escribe la producción (5–15 min)"))
    respuesta = cli.ejecutar(prompt_director(tema, lim, bool(guion_fijo)), proyecto, sesion,
                             modelo=config.get("modelo", ""), max_turnos=40 if masivo else 70,
                             tiempo=1500 if masivo else 2400, avisar=avisar,
                             configurado=config.get("cli", ""), herramientas=cli.HERRAMIENTAS_DIRECTOR)
    for intento in range(1, INTENTOS + 1):
        datos, error = leer_produccion(proyecto)
        problemas = [error] if error else validar(datos, lim, guion_fijo)
        if not masivo:
            problemas += problemas_txt(proyecto)
        if not problemas:
            avisar(f"      ✓ producción aprobada: {len(datos['shots'])} planos, "
                   f"{sum(float(v) for v in datos['evaluation']['scores'].values()):g}/100")
            (proyecto / "produccion" / "validacion.json").write_text(
                json.dumps({"ok": True, "intentos": intento, "limites": lim}, ensure_ascii=False, indent=1),
                encoding="utf-8")
            return datos
        if intento == INTENTOS:
            break
        avisar(f"      el programa encontró {len(problemas)} detalles; Claude los corrige (intento {intento + 1})")
        respuesta = cli.ejecutar(prompt_correccion(problemas), proyecto, sesion, reanudar=True,
                                 modelo=config.get("modelo", ""), max_turnos=30, tiempo=1200, avisar=avisar,
                                 configurado=config.get("cli", ""), herramientas=cli.HERRAMIENTAS_DIRECTOR)
    (proyecto / "produccion" / "validacion.json").write_text(
        json.dumps({"ok": False, "problemas": problemas, "ultima_respuesta": respuesta.get("texto", "")[:500]},
                   ensure_ascii=False, indent=1), encoding="utf-8")
    raise ErrorClaude("El director no entregó una producción válida: " + "; ".join(problemas[:3]))


# ---------------------------------------------------------------------------
# Sincronización con la voz real
# ---------------------------------------------------------------------------

def sincronizar(planos: list[dict], palabras: list[dict], duracion: float) -> list[dict]:
    """Ajusta start_time/end_time de cada plano a los tiempos reales de la voz.

    Busca dónde suena la primera palabra de cada plano (anclas) e interpola entre anclas.
    """
    if not planos:
        return []
    fin_plan = float(planos[-1]["end_time"]) or 1.0
    voz = [normalizar(p.get("texto", "")) for p in palabras]
    fichas_voz: list[str] = []
    indice_voz: list[int] = []
    for i, partes in enumerate(voz):
        for parte in partes:
            fichas_voz.append(parte)
            indice_voz.append(i)
    fichas_plan: list[str] = []
    inicio_plano: dict[int, int] = {}
    for k, p in enumerate(planos):
        partes = normalizar(str(p.get("narration") or ""))
        if partes:
            inicio_plano[k] = len(fichas_plan)
        fichas_plan.extend(partes)

    mapa: dict[int, int] = {}
    for bloque in difflib.SequenceMatcher(None, fichas_plan, fichas_voz, autojunk=False).get_matching_blocks():
        for d in range(bloque.size):
            mapa[bloque.a + d] = bloque.b + d

    anclas = [(0.0, 0.0)]
    for k, ficha in inicio_plano.items():
        for desfase in range(3):  # si la primera palabra no se reconoce, prueba con las siguientes
            j = mapa.get(ficha + desfase)
            if j is not None:
                real = palabras[indice_voz[j]]["ini"]
                anclas.append((float(planos[k]["start_time"]), max(0.0, real - 0.12)))
                break
    anclas.append((fin_plan, float(duracion)))
    anclas.sort()
    limpias = [anclas[0]]
    for plan, real in anclas[1:]:  # descarta anclas que irían hacia atrás
        if plan > limpias[-1][0] + 1e-6 and real > limpias[-1][1] + 0.05:
            limpias.append((plan, real))
    if limpias[-1][0] < fin_plan:
        limpias.append((fin_plan, float(duracion)))

    def real_de(x: float) -> float:
        for (p0, r0), (p1, r1) in zip(limpias, limpias[1:]):
            if x <= p1:
                return r0 + (r1 - r0) * (x - p0) / (p1 - p0)
        return float(duracion)

    salida = []
    anterior = 0.0
    for k, p in enumerate(planos):
        nuevo = dict(p)
        nuevo["planned_start_time"], nuevo["planned_end_time"] = p["start_time"], p["end_time"]
        nuevo["start_time"] = round(anterior, 2)
        fin = float(duracion) if k == len(planos) - 1 else max(anterior + 0.3, real_de(float(p["end_time"])))
        nuevo["end_time"] = round(min(fin, float(duracion)), 2)
        anterior = nuevo["end_time"]
        salida.append(nuevo)
    return salida


def guardar_sincronizada(proyecto: Path, datos: dict, palabras: list[dict], duracion: float) -> dict:
    sincronizada = {**datos, "duration_real_s": duracion, "shots": sincronizar(datos["shots"], palabras, duracion)}
    (proyecto / "produccion" / "produccion_sincronizada.json").write_text(
        json.dumps(sincronizada, ensure_ascii=False, indent=1), encoding="utf-8")
    return sincronizada


def plan_masivo(sincronizada: dict) -> dict:
    """Convierte la producción (ya sincronizada con la voz) en src/plan.json para el motor masivo."""
    planos = []
    for p in sincronizada.get("shots") or []:
        planos.append({"id": str(p.get("shot_id", "")), "ini": float(p["start_time"]), "fin": float(p["end_time"]),
                       "escena": p.get("escena") if p.get("escena") in ESCENAS else "pregunta",
                       "p": p.get("parametros") if isinstance(p.get("parametros"), dict) else {},
                       "camara": p.get("camara") if p.get("camara") in CAMARAS else "fijo",
                       "efectos": [e for e in p.get("efectos") or [] if e in EFECTOS][:3],
                       "transicion": p.get("transicion") if p.get("transicion") in TRANSICIONES else "corte",
                       "sonidos": [x for x in p.get("sonidos") or [] if x in SONIDOS][:2],
                       "texto": str(p.get("texto") or "")[:60], "texto_pos": p.get("texto_pos") or "abajo"})
    miniatura = sincronizada.get("thumbnail") or {}
    segundo = None
    for p in planos:
        if p["id"] == miniatura.get("shot_id"):
            segundo = round(p["ini"] + min(1.2, (p["fin"] - p["ini"]) * 0.7), 2)
    cierre = next((p["ini"] + 0.3 for p in planos if p["escena"] == "cierre"), None)
    return {"planos": planos, "personaje": sincronizada.get("character") or {},
            "miniatura": {"segundo": segundo, "texto": str(miniatura.get("text") or "")[:30]},
            "cierre_seguir": round(cierre, 2) if cierre is not None else None}


# ---------------------------------------------------------------------------
# Entregables
# ---------------------------------------------------------------------------

def _hashtags(lista) -> str:
    return " ".join(h if str(h).startswith("#") else f"#{h}" for h in (lista or []) if str(h).strip())


def texto_publicacion(datos: dict) -> str:
    meta = datos.get("publishing_metadata") or {}
    titulos = meta.get("titles") or []
    elegido = int(meta.get("chosen_title") or 0) if titulos else 0
    lineas = ["=== TÍTULOS (el primero es el elegido) ==="]
    orden = ([titulos[elegido]] + [t for i, t in enumerate(titulos) if i != elegido]) if titulos else []
    lineas += [f"{i + 1}. {t}" for i, t in enumerate(orden)]
    for red, nombre in (("youtube", "YOUTUBE SHORTS"), ("tiktok", "TIKTOK"), ("instagram", "INSTAGRAM REELS"),
                        ("facebook", "FACEBOOK REELS")):
        lineas += ["", f"=== {nombre} ===", str((meta.get("descriptions") or {}).get(red, "")).strip(),
                   _hashtags((meta.get("hashtags") or {}).get(red))]
    lineas += ["", "=== COMENTARIO FIJADO ===", str(meta.get("pinned_comment", "")).strip()]
    miniatura = datos.get("thumbnail") or {}
    if miniatura:
        lineas += ["", "=== MINIATURA ===", f"Texto: {miniatura.get('text', '')}",
                   f"Qué se ve: {miniatura.get('description', '')}",
                   "Otros conceptos: " + " | ".join(str(c) for c in miniatura.get("concepts") or [])]
    fuentes = datos.get("sources") or []
    if fuentes:
        lineas += ["", "=== FUENTES ==="]
        lineas += [f"• [{f.get('type', '')}] {f.get('claim', '')} — {f.get('title', '')}: {f.get('url', '')}" for f in fuentes]
    return "\n".join(lineas).strip() + "\n"


def textos_para_paquete(datos: dict) -> dict:
    """Título, descripción y hashtags para el paquete (lo mismo que generaba la IA de textos)."""
    meta = datos.get("publishing_metadata") or {}
    titulos = [str(t) for t in meta.get("titles") or [] if str(t).strip()]
    elegido = min(int(meta.get("chosen_title") or 0), max(0, len(titulos) - 1))
    descripciones = meta.get("descriptions") or {}
    hashtags = (meta.get("hashtags") or {}).get("youtube") or []
    return {"titulo": titulos[elegido] if titulos else str(datos.get("topic", "")),
            "descripcion": str(descripciones.get("youtube") or descripciones.get("instagram") or "").strip(),
            "hashtags": [str(h).lstrip("#") for h in hashtags]}


def investigacion_para_paquete(datos: dict) -> dict:
    meta = datos.get("publishing_metadata") or {}
    titulos = [str(t) for t in meta.get("titles") or [] if str(t).strip()]
    elegido = min(int(meta.get("chosen_title") or 0), max(0, len(titulos) - 1))
    if titulos:
        titulos = [titulos[elegido]] + [t for i, t in enumerate(titulos) if i != elegido]
    fuentes = [{"titulo": f.get("title", ""), "url": f.get("url", "")} for f in datos.get("sources") or []
               if isinstance(f, dict) and f.get("url")]
    return {"gancho": datos.get("hook", ""), "titulos": titulos, "fuentes": fuentes, "director": True}


def entregables(proyecto: Path, carpeta: Path, calidad: dict, version: dict) -> dict:
    """Copia la producción al paquete y escribe publicacion.txt, calidad.json, reproducibilidad.json."""
    datos, _ = leer_produccion(proyecto)
    if not datos:
        return {}
    destino = carpeta / "produccion"
    destino.mkdir(parents=True, exist_ok=True)
    for nombre in ("produccion.txt", "produccion.json", "produccion_sincronizada.json", "validacion.json"):
        if (proyecto / "produccion" / nombre).is_file():
            shutil.copy2(proyecto / "produccion" / nombre, destino / nombre)
    (carpeta / "publicacion.txt").write_text(texto_publicacion(datos), encoding="utf-8")
    puntajes = (datos.get("evaluation") or {}).get("scores") or {}
    calidad = {"prompt": {"puntajes": puntajes, "total": sum(float(v) for v in puntajes.values() if _numero(v) is not None),
                          "justificacion": (datos.get("evaluation") or {}).get("justification")},
               "planos": len(datos.get("shots") or []), **calidad}
    (carpeta / "calidad.json").write_text(json.dumps(calidad, ensure_ascii=False, indent=1), encoding="utf-8")
    (carpeta / "reproducibilidad.json").write_text(json.dumps(version, ensure_ascii=False, indent=1), encoding="utf-8")
    (carpeta / "investigacion.json").write_text(json.dumps(investigacion_para_paquete(datos), ensure_ascii=False,
                                                           indent=1), encoding="utf-8")
    registrar({"evento": "video", "tema": datos.get("topic"), "estilo": (datos.get("style_profile") or {}).get("style"),
               "planos": calidad["planos"], "puntaje_prompt": calidad["prompt"]["total"],
               "duracion_real_s": calidad.get("duracion_real_s"), "rondas_revision": calidad.get("rondas_revision"),
               "tramos_quietos": calidad.get("tramos_quietos"), "notas": calidad.get("notas_revision", "")[:300]})
    return datos


def leer_paquete(carpeta: Path) -> tuple[str, dict] | None:
    """Si el video se hizo con el director, devuelve (guion, textos) para el paquete."""
    archivo = carpeta / "produccion" / "produccion.json"
    if not archivo.is_file():
        return None
    try:
        datos = json.loads(archivo.read_text(encoding="utf-8"))
    except ValueError:
        return None
    return str(datos.get("script") or ""), textos_para_paquete(datos)


# ---------------------------------------------------------------------------
# Línea de comandos (pruebas del director sin dibujar el video)
# ---------------------------------------------------------------------------

def main(argumentos: list[str] | None = None) -> None:
    from types import SimpleNamespace

    from tirso import claude

    parser = argparse.ArgumentParser(description="Claude Director 2.0")
    parser.add_argument("--tema", help="tema del video (genera solo el prompt de producción)")
    parser.add_argument("--segundos", type=int, default=60)
    parser.add_argument("--salida", default="")
    parser.add_argument("--referencia", help="carpeta de un video aprobado para usarlo como referencia")
    args = parser.parse_args(argumentos)
    if args.referencia:
        print("Referencia guardada en", marcar_referencia(Path(args.referencia)))
        return
    if not args.tema:
        parser.error("falta --tema o --referencia")
    salida = Path(args.salida or f"prueba_director_{datetime.now():%Y%m%d_%H%M}").resolve()
    proyecto = salida / "claude"
    shutil.copytree(PLANTILLA, proyecto, dirs_exist_ok=True)
    perfil = SimpleNamespace(nombre="Prueba", nicho="curiosidades y ciencia", idioma="es", velocidad_voz=1.0,
                             instrucciones_guion="")
    datos = dirigir(perfil, args.tema, proyecto, args.segundos, config=claude.ajustes())
    for nombre in ("produccion.txt", "produccion.json"):
        shutil.copy2(proyecto / "produccion" / nombre, salida / nombre)
    (salida / "publicacion.txt").write_text(texto_publicacion(datos), encoding="utf-8")
    print("Producción lista en", salida)


if __name__ == "__main__":
    main()
