"""El "director": convierte el guion en escenas (qué objeto, qué número, qué etiqueta).

La IA devuelve un JSON; aquí se valida todo para que un error de la IA nunca
rompa el video: lo que no se entiende se corrige o se descarta.
"""

from __future__ import annotations

import json
import re

FONDOS = ("calida", "noche", "neon", "fria", "verde")
EFECTOS = ("vapor", "brillo", "moleculas", "chispas", "ninguno")
VARIANTES = ("normal", "dorado", "gris", "apagado", "recuerdo")
GRAFICOS = ("cerebro", "termometro", "moleculas")
TIPOS = ("objeto", "iconos", "texto", "cierre")
MAX_OBJETOS = 10


def armar_prompt(guion: str, tema: str, nicho: str, idioma: str = "es") -> str:
    return f"""Eres director de arte de videos educativos verticales (estilo explicativo con ilustraciones 3D).
Convierte este guion en escenas. Tema: {tema}. Canal: {nicho}.

GUION:
{guion}

Devuelve SOLO un JSON válido con esta forma:
{{
  "objetos": {{"clave_corta": "English prompt describing ONE physical object, e.g. 'a fresh golden bread loaf'"}},
  "escenas": [
    {{"desde": "primeras 3 a 5 palabras EXACTAS de la frase donde empieza la escena",
      "tipo": "objeto | iconos | texto | cierre",
      "objeto": "clave de objetos (para tipo objeto)",
      "grafico": "cerebro | termometro | moleculas | null",
      "fondo": "calida | noche | neon | fria | verde",
      "efecto": "vapor | brillo | moleculas | chispas | ninguno",
      "variante": "normal | dorado | gris | apagado | recuerdo",
      "camara": "acercar | alejar",
      "numero": {{"valor": 140, "prefijo": "", "sufijo": "°C"}} o null,
      "etiqueta": "nombre corto de un concepto (máx. 4 palabras) o null",
      "etiqueta_palabra": "palabra exacta del guion donde aparece la etiqueta o null",
      "iconos": [{{"objeto": "clave", "palabra": "palabra exacta del guion"}}],
      "texto": "solo para tipo texto: frase corta",
      "capa": {{"objeto": "clave de otro objeto que BROTA o APARECE encima del principal", "palabra": "palabra exacta donde aparece"}} o null,
      "enfasis": "la palabra más fuerte de la escena (exacta del guion): ahí la cámara da un golpe"}}
  ]
}}

Reglas:
- Una escena por frase, de 1,5 a 3 segundos (unas 4 a 8 palabras). Si una frase es larga, pártela en dos escenas
  (la segunda con "desde" en la mitad de la frase). En orden, sin saltarse partes del guion.
- Alterna: objeto → gráfico → objeto con número/etiqueta → íconos. Que la imagen cambie seguido.
- "desde" debe copiar EXACTAMENTE palabras del guion, con sus tildes y signos.
- Máximo {MAX_OBJETOS} objetos distintos. Cada objeto es UNA cosa física que se pueda dibujar sola (nada de escenas, personas ni texto).
- Reutiliza el objeto principal 2 o 3 veces cambiando "variante" o "efecto" (por ejemplo, normal → gris → dorado): eso engancha.
- "numero" solo si ese número aparece escrito en el guion, con el mismo valor.
- Usa "grafico": "cerebro" cuando se hable de la mente o el cerebro, "termometro" con temperaturas.
- "iconos": 2 a 4 objetos cuando el guion enumera cosas; "palabra" es cuando aparece cada uno.
- La última escena es "cierre" y empieza donde el guion invita a seguir el canal (si no hay invitación, en la última frase).
- Fondos: calida (comida, hogar), noche (sueño, espacio), neon (mente, tecnología), fria (agua, salud), verde (naturaleza, dinero).
- Las claves de objetos en minúsculas sin espacios. Los prompts de objetos SIEMPRE en inglés.
"""


def _extraer_json(texto: str) -> dict:
    texto = texto.strip()
    texto = re.sub(r"^```(?:json)?|```$", "", texto, flags=re.M).strip()
    inicio, fin = texto.find("{"), texto.rfind("}")
    if inicio < 0 or fin < 0:
        raise ValueError("la IA no devolvió JSON")
    return json.loads(texto[inicio:fin + 1])


def _numero(valor, guion: str):
    if not isinstance(valor, dict):
        return None
    try:
        n = float(valor.get("valor"))
    except (TypeError, ValueError):
        return None
    # Solo números que de verdad están en el guion (evita cifras inventadas).
    cifras = {float(c.replace(".", "").replace(",", ".")) for c in re.findall(r"\d[\d.,]*\d|\d", guion)
              if c.replace(".", "").replace(",", "").isdigit()}
    if n not in cifras:
        return None
    decimales = 0 if n.is_integer() else 1
    return {"valor": n, "prefijo": str(valor.get("prefijo") or "")[:3],
            "sufijo": str(valor.get("sufijo") or "")[:10], "decimales": decimales}


def validar(datos: dict, guion: str) -> dict:
    objetos = {}
    for clave, prompt in list((datos.get("objetos") or {}).items())[:MAX_OBJETOS]:
        clave = re.sub(r"[^a-z0-9_]", "", str(clave).lower())[:30]
        if clave and isinstance(prompt, str) and prompt.strip():
            objetos[clave] = prompt.strip()[:300]
    escenas = []
    for e in datos.get("escenas") or []:
        if not isinstance(e, dict) or not str(e.get("desde") or "").strip():
            continue
        tipo = e.get("tipo") if e.get("tipo") in TIPOS else "objeto"
        limpia = {
            "desde": str(e["desde"]).strip(),
            "tipo": tipo,
            "fondo": e.get("fondo") if e.get("fondo") in FONDOS else "calida",
            "efecto": e.get("efecto") if e.get("efecto") in EFECTOS else "ninguno",
            "variante": e.get("variante") if e.get("variante") in VARIANTES else "normal",
            "camara": "alejar" if e.get("camara") == "alejar" else "acercar",
        }
        if e.get("grafico") in GRAFICOS:
            limpia["grafico"] = e["grafico"]
        objeto = re.sub(r"[^a-z0-9_]", "", str(e.get("objeto") or "").lower())
        if objeto in objetos:
            limpia["objeto"] = objeto
        numero = _numero(e.get("numero"), guion)
        if numero:
            limpia["numero"] = numero
        if isinstance(e.get("etiqueta"), str) and e["etiqueta"].strip():
            limpia["etiqueta"] = e["etiqueta"].strip()[:40]
            if isinstance(e.get("etiqueta_palabra"), str):
                limpia["etiqueta_palabra"] = e["etiqueta_palabra"].strip()
        if tipo == "iconos":
            iconos = [{"objeto": re.sub(r"[^a-z0-9_]", "", str(i.get("objeto", "")).lower()),
                       "palabra": str(i.get("palabra") or "")}
                      for i in (e.get("iconos") or []) if isinstance(i, dict)]
            iconos = [i for i in iconos if i["objeto"] in objetos][:4]
            if len(iconos) < 2:
                limpia["tipo"] = "objeto"
                if iconos:
                    limpia["objeto"] = iconos[0]["objeto"]
            else:
                limpia["iconos"] = iconos
        if tipo == "texto":
            limpia["texto"] = str(e.get("texto") or "").strip()[:90]
            if not limpia["texto"]:
                limpia["tipo"] = "objeto"
        capa = e.get("capa")
        if isinstance(capa, dict):
            clave_capa = re.sub(r"[^a-z0-9_]", "", str(capa.get("objeto") or "").lower())
            if clave_capa in objetos:
                limpia["capa"] = {"objeto": clave_capa, "palabra": str(capa.get("palabra") or "")[:40]}
        if isinstance(e.get("enfasis"), str) and e["enfasis"].strip():
            limpia["enfasis"] = e["enfasis"].strip()[:40]
        if tipo == "cierre":
            limpia["texto"] = str(e.get("texto") or "").strip()[:20]
        # Una escena de objeto sin objeto ni gráfico se queda con el último objeto usado.
        if limpia["tipo"] == "objeto" and "objeto" not in limpia and "grafico" not in limpia:
            anterior = next((x["objeto"] for x in reversed(escenas) if x.get("objeto")), None)
            if anterior:
                limpia["objeto"] = anterior
            elif objetos:
                limpia["objeto"] = next(iter(objetos))
            else:
                limpia["tipo"], limpia["texto"] = "texto", limpia["desde"]
        escenas.append(limpia)
    if not escenas:
        raise ValueError("el plan no tiene escenas")
    if escenas[-1]["tipo"] != "cierre":
        escenas.append({"desde": "", "tipo": "cierre", "fondo": escenas[-1]["fondo"], "ultima_frase": True})
    return {"objetos": objetos, "escenas": escenas}


def plan_de_respaldo(guion: str) -> dict:
    """Si la IA falla: una escena de texto por frase y cierre."""
    frases = [f.strip() for f in re.split(r"(?<=[.?!])\s+", guion) if f.strip()]
    escenas = [{"desde": " ".join(f.split()[:4]), "tipo": "texto", "texto": f[:90],
                "fondo": FONDOS[i % 3], "efecto": "chispas" if i % 2 else "ninguno"} for i, f in enumerate(frases[:-1])]
    escenas.append({"desde": " ".join(frases[-1].split()[:4]) if frases else "", "tipo": "cierre", "fondo": "calida"})
    return {"objetos": {}, "escenas": escenas}


def dirigir(guion: str, tema: str, nicho: str, idioma: str = "es", generar=None) -> dict:
    if generar is None:
        from app.services import llm  # importación tardía: requiere config.toml

        generar = llm._generate_response
    ultimo_error = None
    for _ in range(2):
        try:
            respuesta = generar(armar_prompt(guion, tema, nicho, idioma)) or ""
            if respuesta.strip().lower().startswith("error:"):
                raise RuntimeError(respuesta.strip()[6:].strip())
            return validar(_extraer_json(respuesta), guion)
        except (ValueError, json.JSONDecodeError) as exc:
            ultimo_error = exc
    print(f"    ⚠ El director no dio un plan válido ({ultimo_error}); se usa el plan simple.")
    return plan_de_respaldo(guion)
