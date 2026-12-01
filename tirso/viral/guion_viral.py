"""Guion "viral": investiga → elige el mejor gancho → escribe → crítica → verifica datos → títulos.

Cada paso es independiente: si uno falla (sin internet, IA ocupada), se sigue con lo que hay.
"""

from __future__ import annotations

import re

from tirso import guiones
from tirso.viral import fuentes, ia


def investigar(tema: str, idioma: str = "es", avisar=print) -> list[dict]:
    """Textos de Wikipedia sobre el tema (en el idioma del canal y en inglés como respaldo)."""
    resultado: list[dict] = []
    for lengua in dict.fromkeys([idioma[:2], "en"]):
        for hallado in fuentes.wikipedia_buscar(tema, lengua, 2):
            pagina = fuentes.wikipedia_texto(hallado["titulo"], lengua, 5000)
            if pagina and all(pagina["url"] != r["url"] for r in resultado):
                resultado.append(pagina)
        if len(resultado) >= 2:
            break
    avisar(f"    … investigación: {len(resultado)} fuente(s)")
    return resultado[:3]


def _bloque_fuentes(investigacion: list[dict], limite: int = 3500) -> str:
    if not investigacion:
        return "(sin fuentes: usa solo datos muy conocidos y comprobables; si dudas, no los incluyas)"
    partes = []
    por_fuente = max(800, limite // len(investigacion))
    for n, f in enumerate(investigacion, 1):
        partes.append(f"[F{n}] {f['titulo']} — {f['url']}\n{f['texto'][:por_fuente]}")
    return "\n\n".join(partes)


def elegir_gancho(tema: str, perfil, investigacion: list[dict], gancho_sugerido: str = "") -> str:
    datos = ia.json_ia(f"""Escribe 10 ganchos (primera frase) para un video corto sobre: {tema}.
Canal: {perfil.nicho}. Idioma: {perfil.idioma}. {('Idea inicial: ' + gancho_sugerido) if gancho_sugerido else ''}
Reglas: máximo 12 palabras; un número concreto, una contradicción o una consecuencia para "tú";
abre una pregunta que solo se responde al final; nada de "hola", "sabías que" ni "en este video".
Solo datos reales; usa estas fuentes si sirven:
{_bloque_fuentes(investigacion, 1500)}

Puntúa cada gancho de 1 a 10 (qué tanto obliga a seguir mirando).
JSON: {{"ganchos": [{{"texto": "...", "puntaje": 0}}]}}""")
    lista = datos.get("ganchos", []) if isinstance(datos, dict) else datos
    mejores = []
    for g in lista:
        texto = str(g.get("texto", "")).strip().strip('"')
        if not texto:
            continue
        puntaje = float(g.get("puntaje") or 5)
        palabras = len(texto.split())
        puntaje += 0.5 if re.search(r"\d", texto) else 0
        puntaje -= max(0, palabras - 12) * 0.4
        puntaje -= 2 if re.search(r"(?i)\b(hola|sabías que|en este video|hoy te)", texto) else 0
        mejores.append((puntaje, texto))
    if not mejores:
        return gancho_sugerido
    return max(mejores)[1]


def escribir(tema: str, perfil, gancho: str, investigacion: list[dict], segundos: int) -> str:
    objetivo = guiones.palabras_objetivo(segundos, perfil.idioma, perfil.velocidad_voz)
    return ia.texto(f"""Escribe la narración de un video corto vertical. Debe ser adictivo de ver.

Tema: {tema}
Canal: {perfil.nicho}. Idioma: {guiones.IDIOMAS.get(perfil.idioma[:2], perfil.idioma)}.
Duración: {guiones.nombre_duracion(segundos)} → unas {objetivo} palabras (±5 %).
PRIMERA FRASE (obligatoria, tal cual): {gancho}
{('Instrucciones del canal: ' + perfil.instrucciones_guion.strip()) if perfil.instrucciones_guion.strip() else ''}

FUENTES (usa solo datos que estén aquí o que sean de conocimiento general seguro):
{_bloque_fuentes(investigacion)}

Estructura:
1. El gancho. 2. En la segunda frase, sube la apuesta (por qué te importa a TI).
3. Cada 2 o 3 frases, un dato nuevo más sorprendente que el anterior (escalada). Nada de relleno.
4. El dato más impactante va cerca del final (la recompensa por quedarse).
5. Cierre: una frase que conecte con el inicio para que el video se vea en bucle, y luego
   una invitación corta a seguir el canal.

Estilo: frases cortas (máx. 12 palabras), en "tú", ritmo rápido, palabras concretas que se puedan
dibujar, números exactos de las fuentes. Sin emojis, títulos, corchetes ni indicaciones de cámara.
La duración de arriba manda sobre cualquier otra indicación.
Devuelve SOLO el texto narrado.""")


def criticar(guion: str, perfil) -> dict:
    datos = ia.json_ia(f"""Eres un editor exigente de YouTube Shorts. Evalúa este guion (idioma {perfil.idioma}):

{guion}

Puntúa de 1 a 10: gancho, ritmo, novedad (¿es algo que la mayoría NO sabe?), claridad, final.
Da hasta 4 cambios concretos para mejorarlo (qué frase cambiar y cómo).
JSON: {{"puntajes": {{"gancho": 0, "ritmo": 0, "novedad": 0, "claridad": 0, "final": 0}}, "cambios": ["..."]}}""")
    puntajes = datos.get("puntajes", {}) if isinstance(datos, dict) else {}
    valores = []
    for v in puntajes.values():
        try:
            valores.append(float(v))
        except (TypeError, ValueError):
            pass
    datos["promedio"] = round(sum(valores) / len(valores), 1) if valores else 0
    return datos


def mejorar(guion: str, critica: dict, perfil, objetivo: int) -> str:
    cambios = "\n".join(f"- {c}" for c in critica.get("cambios", [])[:4])
    return ia.texto(f"""Reescribe este guion aplicando estos cambios, sin inventar datos nuevos,
manteniendo la primera frase si es buena y unas {objetivo} palabras. Idioma: {perfil.idioma}.

CAMBIOS:
{cambios}

GUION:
{guion}

Devuelve SOLO el texto narrado.""")


def verificar(guion: str, investigacion: list[dict], perfil) -> dict:
    """Revisa cada afirmación contra las fuentes; corrige o quita lo dudoso."""
    datos = ia.json_ia(f"""Eres verificador de datos. Revisa CADA afirmación factual de este guion
contra las fuentes. Marca "ok" (la fuente lo respalda o es de conocimiento general seguro),
"dudoso" (no está en las fuentes y no es seguro) o "falso" (las fuentes dicen otra cosa).

GUION:
{guion}

FUENTES:
{_bloque_fuentes(investigacion)}

JSON: {{"afirmaciones": [{{"texto": "...", "estado": "ok|dudoso|falso", "fuente": "F1|F2|general|", "correccion": "cómo decirlo bien, o vacío"}}]}}""")
    afirmaciones = [a for a in (datos.get("afirmaciones", []) if isinstance(datos, dict) else [])
                    if isinstance(a, dict) and a.get("texto")]
    problemas = [a for a in afirmaciones if a.get("estado") in ("dudoso", "falso")]
    corregido = guion
    if problemas:
        lista = "\n".join(f"- \"{p['texto']}\" → {p.get('correccion') or 'quitarlo'}" for p in problemas)
        corregido = ia.texto(f"""Corrige este guion: cambia o quita SOLO estas afirmaciones problemáticas,
deja todo lo demás igual (mismo estilo, mismo largo aproximado, mismo idioma {perfil.idioma}).

PROBLEMAS:
{lista}

GUION:
{guion}

Devuelve SOLO el texto narrado corregido.""")
    return {"guion": corregido, "afirmaciones": afirmaciones, "problemas": len(problemas)}


def titulos(guion: str, tema: str, perfil) -> list[str]:
    datos = ia.json_ia(f"""Escribe 5 títulos para este video corto (idioma {perfil.idioma}). Máximo 60 caracteres,
con curiosidad pero sin mentir ni exagerar. Ordena del mejor al peor.
Tema: {tema}
Guion: {guion[:900]}
JSON: {{"titulos": ["..."]}}""")
    lista = datos.get("titulos", []) if isinstance(datos, dict) else datos
    return [str(t).strip().strip('"')[:100] for t in lista if str(t).strip()][:5]


def _ajustar_largo(guion: str, objetivo: int) -> str:
    for _ in range(2):
        n = guiones.contar_palabras(guion)
        if objetivo * 0.88 <= n <= objetivo * 1.12:
            break
        accion = "Alárgalo con un dato más" if n < objetivo else "Acórtalo quitando lo menos sorprendente"
        guion = guiones._limpiar(ia.texto(
            f"Este guion tiene {n} palabras y necesita unas {objetivo}. {accion}, sin tocar la primera frase "
            "ni el cierre. Devuelve solo el texto narrado.\n\n" + guion)) or guion
    return guion


def recortar(guion: str, maximo: int) -> str:
    """Si el guion sigue largo, quita oraciones del medio (conserva el gancho y el cierre)."""
    import re as _re

    oraciones = [o for o in _re.split(r"(?<=[.!?…])\s+", guion.strip()) if o]
    while guiones.contar_palabras(" ".join(oraciones)) > maximo and len(oraciones) > 4:
        del oraciones[len(oraciones) - 3]  # la penúltima oración del cuerpo, antes del cierre
    return " ".join(oraciones)


def crear(perfil, tema: str, gancho_sugerido: str = "", avisar=print) -> dict:
    """Devuelve {"guion", "gancho", "fuentes", "verificacion", "critica", "titulos"}."""
    objetivo = guiones.palabras_objetivo(perfil.duracion, perfil.idioma, perfil.velocidad_voz)
    try:
        investigacion = investigar(tema, perfil.idioma, avisar)
    except Exception:
        investigacion = []
    try:
        gancho = elegir_gancho(tema, perfil, investigacion, gancho_sugerido)
    except Exception:
        gancho = gancho_sugerido
    avisar(f"    … gancho: «{gancho}»")
    guion = guiones._limpiar(escribir(tema, perfil, gancho, investigacion, perfil.duracion))
    critica: dict = {}
    try:
        critica = criticar(guion, perfil)
        avisar(f"    … crítica: {critica.get('promedio', 0)}/10")
        if critica.get("promedio", 10) < 8 and critica.get("cambios"):
            guion = guiones._limpiar(mejorar(guion, critica, perfil, objetivo)) or guion
    except Exception:
        pass
    guion = _ajustar_largo(guion, objetivo)
    verificacion: dict = {"afirmaciones": [], "problemas": 0}
    try:
        verificacion = verificar(guion, investigacion, perfil)
        guion = guiones._limpiar(verificacion.pop("guion")) or guion
        avisar(f"    … verificación: {len(verificacion['afirmaciones'])} datos revisados, "
               f"{verificacion['problemas']} corregido(s)")
    except Exception as exc:
        avisar(f"    ⚠ no se pudo verificar ({exc})")
    # La verificación reescribe el guion y puede alargarlo: se vuelve a medir y, si hace falta, se recorta.
    guion = recortar(_ajustar_largo(guion, objetivo), round(objetivo * 1.12))
    try:
        lista_titulos = titulos(guion, tema, perfil)
    except Exception:
        lista_titulos = []
    return {"guion": guion, "gancho": gancho, "titulos": lista_titulos, "critica": critica,
            "verificacion": verificacion,
            "fuentes": [{"titulo": f["titulo"], "url": f["url"]} for f in investigacion]}
