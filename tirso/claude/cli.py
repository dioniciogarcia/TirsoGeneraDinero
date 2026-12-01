"""Conexión con Claude Code (la app `claude` de Anthropic) usando la suscripción del usuario.

Claude Pro/Max no da claves de API: el programa llama al `claude` instalado en la PC en modo sin
ventana (`claude -p`). Se quitan del entorno las variables que harían que Claude Code cobre por API
en lugar de usar la suscripción.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import threading
import time
from pathlib import Path

HERRAMIENTAS = "Read,Write,Edit,Glob,Grep"
HERRAMIENTAS_DIRECTOR = HERRAMIENTAS + ",WebSearch,WebFetch"  # el director investiga en internet
SIN_VENTANA = 0x08000000 if os.name == "nt" else 0
VENTANA_NUEVA = 0x00000010 if os.name == "nt" else 0
INSTALAR_WINDOWS = "irm https://claude.ai/install.ps1 | iex"

# Variables que cambian la forma de pagar (API, Bedrock, etc.). Se conservan las que solo dicen
# dónde está el inicio de sesión.
_PREFIJOS_CONFLICTO = ("ANTHROPIC_", "CLAUDE_CODE_USE_")
_CONFLICTO = ("AWS_BEARER_TOKEN_BEDROCK", "CLAUDE_CODE_GATEWAY_TOKEN_FILE_DESCRIPTOR")
_CONSERVAR = ("CLAUDE_CODE_OAUTH_TOKEN", "ANTHROPIC_CONFIG_DIR", "CLAUDE_CONFIG_DIR")


class ErrorClaude(RuntimeError):
    """Error con un mensaje listo para mostrarle al usuario."""


def _conflicto(nombre: str) -> bool:
    if nombre in _CONSERVAR:
        return False
    if nombre in _CONFLICTO or nombre.startswith(_PREFIJOS_CONFLICTO):
        return True
    return nombre.startswith("CLAUDE_CODE_SKIP_") and nombre.endswith("_AUTH")


def entorno(base: dict | None = None) -> dict:
    env = dict(os.environ if base is None else base)
    for nombre in [n for n in env if _conflicto(n)]:
        env.pop(nombre, None)
    env.setdefault("DISABLE_AUTOUPDATER", "1")  # que no se actualice a mitad de un video
    return env


def candidatos() -> list[Path]:
    inicio = Path.home()
    lista = [inicio / ".local" / "bin" / ("claude.exe" if os.name == "nt" else "claude")]
    if os.name == "nt":
        appdata = os.environ.get("APPDATA")
        if appdata:
            lista.append(Path(appdata) / "npm" / "claude.cmd")
        local = os.environ.get("LOCALAPPDATA")
        if local:
            lista.append(Path(local) / "Microsoft" / "WinGet" / "Links" / "claude.exe")
    return lista


def buscar(configurado: str = "") -> str | None:
    if configurado and Path(configurado).is_file():
        return configurado
    encontrado = shutil.which("claude")
    if encontrado:
        return encontrado
    for ruta in candidatos():
        if ruta.is_file():
            return str(ruta)
    return None


def _correr(comando: list[str], tiempo: float, entrada: str | None = None) -> subprocess.CompletedProcess:
    return subprocess.run(comando, input=entrada, capture_output=True, text=True, encoding="utf-8", errors="replace",
                          timeout=tiempo, env=entorno(), creationflags=SIN_VENTANA)


def estado(configurado: str = "") -> dict:
    """¿Está instalado Claude Code y con la sesión iniciada? No gasta uso del plan."""
    ruta = buscar(configurado)
    if not ruta:
        return {"instalado": False, "sesion": False, "ruta": "", "version": "", "cuenta": "", "ok": False}
    version = ""
    try:
        r = _correr([ruta, "--version"], 30)
        version = (r.stdout or "").strip().split(" ")[0]
    except (OSError, subprocess.TimeoutExpired):
        pass
    sesion, cuenta, metodo = False, "", ""
    try:
        r = _correr([ruta, "auth", "status"], 30)
        try:
            datos = json.loads(r.stdout or "{}")
        except ValueError:
            datos = {}
        metodo = str(datos.get("authMethod") or "")
        cuenta_datos = datos.get("account") if isinstance(datos.get("account"), dict) else {}
        cuenta = str(datos.get("email") or cuenta_datos.get("email") or "")
        sesion = r.returncode == 0 and metodo not in ("", "none")
    except (OSError, subprocess.TimeoutExpired):
        pass
    return {"instalado": True, "sesion": sesion, "ruta": ruta, "version": version, "cuenta": cuenta,
            "metodo": metodo, "ok": sesion}


def abrir_instalador() -> None:
    """Abre una ventana de PowerShell con el instalador oficial de Claude Code."""
    if os.name != "nt":
        raise ErrorClaude("Instálalo desde una terminal: curl -fsSL https://claude.ai/install.sh | bash")
    subprocess.Popen(["powershell", "-NoExit", "-ExecutionPolicy", "Bypass", "-Command",
                      f"{INSTALAR_WINDOWS}; Write-Host ''; Write-Host 'Listo. Vuelve al programa y pulsa Iniciar sesion.'"],
                     creationflags=VENTANA_NUEVA)


def abrir_inicio_sesion(configurado: str = "") -> None:
    """Abre una ventana donde Claude Code pide iniciar sesión en el navegador."""
    ruta = buscar(configurado)
    if not ruta:
        raise ErrorClaude("Primero instala Claude Code.")
    if os.name == "nt":
        subprocess.Popen(["cmd", "/k", ruta, "auth", "login"], creationflags=VENTANA_NUEVA, env=entorno())
    else:
        subprocess.Popen([ruta, "auth", "login"], env=entorno())


def traducir_error(texto: str) -> str:
    bajo = texto.lower()
    if "limit" in bajo and ("usage" in bajo or "reached" in bajo or "reset" in bajo):
        return ("Llegaste al límite de uso de tu plan de Claude por ahora. Se recupera solo en unas horas "
                f"(detalle: {texto[:200]})")
    if "login" in bajo or "not logged" in bajo or "authenticat" in bajo or "/login" in bajo:
        return "Claude Code no tiene la sesión iniciada. Ve a Ajustes → Claude y pulsa «Iniciar sesión»."
    if "credit balance" in bajo or "api key" in bajo:
        return "Claude Code está usando una clave de API en lugar de tu plan. Inicia sesión con tu cuenta de Claude."
    return texto[:500]


def _resumen_herramienta(bloque: dict) -> str:
    nombre = bloque.get("name", "")
    entrada = bloque.get("input") or {}
    archivo = entrada.get("file_path") or entrada.get("path") or entrada.get("pattern") or ""
    if archivo:
        archivo = Path(str(archivo)).name
    if nombre == "WebSearch":
        return f"investiga «{str(entrada.get('query', ''))[:60]}»"
    if nombre == "WebFetch":
        return f"lee una fuente ({str(entrada.get('url', ''))[:60]})"
    verbo = {"Read": "lee", "Write": "escribe", "Edit": "corrige", "Glob": "busca", "Grep": "busca"}.get(nombre, nombre)
    return f"{verbo} {archivo}".strip()


def ejecutar(prompt: str, carpeta: Path, sesion_id: str, reanudar: bool = False, modelo: str = "",
             max_turnos: int = 80, tiempo: float = 1800, avisar=print, configurado: str = "",
             herramientas: str = HERRAMIENTAS) -> dict:
    """Corre Claude Code en `carpeta` con permiso para leer y editar archivos de esa carpeta.

    Devuelve {"texto", "session_id", "turnos"}. Lanza ErrorClaude con un mensaje claro si falla.
    """
    ruta = buscar(configurado)
    if not ruta:
        raise ErrorClaude("Claude Code no está instalado. Ve a Ajustes → Claude.")
    comando = [ruta, "-p", "--output-format", "stream-json", "--verbose", "--tools", herramientas,
               "--allowedTools", herramientas, "--permission-mode", "acceptEdits", "--safe-mode",
               "--max-turns", str(max_turnos)]
    comando += ["--resume", sesion_id] if reanudar else ["--session-id", sesion_id]
    if modelo:
        comando += ["--model", modelo]
    proceso = subprocess.Popen(comando, cwd=carpeta, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                               stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace",
                               env=entorno(), creationflags=SIN_VENTANA)
    resultado: dict = {}
    errores: list[str] = []

    def leer_salida():
        for linea in proceso.stdout:
            linea = linea.strip()
            if not linea:
                continue
            try:
                evento = json.loads(linea)
            except ValueError:
                continue
            if evento.get("type") == "assistant":
                for bloque in (evento.get("message") or {}).get("content") or []:
                    if isinstance(bloque, dict) and bloque.get("type") == "tool_use":
                        avisar(f"      · Claude {_resumen_herramienta(bloque)}")
            elif evento.get("type") == "result":
                resultado.update(evento)

    def leer_errores():
        for linea in proceso.stderr:
            errores.append(linea.rstrip())

    hilos = [threading.Thread(target=leer_salida, daemon=True), threading.Thread(target=leer_errores, daemon=True)]
    for h in hilos:
        h.start()
    try:
        proceso.stdin.write(prompt)
        proceso.stdin.close()
    except OSError:
        pass
    limite = time.monotonic() + tiempo
    while proceso.poll() is None:
        if time.monotonic() > limite:
            proceso.kill()
            raise ErrorClaude(f"Claude tardó más de {round(tiempo / 60)} minutos y se detuvo.")
        time.sleep(0.5)
    for h in hilos:
        h.join(timeout=5)
    if not resultado:
        detalle = "\n".join(e for e in errores if e.strip())[-400:] or f"código {proceso.returncode}"
        raise ErrorClaude(traducir_error(detalle))
    texto = str(resultado.get("result") or "")
    if resultado.get("is_error") or resultado.get("subtype") not in (None, "success"):
        if resultado.get("subtype") == "error_max_turns":
            return {"texto": texto, "session_id": resultado.get("session_id") or sesion_id,
                    "turnos": resultado.get("num_turns"), "incompleto": True}
        raise ErrorClaude(traducir_error(texto or str(resultado.get("subtype"))))
    return {"texto": texto, "session_id": resultado.get("session_id") or sesion_id, "turnos": resultado.get("num_turns")}


def probar(configurado: str = "", modelo: str = "") -> dict:
    """Pide a Claude una respuesta mínima para confirmar que todo funciona (gasta muy poco)."""
    ruta = buscar(configurado)
    if not ruta:
        return {"ok": False, "mensaje": "Claude Code no está instalado"}
    comando = [ruta, "-p", "--output-format", "json", "--tools", "", "--safe-mode"]
    if modelo:
        comando += ["--model", modelo]
    try:
        r = _correr(comando, 180, entrada="Responde solo con la palabra: listo")
    except subprocess.TimeoutExpired:
        return {"ok": False, "mensaje": "no respondió en 3 minutos"}
    try:
        datos = json.loads(r.stdout or "{}")
    except ValueError:
        return {"ok": False, "mensaje": traducir_error((r.stderr or r.stdout or "")[-400:])}
    if datos.get("is_error") or r.returncode != 0:
        return {"ok": False, "mensaje": traducir_error(str(datos.get("result") or ""))}
    return {"ok": True, "mensaje": f"Claude respondió: {str(datos.get('result') or '').strip()[:40]}"}
