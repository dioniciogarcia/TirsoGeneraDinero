"""Prueba del motor Estudio sin internet: 4 segundos con escenas de texto y cierre.

Uso: python -m tirso.estudio.prueba salida.mp4
"""

from __future__ import annotations

import sys
import tempfile
from pathlib import Path


def main(argv: list[str] | None = None) -> int:
    import subprocess

    from tirso.estudio import render, sonidos

    salida = Path((argv or sys.argv[1:] or ["prueba_estudio.mp4"])[0]).resolve()
    with tempfile.TemporaryDirectory() as carpeta:
        publico = Path(carpeta)
        subprocess.run([sonidos.ffmpeg(), "-loglevel", "error", "-y", "-f", "lavfi", "-i", "sine=f=220:d=3",
                        str(publico / "voz.mp3")], check=True)
        sonidos.musica(publico / "musica.mp3", 4, "noche")
        sonidos.copiar_efectos(publico / "sfx")
        palabras = [{"texto": t, "ini": i * 0.4, "fin": i * 0.4 + 0.3}
                    for i, t in enumerate("Prueba del motor Estudio: 140 grados. Sígueme".split())]
        plan = {"duracion": 4, "idioma": "es", "formato": "9:16", "palabras": palabras,
                "escenas": [{"ini": 0, "fin": 1.4, "tipo": "texto", "texto": "Prueba", "fondo": "neon", "grafico": "cerebro"},
                            {"ini": 1.4, "fin": 2.6, "tipo": "objeto", "grafico": "termometro", "fondo": "calida",
                             "numero": {"valor": 140, "sufijo": "°C"}},
                            {"ini": 2.6, "fin": 4, "tipo": "cierre", "fondo": "calida"}],
                "sonidos": [{"en": 1.2, "archivo": "sfx/whoosh.mp3"}],
                "audio": {"voz": "voz.mp3", "musica": "musica.mp3"}}
        render.renderizar(plan, publico, salida)
    print(f"OK {salida} ({salida.stat().st_size // 1024} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
