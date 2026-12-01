"""Convierte plan.json en video con el motor (Remotion + Chrome sin ventana)."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
from pathlib import Path

MOTOR = Path(__file__).resolve().parent / "motor"


def node() -> str | None:
    instalacion = os.environ.get("TIRSO_INSTALACION")
    if instalacion:
        propio = Path(instalacion) / "tools" / "node" / ("node.exe" if os.name == "nt" else "bin/node")
        if propio.is_file():
            return str(propio)
    return shutil.which("node")


def disponible() -> tuple[bool, str]:
    """¿Se puede usar el motor Estudio en esta PC?"""
    if not node():
        return False, "falta Node.js (viene incluido en el instalador)"
    if not (MOTOR / "node_modules" / "@remotion" / "cli" / "remotion-cli.js").is_file():
        return False, "falta el motor de video (node_modules); reinstala o actualiza el programa"
    return True, ""


def hilos() -> int:
    return max(1, min(4, (os.cpu_count() or 2) - 1))


def renderizar(plan: dict, publico: Path, salida: Path, avisar=print) -> Path:
    ok, motivo = disponible()
    if not ok:
        raise RuntimeError(f"Motor Estudio no disponible: {motivo}")
    for fuente in (MOTOR / "public").glob("*.ttf"):
        shutil.copy2(fuente, publico / fuente.name)
    archivo_plan = publico / "plan.json"
    archivo_plan.write_text(json.dumps({"plan": plan}, ensure_ascii=False), encoding="utf-8")
    comando = [node(), str(MOTOR / "node_modules" / "@remotion" / "cli" / "remotion-cli.js"), "render",
               "src/index.js", "Estudio", str(salida), f"--props={archivo_plan}", f"--public-dir={publico}",
               f"--concurrency={hilos()}", "--log=error", "--crf=20", "--gl=swangle"]
    navegador = os.environ.get("TIRSO_CHROME")
    if navegador:
        comando.append(f"--browser-executable={navegador}")
    avisar(f"    … dibujando el video ({plan['duracion']:.0f} s); esto tarda unos minutos")
    proceso = subprocess.run(comando, cwd=MOTOR, capture_output=True, text=True, encoding="utf-8", errors="replace",
                             creationflags=0x08000000 if os.name == "nt" else 0)
    if proceso.returncode != 0 or not salida.is_file():
        ultimo = [x for x in (proceso.stderr or proceso.stdout or "").splitlines() if x.strip()]
        raise RuntimeError("El motor de video falló: " + (ultimo[-1][:300] if ultimo else "sin detalle"))
    return salida
