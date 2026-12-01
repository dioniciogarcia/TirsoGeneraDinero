"""Escribe las notas de una versión (desde tirso/NOVEDADES.md) para GitHub Releases.

    python tirso/notas_version.py 1.1.0 notas.md
"""

import re
import sys
from pathlib import Path

PIE = ("\n\n---\nDescarga **TirsoGeneraDinero-windows-x64.zip**, descomprímelo y abre **TirsoGeneraDinero.exe**.\n"
       "Si ya lo tienes instalado, actualiza desde el panel: Ajustes › Actualizaciones.")


def notas(version: str, texto: str) -> str:
    m = re.search(r"^## " + re.escape(version) + r"\s*\n(.*?)(?=^## |\Z)", texto, re.S | re.M)
    return (m.group(1).strip() if m else f"TirsoGeneraDinero {version}") + PIE


if __name__ == "__main__":
    origen = Path(__file__).with_name("NOVEDADES.md").read_text(encoding="utf-8")
    Path(sys.argv[2]).write_text(notas(sys.argv[1], origen), encoding="utf-8")
