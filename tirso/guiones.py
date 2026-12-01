"""Guiones con duración exacta y estructura de retención.

La estructura sale del análisis de videos educativos que retienen bien:
gancho con un dato concreto en la primera frase, frases cortas en "tú",
imágenes cotidianas que se puedan dibujar, un objeto que vuelve varias veces,
la explicación científica con nombre propio, un reto práctico, una pregunta
final y la invitación a seguir el canal.
"""

from __future__ import annotations

import re

# Duraciones que se pueden elegir (segundos).
DURACIONES = (30, 45, 60, 90, 120, 180, 240, 300, 360, 420, 480, 540, 600)
LIMITE_SHORT = 180  # YouTube: más de 3 min ya no cuenta como Short

# Palabras por segundo de una narración natural (con pausas entre frases).
PALABRAS_POR_SEGUNDO = {"es": 2.8, "en": 2.7}  # ritmo de Shorts que retienen

IDIOMAS = {"es": "español neutro latinoamericano", "en": "natural American English"}


def nombre_duracion(segundos: int, idioma: str = "es") -> str:
    if segundos < 60:
        return f"{segundos} s"
    minutos = segundos / 60
    texto = f"{minutos:g}"
    if idioma == "en":
        return f"{texto} min"
    return f"{texto} min".replace(".", ",")


def palabras_objetivo(segundos: int, idioma: str = "es", velocidad: float = 1.0) -> int:
    base = PALABRAS_POR_SEGUNDO.get(idioma[:2], 2.6)
    return max(40, round(segundos * base * velocidad))


def contar_palabras(texto: str) -> int:
    return len(re.findall(r"\w+(?:[-'’]\w+)*", texto))


def _bloques(segundos: int) -> str:
    if segundos <= 45:
        return ("Estructura (muy compacta): gancho con dato o pregunta → 2 o 3 contrastes "
                "concretos → el porqué en una frase → cierre con pregunta y 'Sígueme'.")
    if segundos <= LIMITE_SHORT:
        return ("Estructura: 1) gancho con un dato concreto o una pregunta que incomode; "
                "2) contrastes cotidianos (lo que tú tienes/haces vs. lo que pasa en realidad), "
                "con un objeto que vuelva 2-3 veces; 3) el giro: '¿por qué pasa?' explicado "
                "con ciencia sencilla y el nombre del concepto; 4) un reto práctico para hoy; "
                "5) pregunta reflexiva y 'Sígueme para más …' (en el idioma de la narración).")
    partes = max(3, min(8, round(segundos / 75)))
    return (f"Estructura de video largo en {partes} bloques. Cada bloque abre con un mini-gancho "
            "(una pregunta o un dato que sorprende) para que nadie se vaya, y cierra "
            "anunciando lo que viene. Empieza con el gancho más fuerte en la primera frase, "
            "repite un objeto o imagen central como hilo conductor, explica el porqué con "
            "ciencia sencilla y nombres de conceptos, incluye ejemplos y un mini-caso, y "
            "termina con un reto práctico, una pregunta y 'Sígueme para más …'.")


def armar_prompt(tema: str, nicho: str, segundos: int, idioma: str = "es",
                 instrucciones: str = "", velocidad: float = 1.0) -> str:
    objetivo = palabras_objetivo(segundos, idioma, velocidad)
    lengua = IDIOMAS.get(idioma[:2], idioma)
    return f"""Escribe la narración de un video vertical para redes sociales.

Tema: {tema}
Canal sobre: {nicho}
Duración: {nombre_duracion(segundos)} → EXACTAMENTE unas {objetivo} palabras (±5 %).
Idioma de la narración: {lengua}.
{('Instrucciones del canal: ' + instrucciones.strip()) if instrucciones.strip() else ''}

{_bloques(segundos)}

Reglas de estilo:
- La duración de arriba manda: ignora cualquier otra duración o número de segundos que digan las instrucciones del canal.
- La primera frase ya es el gancho. Nada de saludos, "hola", "en este video" ni presentaciones.
- Háblale a la persona de "tú". Frases cortas (máximo 14 palabras), una idea por frase.
- Usa imágenes cotidianas y concretas que se puedan dibujar (un grifo, una ventana, un plato, una luz).
- Contrastes y ritmo: frase corta de impacto, después el dato.
- Solo usa cifras reales y comprobables, redondeadas y con la unidad (ej.: "2.100 millones de personas"). Si no estás seguro de un número, no lo inventes: dilo sin número.
- Nada de promesas médicas o de dinero exageradas.
- Sin emojis, sin hashtags, sin títulos, sin indicaciones de cámara, sin corchetes ni paréntesis.
- Devuelve SOLO el texto que se va a narrar, en párrafos cortos separados por una línea en blanco.
"""


def _limpiar(texto: str) -> str:
    texto = texto.replace("*", "").strip()
    texto = re.sub(r"(?m)^\s*#+\s*", "", texto)
    texto = re.sub(r"\[[^\]]*\]|\([^)]*\)", "", texto)
    texto = re.sub(r"(?im)^\s*(gancho|bloque \d+|cierre|narrador|hook)\s*:\s*", "", texto)
    texto = re.sub(r"[ \t]+", " ", texto)
    return re.sub(r"\n{3,}", "\n\n", texto).strip()


def escribir_guion(tema: str, nicho: str, segundos: int, idioma: str = "es",
                   instrucciones: str = "", velocidad: float = 1.0, generar=None) -> str:
    """Pide el guion a la IA y lo ajusta hasta que dure lo pedido."""
    if generar is None:
        from app.services import llm  # importación tardía: requiere config.toml

        generar = llm._generate_response
    objetivo = palabras_objetivo(segundos, idioma, velocidad)
    original = generar

    def generar(prompt: str) -> str:  # la IA de MoneyPrinterTurbo devuelve "Error: ..." en vez de fallar
        respuesta = (original(prompt) or "").strip()
        if respuesta.lower().startswith("error:") and "cut off" in respuesta:  # se quedó sin espacio: otra vez
            respuesta = (original(prompt + "\n\n(Responde de forma breve y directa.)") or "").strip()
        if respuesta.lower().startswith("error:"):
            raise RuntimeError(respuesta[6:].strip() or "la IA no respondió")
        return respuesta

    guion = _limpiar(generar(armar_prompt(tema, nicho, segundos, idioma, instrucciones, velocidad)))
    for _ in range(2):
        n = contar_palabras(guion)
        if objetivo * 0.88 <= n <= objetivo * 1.12:
            break
        accion = "Alárgalo" if n < objetivo else "Acórtalo"
        guion_nuevo = _limpiar(generar(
            f"Este guion tiene {n} palabras y necesita unas {objetivo}. {accion} hasta unas "
            f"{objetivo} palabras manteniendo el estilo, el gancho inicial y el cierre. "
            "Devuelve solo el texto narrado.\n\n" + guion))
        if guion_nuevo:
            guion = guion_nuevo
    if not guion:
        raise RuntimeError("La IA no devolvió un guion")
    return guion
