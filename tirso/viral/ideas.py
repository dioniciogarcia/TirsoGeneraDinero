"""Buscador de ideas: mira lo que ya está pegando y propone temas puntuados para el canal."""

from __future__ import annotations

import json
import re
from datetime import datetime
from pathlib import Path

from tirso.viral import fuentes, ia

# Formatos que funcionan en videos cortos (series reconocibles).
FORMATOS = [
    "Lo que le pasa a tu cuerpo si… (consecuencia concreta, en orden)",
    "El dato que nadie te contó sobre algo cotidiano",
    "¿Qué pasaría si…? (escenario imposible explicado con ciencia)",
    "Mito o verdad (la respuesta sorprende)",
    "El número que te cambia la perspectiva (una cifra real y enorme)",
    "Por qué [algo cotidiano] es así (el porqué oculto)",
    "3 cosas que… (la tercera es la más loca)",
    "X contra Y: cuál gana (comparación con datos)",
    "Esto existe de verdad (algo que parece inventado)",
    "Una historia real increíble en 40 segundos",
    "El error que casi todos cometen con…",
    "Antes contra ahora (cómo cambió algo con los años)",
]

CRITERIOS = "sorpresa, curiosidad, ganas de compartir, se puede dibujar, verificable"


def _pedir(perfil, inspiracion: list[dict], exitosos: list[str], usados: list[str], cantidad: int) -> list[dict]:
    lineas = "\n".join(f"- [{i['fuente']}] {i['titulo']}" + (f" ({i['detalle'][:120]})" if i.get("detalle") else "")
                       for i in inspiracion[:45]) or "- (sin datos externos hoy)"
    prompt = f"""Eres estratega de contenido viral para YouTube Shorts, TikTok y Reels.
Canal: {perfil.nombre}. Nicho: {perfil.nicho}. Idioma de los videos: {perfil.idioma}.

LO QUE ESTÁ PEGANDO AHORA (inspiración, no copiar):
{lineas}

VIDEOS PROPIOS QUE MEJOR FUNCIONARON:
{chr(10).join('- ' + e for e in exitosos[:10]) or '- (todavía no hay datos)'}

TEMAS YA USADOS (no repetir ni parafrasear):
{chr(10).join('- ' + u for u in usados[-40:]) or '- (ninguno)'}

FORMATOS QUE FUNCIONAN:
{chr(10).join('- ' + f for f in FORMATOS)}

Propón {cantidad} ideas NUEVAS para este nicho. Cada idea debe tener un dato real, sorprendente y
comprobable (no algo que todo el mundo sabe). Si una tendencia encaja con el nicho, úsala.
Puntúa cada criterio de 1 a 10: {CRITERIOS}.

JSON: {{"ideas": [{{"tema": "título corto del video", "gancho": "primera frase del video (máx. 12 palabras, con número o contradicción)",
"dato_clave": "el dato sorprendente en una frase", "formato": "uno de los formatos",
"inspiracion": "qué tendencia o fuente lo inspiró, o vacío",
"puntajes": {{"sorpresa": 0, "curiosidad": 0, "compartir": 0, "visual": 0, "verificable": 0}},
"por_que": "por qué la gente lo vería hasta el final (una frase)"}}]}}"""
    datos = ia.json_ia(prompt)
    lista = datos.get("ideas", datos) if isinstance(datos, dict) else datos
    return [i for i in lista if isinstance(i, dict) and str(i.get("tema", "")).strip()]


def puntuar(idea: dict) -> float:
    p = idea.get("puntajes") or {}
    pesos = {"sorpresa": 0.3, "curiosidad": 0.25, "compartir": 0.2, "visual": 0.1, "verificable": 0.15}
    total = 0.0
    for clave, peso in pesos.items():
        try:
            total += min(10.0, max(0.0, float(p.get(clave, 5)))) * peso
        except (TypeError, ValueError):
            total += 5 * peso
    gancho = str(idea.get("gancho", ""))
    if re.search(r"\d", gancho):
        total += 0.3  # los números concretos enganchan
    if len(gancho.split()) > 14:
        total -= 0.5
    return round(total, 2)


def recolectar(perfil, clave_youtube: str = "", avisar=print) -> list[dict]:
    idioma = perfil.idioma[:2]
    inspiracion = []
    for nombre, funcion in (("Google Trends", lambda: fuentes.tendencias_google(idioma)),
                            ("Wikipedia", lambda: fuentes.wikipedia_mas_leidos(idioma)),
                            ("Reddit", fuentes.reddit),
                            ("YouTube", lambda: fuentes.youtube_fuera_de_serie(
                                clave_youtube, [perfil.nicho] + [f"{perfil.nicho} shorts"], idioma))):
        try:
            datos = funcion()
        except Exception:  # una fuente caída no detiene la búsqueda
            datos = []
        avisar(f"  • {nombre}: {len(datos)} señales")
        inspiracion += datos
    # Lo de YouTube y lo más pesado primero
    inspiracion.sort(key=lambda x: (x["fuente"].startswith("YouTube"), str(x.get("peso"))), reverse=True)
    return inspiracion


def buscar(perfil, cantidad: int = 15, clave_youtube: str = "", usados: list[str] | None = None,
           exitosos: list[str] | None = None, avisar=print) -> list[dict]:
    inspiracion = recolectar(perfil, clave_youtube, avisar)
    ideas = _pedir(perfil, inspiracion, exitosos or [], usados or [], cantidad)
    from tirso.generar import es_parecido

    limpias: list[dict] = []
    for idea in ideas:
        tema = str(idea["tema"]).strip()[:120]
        if es_parecido(tema, (usados or []) + [x["tema"] for x in limpias]):
            continue
        idea["tema"] = tema
        idea["puntaje"] = puntuar(idea)
        idea["fecha"] = datetime.now().isoformat(timespec="seconds")
        limpias.append(idea)
    limpias.sort(key=lambda x: x["puntaje"], reverse=True)
    return limpias


def archivo(perfil) -> Path:
    from tirso import perfiles

    return perfiles.CARPETA_IDEAS / f"{perfil.id}.json"


def leer(perfil) -> list[dict]:
    ruta = archivo(perfil)
    try:
        return json.loads(ruta.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []


def guardar(perfil, ideas: list[dict]) -> None:
    ruta = archivo(perfil)
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(ideas[:60], ensure_ascii=False, indent=1), encoding="utf-8")
