"""Voz del video con el tiempo de cada palabra (para los subtítulos).

- Voz automática (Edge, gratis): Edge da el tiempo de cada palabra.
- Voz grabada (tu voz): faster-whisper escucha la grabación y ubica cada palabra del guion.
Los números se dicen en palabras ("140" → "ciento cuarenta") pero en pantalla se ven como cifras.
"""

from __future__ import annotations

import asyncio
import difflib
import json
import re
import unicodedata
from pathlib import Path

UNIDADES = {
    "es": {"%": " por ciento", "°C": " grados", "°": " grados", "km": " kilómetros", "kg": " kilos"},
    "en": {"%": " percent", "°C": " degrees", "°": " degrees", "km": " kilometers", "kg": " kilograms"},
}


def decir_numero(token: str, idioma: str = "es") -> str:
    """'140' → 'ciento cuarenta'; '2,5%' → 'dos coma cinco por ciento'."""
    m = re.fullmatch(r"([¿¡(\"«]*)(\d[\d.,]*)(%|°C|°|km|kg)?([.,;:?!)\"»]*)", token)
    if not m:
        return token
    pre, numero, unidad, post = m.groups()
    try:
        from num2words import num2words
    except ImportError:
        return token
    lengua = "es" if idioma.startswith("es") else "en"
    if lengua == "es":
        entero, _, decimal = numero.replace(".", "").partition(",")
    else:
        entero, _, decimal = numero.replace(",", "").partition(".")
    if not entero.isdigit() or (decimal and not decimal.isdigit()):
        return token
    dicho = num2words(int(entero), lang=lengua)
    if decimal:
        dicho += (" coma " if lengua == "es" else " point ") + " ".join(num2words(int(d), lang=lengua) for d in decimal)
    return pre + dicho + UNIDADES[lengua].get(unidad or "", "") + post


def texto_para_voz(guion: str, idioma: str = "es") -> tuple[list[str], list[str]]:
    tokens = guion.split()
    return tokens, [decir_numero(t, idioma) for t in tokens]


def normalizar(texto: str) -> list[str]:
    """Comparación tolerante a cómo suena (h muda, b/v, ll/y, z/s)."""
    texto = "".join(c for c in unicodedata.normalize("NFKD", texto.lower()) if not unicodedata.combining(c))
    texto = re.sub(r"[^a-z0-9ñ ]", "", texto)
    texto = re.sub(r"\bh|(?<=[^c])h", "", texto).replace("v", "b").replace("ll", "y").replace("z", "s")
    return re.sub(r"c(?=[ei])", "s", texto).split()


def alinear(tokens: list[str], dichos: list[str], oidas: list[tuple[str, float, float]]) -> list[dict]:
    """Pone a cada palabra del guion el tiempo en que se oyó."""
    expandidas, dueno = [], []
    for k, d in enumerate(dichos):
        for w in d.split():
            expandidas.append(" ".join(normalizar(w)))
            dueno.append(k)
    escuchadas = [" ".join(normalizar(decir_numero(w))) for w, _, _ in oidas]
    tiempos: list[tuple[float, float] | None] = [None] * len(expandidas)
    for bloque in difflib.SequenceMatcher(None, expandidas, escuchadas, autojunk=False).get_matching_blocks():
        for i in range(bloque.size):
            _, ini, fin = oidas[bloque.b + i]
            tiempos[bloque.a + i] = (ini, fin)
    for i, t in enumerate(tiempos):  # las que no coincidieron se reparten entre sus vecinas
        if t is None:
            antes = next((tiempos[j] for j in range(i - 1, -1, -1) if tiempos[j]), (0.0, 0.0))
            despues = next((tiempos[j] for j in range(i + 1, len(tiempos)) if tiempos[j]), (antes[1] + 0.3, antes[1] + 0.6))
            tiempos[i] = (antes[1], max(antes[1] + 0.1, min(despues[0], antes[1] + 0.4)))
    por_token: dict[int, tuple[float, float]] = {}
    for k, (ini, fin) in zip(dueno, tiempos):
        a, b = por_token.get(k, (ini, fin))
        por_token[k] = (min(a, ini), max(b, fin))
    return [{"texto": t, "ini": round(por_token.get(k, (0, 0))[0], 3), "fin": round(por_token.get(k, (0, 0))[1], 3)}
            for k, t in enumerate(tokens)]


async def _edge(texto: str, voz: str, velocidad: float, destino: Path) -> list[tuple[str, float, float]]:
    import edge_tts

    nombre = voz.rsplit("-", 1)[0] if voz.endswith(("-Male", "-Female")) else voz
    porcentaje = round((velocidad * 1.08 - 1) * 100)  # un poco más rápido: ritmo de Shorts
    comunicar = edge_tts.Communicate(texto, nombre, rate=f"{porcentaje:+d}%", boundary="WordBoundary")
    oidas = []
    with destino.open("wb") as archivo:
        async for trozo in comunicar.stream():
            if trozo["type"] == "audio":
                archivo.write(trozo["data"])
            elif trozo["type"] == "WordBoundary":
                ini = trozo["offset"] / 1e7
                oidas.append((trozo["text"], ini, ini + trozo["duration"] / 1e7))
    return oidas


def voz_automatica(guion: str, voz: str, velocidad: float, carpeta: Path, idioma: str = "es") -> tuple[Path, list[dict]]:
    tokens, dichos = texto_para_voz(guion, idioma)
    destino = carpeta / "voz.mp3"
    oidas = asyncio.run(_edge(" ".join(dichos), voz, velocidad, destino))
    return destino, alinear(tokens, dichos, oidas)


URL_ELEVENLABS = "https://api.elevenlabs.io/v1"
MODELO_ELEVENLABS = "eleven_multilingual_v2"


class ErrorElevenLabs(RuntimeError):
    pass


def elevenlabs_voces(clave: str) -> list[dict]:
    """Voces de tu cuenta (incluye las que agregaste desde la biblioteca, como «Jaider»)."""
    import requests

    r = requests.get(f"{URL_ELEVENLABS}/voices", headers={"xi-api-key": clave}, timeout=20)
    if r.status_code != 200:
        raise ErrorElevenLabs(f"ElevenLabs respondió {r.status_code}: {r.text[:160]}")
    voces = []
    for v in r.json().get("voices", []):
        etiquetas = v.get("labels") or {}
        detalle = " · ".join(x for x in (etiquetas.get("accent"), etiquetas.get("gender"), etiquetas.get("age")) if x)
        voces.append({"id": v.get("voice_id", ""), "nombre": v.get("name", ""), "detalle": detalle,
                      "muestra": v.get("preview_url", "")})
    return voces


def palabras_de_caracteres(alineacion: dict) -> list[tuple[str, float, float]]:
    """ElevenLabs da el tiempo de cada letra; aquí se juntan en palabras."""
    letras = alineacion.get("characters") or []
    inicios = alineacion.get("character_start_times_seconds") or []
    finales = alineacion.get("character_end_times_seconds") or []
    palabras, actual, ini, fin = [], "", None, 0.0
    for letra, a, b in zip(letras, inicios, finales):
        if letra.isspace():
            if actual:
                palabras.append((actual, ini, fin))
            actual, ini = "", None
            continue
        if ini is None:
            ini = a
        actual += letra
        fin = b
    if actual:
        palabras.append((actual, ini or 0.0, fin))
    return palabras


def voz_elevenlabs(guion: str, clave: str, voz_id: str, carpeta: Path, idioma: str = "es",
                   velocidad: float = 1.0) -> tuple[Path, list[dict]]:
    import base64

    import requests

    if not clave:
        raise ErrorElevenLabs("falta la clave de ElevenLabs (Ajustes)")
    if not voz_id:  # canal sin voz elegida: la primera de «My Voices»
        voces = elevenlabs_voces(clave)
        if not voces:
            raise ErrorElevenLabs("tu cuenta de ElevenLabs no tiene voces en «My Voices»")
        voz_id = voces[0]["id"]
    tokens, dichos = texto_para_voz(guion, idioma)
    r = requests.post(
        f"{URL_ELEVENLABS}/text-to-speech/{voz_id}/with-timestamps",
        params={"output_format": "mp3_44100_128"}, headers={"xi-api-key": clave}, timeout=180,
        json={"text": " ".join(dichos), "model_id": MODELO_ELEVENLABS,
              "voice_settings": {"stability": 0.4, "similarity_boost": 0.8, "style": 0.35,
                                 "use_speaker_boost": True, "speed": max(0.7, min(1.2, velocidad * 1.05))}})
    if r.status_code != 200:
        detalle = r.text[:200]
        if r.status_code == 401:
            detalle = "la clave no es válida"
        elif "quota" in r.text.lower() or r.status_code == 429:
            detalle = "se acabaron los créditos del mes o hay demasiados pedidos"
        raise ErrorElevenLabs(f"ElevenLabs: {detalle}")
    datos = r.json()
    destino = carpeta / "voz.mp3"
    destino.write_bytes(base64.b64decode(datos["audio_base64"]))
    oidas = palabras_de_caracteres(datos.get("normalized_alignment") or datos.get("alignment") or {})
    return destino, alinear(tokens, dichos, oidas)


def escuchar(audio: Path, idioma: str = "es", modelo: str = "base") -> list[tuple[str, float, float]]:
    from faster_whisper import WhisperModel

    oido = WhisperModel(modelo, device="cpu", compute_type="int8")
    segmentos, _ = oido.transcribe(str(audio), language=idioma[:2], word_timestamps=True)
    return [(w.word.strip(), w.start, w.end) for s in segmentos for w in (s.words or [])]


def voz_grabada(guion: str, audio: Path, carpeta: Path, idioma: str = "es") -> tuple[Path, list[dict]]:
    import subprocess

    from tirso.estudio.sonidos import ffmpeg

    destino = carpeta / "voz.mp3"
    subprocess.run([ffmpeg(), "-loglevel", "error", "-y", "-i", str(audio), "-af",
                    "highpass=f=75,afftdn=nf=-45,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,"
                    "loudnorm=I=-15:TP=-1.5:LRA=7", "-ar", "48000", "-b:a", "192k", str(destino)], check=True)
    tokens, dichos = texto_para_voz(guion, idioma)
    return destino, alinear(tokens, dichos, escuchar(destino, idioma))


def guardar(palabras: list[dict], destino: Path) -> None:
    destino.write_text(json.dumps(palabras, ensure_ascii=False), encoding="utf-8")
