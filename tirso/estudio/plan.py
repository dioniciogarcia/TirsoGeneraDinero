"""Une las escenas del director con los tiempos de la voz → plan.json del motor."""

from __future__ import annotations

import re
import unicodedata


def _clave(texto: str) -> str:
    texto = "".join(c for c in unicodedata.normalize("NFKD", texto.lower()) if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9ñ]", "", texto)


def buscar(palabras: list[dict], frase: str, desde: int = 0) -> int | None:
    objetivo = [_clave(x) for x in frase.split() if _clave(x)]
    claves = [_clave(p["texto"]) for p in palabras]
    if not objetivo:
        return None
    for largo in range(len(objetivo), 0, -1):  # primero la frase completa, luego cada vez más corta
        parte = objetivo[:largo]
        for i in range(desde, len(claves) - largo + 1):
            if claves[i:i + largo] == parte:
                return i
    return None


def inicio_ultima_frase(palabras: list[dict]) -> int:
    for i in range(len(palabras) - 2, -1, -1):
        if re.search(r"[.?!]$", palabras[i]["texto"]):
            return i + 1
    return max(0, len(palabras) - 6)


def armar(director: dict, palabras: list[dict], duracion: float, imagenes: dict, extra: dict | None = None) -> dict:
    escenas, ultimo = [], 0
    for original in director["escenas"]:
        e = dict(original)
        if e.get("ultima_frase") or (e.get("tipo") == "cierre" and not e.get("desde")):
            i = max(ultimo + 1, inicio_ultima_frase(palabras)) if escenas else 0
            i = min(i, len(palabras) - 1)
        else:
            i = buscar(palabras, e.get("desde", ""), ultimo)
        if i is None or (escenas and i <= ultimo):
            continue
        ultimo = i
        e["ini"] = 0.0 if not escenas else max(0.0, palabras[i]["ini"] - 0.12)
        if e.get("objeto"):
            if e["objeto"] not in imagenes:
                e.pop("objeto")
            else:
                e["objeto"] = imagenes[e["objeto"]]
        if e.get("tipo") == "objeto" and not e.get("objeto") and not e.get("grafico"):
            e["tipo"], e["texto"] = "texto", ""
        iconos = []
        for it in e.get("iconos", []):
            if it.get("objeto") not in imagenes:
                continue
            k = buscar(palabras, it.get("palabra", ""), i)
            iconos.append({"objeto": imagenes[it["objeto"]],
                           "en": palabras[k]["ini"] if k is not None else e["ini"] + 0.3 * (len(iconos) + 1)})
        if e.get("tipo") == "iconos":
            e["iconos"] = iconos
        if e.get("tipo") == "comparacion":
            if e.get("izquierda") in imagenes and e.get("derecha") in imagenes:
                e["izquierda"], e["derecha"] = imagenes[e["izquierda"]], imagenes[e["derecha"]]
            else:
                e["tipo"] = "texto"
                e["texto"] = " / ".join(e.get("etiquetas") or [])
        if e.get("tipo") == "lista":
            for n, it in enumerate(e.get("items", [])):
                k = buscar(palabras, it.get("palabra", ""), i) if it.get("palabra") else None
                it["en"] = palabras[k]["ini"] if k is not None else e["ini"] + 0.6 * (n + 1)
        if isinstance(e.get("capa"), dict):
            capa = dict(e["capa"])
            if capa.get("objeto") in imagenes:
                capa["objeto"] = imagenes[capa["objeto"]]
                k = buscar(palabras, capa.get("palabra", ""), i) if capa.get("palabra") else None
                if k is not None:
                    capa["en"] = palabras[k]["ini"]
                e["capa"] = capa
            else:
                e.pop("capa")
        if e.get("enfasis"):
            k = buscar(palabras, e["enfasis"], i)
            if k is not None:
                e["enfasis_en"] = palabras[k]["ini"]
        if e.get("etiqueta_palabra"):
            k = buscar(palabras, e["etiqueta_palabra"], i)
            if k is not None:
                e["etiqueta_en"] = palabras[k]["ini"]
        escenas.append(e)
    if not escenas:
        escenas = [{"ini": 0.0, "tipo": "cierre", "fondo": "calida"}]
    for a, b in zip(escenas, escenas[1:]):
        a["fin"] = b["ini"]
    escenas[-1]["fin"] = duracion
    sonidos = []
    for n, e in enumerate(escenas):
        if n:
            sonidos.append({"en": max(0.0, e["ini"] - 0.2), "archivo": "sfx/whoosh.mp3", "volumen": 0.35})
        for it in e.get("iconos", []):
            sonidos.append({"en": it["en"], "archivo": "sfx/pop.mp3", "volumen": 0.35})
        if e.get("numero"):
            sonidos.append({"en": e["ini"] + 0.15, "archivo": "sfx/tic.mp3", "volumen": 0.3})
        for it in e.get("items", []) if e.get("tipo") == "lista" else []:
            sonidos.append({"en": it["en"], "archivo": "sfx/pop.mp3", "volumen": 0.3})
        if e.get("tipo") == "impacto":
            sonidos.append({"en": e["ini"] + 0.05, "archivo": "sfx/whoosh.mp3", "volumen": 0.45})
        if e.get("enfasis_en"):
            sonidos.append({"en": e["enfasis_en"], "archivo": "sfx/pop.mp3", "volumen": 0.22})
        if e.get("etiqueta"):
            sonidos.append({"en": e.get("etiqueta_en", e["ini"] + 0.2), "archivo": "sfx/ding.mp3", "volumen": 0.3})
    return {"duracion": duracion, "palabras": palabras, "escenas": escenas, "sonidos": sonidos, **(extra or {})}
