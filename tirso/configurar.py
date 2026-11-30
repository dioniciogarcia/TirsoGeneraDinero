"""Asistente de configuración en español.

Crea config.toml (si no existe) y pide las claves gratuitas necesarias:
  - Groq (escribe los guiones)       https://console.groq.com/keys
  - Pexels (clips de video gratis)    https://www.pexels.com/api/
  - Telegram (opcional, para recibir los videos en el celular)

Ejecútalo con CONFIGURAR.bat. Puedes volver a ejecutarlo cuando quieras;
si dejas una respuesta vacía se conserva el valor anterior.
"""

from __future__ import annotations

import json
import re
import shutil
import tomllib

import requests

from tirso.perfiles import RAIZ_PROYECTO, raiz_ejecucion

CONFIG = raiz_ejecucion() / "config.toml"
EJEMPLO = RAIZ_PROYECTO / "config.example.toml"


def _valor_toml(valor) -> str:
    if isinstance(valor, bool):
        return "true" if valor else "false"
    if isinstance(valor, (int, float)):
        return str(valor)
    if isinstance(valor, list):
        return "[" + ", ".join(_valor_toml(v) for v in valor) + "]"
    return json.dumps(str(valor), ensure_ascii=False)


def poner_valor(texto: str, seccion: str, clave: str, valor) -> str:
    """Escribe clave = valor dentro de [seccion], conservando comentarios.

    Reemplaza la línea si existe (también si está comentada con '# clave =');
    si no, la agrega al final de la sección. Crea la sección si falta.
    """
    linea_nueva = f"{clave} = {_valor_toml(valor)}"
    encabezado = re.compile(r"^\[([^\]]+)\]\s*$", re.M)
    secciones = list(encabezado.finditer(texto))
    inicio = fin = None
    for i, m in enumerate(secciones):
        if m.group(1).strip() == seccion:
            inicio = m.end()
            fin = secciones[i + 1].start() if i + 1 < len(secciones) else len(texto)
            break
    if inicio is None:
        separador = "" if texto.endswith("\n") or not texto else "\n"
        return f"{texto}{separador}\n[{seccion}]\n{linea_nueva}\n"

    cuerpo = texto[inicio:fin]
    patron_activo = re.compile(rf"^{re.escape(clave)}\s*=.*$", re.M)
    patron_comentado = re.compile(rf"^#\s*{re.escape(clave)}\s*=.*$", re.M)
    if patron_activo.search(cuerpo):
        cuerpo = patron_activo.sub(lambda _: linea_nueva, cuerpo, count=1)
    elif patron_comentado.search(cuerpo):
        cuerpo = patron_comentado.sub(lambda _: linea_nueva, cuerpo, count=1)
    else:
        cuerpo = cuerpo.rstrip("\n") + f"\n{linea_nueva}\n\n"
    return texto[:inicio] + cuerpo + texto[fin:]


AJUSTES_FIJOS = [
    ("app", "llm_provider", "groq"),
    ("ui", "language", "es"),
    ("ui", "video_language", "es"),
    ("ui", "voice_name", "es-BO-MarceloNeural-Male"),
    ("ui", "font_name", "BeVietnamPro-Bold.ttf"),
    ("ui", "subtitle_position", "two_thirds_bottom"),
    ("ui", "open_task_folder_on_completion", False),
]


def preguntar(mensaje: str, actual: str = "") -> str:
    pista = " (Enter = dejar como está)" if actual else ""
    respuesta = input(f"{mensaje}{pista}: ").strip()
    return respuesta or actual


def buscar_chat_id(token: str) -> str:
    try:
        datos = requests.get(
            f"https://api.telegram.org/bot{token}/getUpdates", timeout=30
        ).json()
    except Exception as exc:
        print(f"  ⚠ No se pudo consultar Telegram: {exc}")
        return ""
    for actualizacion in reversed(datos.get("result", [])):
        mensaje = actualizacion.get("message") or {}
        chat = mensaje.get("chat") or {}
        if chat.get("id"):
            return str(chat["id"])
    return ""


def main() -> int:
    print("=== Configuración de TirsoGeneraDinero ===\n")
    if not CONFIG.exists():
        CONFIG.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(EJEMPLO, CONFIG)
        print("✓ Se creó config.toml\n")

    texto = CONFIG.read_text(encoding="utf-8")
    actual = tomllib.loads(texto)
    app = actual.get("app", {})
    tirso = actual.get("tirso", {})

    for seccion, clave, valor in AJUSTES_FIJOS:
        texto = poner_valor(texto, seccion, clave, valor)

    print("1) Clave de Groq (gratis, escribe los guiones).")
    print("   Créala en https://console.groq.com/keys  →  'Create API Key'")
    groq = preguntar("   Pega la clave", app.get("groq_api_key", ""))
    texto = poner_valor(texto, "app", "groq_api_key", groq)

    print("\n2) Clave de Pexels (gratis, clips de video).")
    print("   Créala en https://www.pexels.com/api/  →  'Your API Key'")
    pexels_actual = (app.get("pexels_api_keys") or [""])[0]
    pexels = preguntar("   Pega la clave", pexels_actual)
    texto = poner_valor(texto, "app", "pexels_api_keys", [pexels] if pexels else [])

    print("\n3) Telegram (OPCIONAL: recibir cada video en el celular).")
    print("   En Telegram habla con @BotFather → /newbot → copia el token.")
    token = preguntar("   Pega el token (o Enter para saltar)",
                      tirso.get("telegram_token", ""))
    chat_id = tirso.get("telegram_chat_id", "")
    if token:
        print("   Ahora abre tu bot en Telegram y envíale cualquier mensaje (por ej. 'hola').")
        input("   Cuando lo hayas enviado, presiona Enter aquí...")
        encontrado = buscar_chat_id(token)
        if encontrado:
            chat_id = encontrado
            print(f"   ✓ Chat encontrado: {chat_id}")
        elif not chat_id:
            print("   ⚠ No encontré tu mensaje. Vuelve a ejecutar CONFIGURAR.bat después.")
        texto = poner_valor(texto, "tirso", "telegram_token", token)
        texto = poner_valor(texto, "tirso", "telegram_chat_id", chat_id)

    tomllib.loads(texto)  # verificación: no guardar un archivo roto
    CONFIG.write_text(texto, encoding="utf-8")
    print("\n✓ Configuración guardada en config.toml (este archivo no se sube a GitHub).")
    if not groq or not pexels:
        print("⚠ Faltan claves: sin Groq y Pexels no se pueden generar videos.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
