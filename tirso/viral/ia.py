"""Llamadas a la IA configurada (Groq, etc.) con respuestas en JSON."""

from __future__ import annotations

import json
import re
import time

_GENERAR = None


def usar(generar) -> None:
    """Permite cambiar la IA (pruebas)."""
    global _GENERAR
    _GENERAR = generar


def texto(prompt: str) -> str:
    generar = _GENERAR
    if generar is None:
        from app.services import llm  # importación tardía: requiere config.toml

        generar = llm._generate_response
    respuesta = (generar(prompt) or "").strip()
    for _ in range(3):  # límite por minuto del plan gratis de Groq: esperar lo que pide y repetir
        espera = espera_por_limite(respuesta)
        if espera is None:
            break
        time.sleep(espera)
        respuesta = (generar(prompt) or "").strip()
    if respuesta.lower().startswith("error:") and "cut off" in respuesta:
        respuesta = (generar(prompt + "\n\n(Responde de forma breve y directa.)") or "").strip()
    if respuesta.lower().startswith("error:"):
        raise RuntimeError(respuesta[6:].strip() or "la IA no respondió")
    return respuesta


def espera_por_limite(respuesta: str) -> float | None:
    """Si la IA dijo «rate limit… try again in 1.41s» (o «1m2s»), cuántos segundos esperar."""
    bajo = respuesta.lower()
    if not bajo.startswith("error:") or not ("rate limit" in bajo or "429" in bajo or "rate_limit" in bajo):
        return None
    m = re.search(r"try again in (?:(\d+)m)?([\d.]+)s", bajo)
    segundos = (int(m.group(1) or 0) * 60 + float(m.group(2))) if m else 20.0
    return min(90.0, segundos + 1.5)


def extraer_json(respuesta: str):
    respuesta = re.sub(r"^```(?:json)?|```$", "", respuesta.strip(), flags=re.M).strip()
    for abre, cierra in (("{", "}"), ("[", "]")):
        inicio, fin = respuesta.find(abre), respuesta.rfind(cierra)
        if inicio >= 0 and fin > inicio:
            try:
                return json.loads(respuesta[inicio:fin + 1])
            except json.JSONDecodeError:
                continue
    raise ValueError("la IA no devolvió JSON válido")


def json_ia(prompt: str, intentos: int = 2):
    error = None
    for _ in range(intentos):
        try:
            return extraer_json(texto(prompt + "\n\nResponde SOLO con JSON válido, sin texto extra."))
        except ValueError as exc:
            error = exc
    raise error  # type: ignore[misc]
