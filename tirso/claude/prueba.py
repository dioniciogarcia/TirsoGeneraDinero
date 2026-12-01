"""Prueba del motor Claude sin gastar Claude: arma un proyecto con un ejemplo y renderiza 2 segundos.

Uso: python -m tirso.claude.prueba salida.mp4
"""

from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace

from tirso import claude


def main(salida: str) -> None:
    from tirso.estudio import sonidos

    guion = (claude.PLANTILLA / "ejemplos" / "galletas" / "guion.txt").read_text(encoding="utf-8")
    palabras = [{"texto": w, "ini": round(i * 0.35, 2), "fin": round(i * 0.35 + 0.3, 2)} for i, w in enumerate(guion.split())]
    perfil = SimpleNamespace(nombre="Prueba", nicho="ciencia", idioma="es", logo_para=lambda tema: None)
    with tempfile.TemporaryDirectory() as tmp:
        proyecto = Path(tmp) / "claude"
        (proyecto / "public").mkdir(parents=True)
        subprocess.run([sonidos.ffmpeg(), "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono",
                        "-t", "3", str(proyecto / "public" / "voz.mp3")], check=True)
        claude.preparar(perfil, "Prueba", guion, proyecto, palabras, 6.0)
        ejemplos = claude.PLANTILLA / "ejemplos"
        for nombre in ("Video.jsx", "Horno.jsx", "Trucos.jsx"):
            shutil.copy2(ejemplos / "galletas" / nombre, proyecto / "src" / nombre)
        shutil.copy2(ejemplos / "sal" / "Piezas.jsx", proyecto / "src" / "Piezas.jsx")
        try:
            fotos = claude.sacar_fotos(proyecto, 6.0, proyecto / "revision")
            assert fotos.get("ok"), fotos.get("error")
            hojas = claude.hojas(fotos["fotos"], proyecto / "revision")
            print("fotogramas:", len(fotos["fotos"]), "hojas:", len(hojas))
            claude.renderizar(proyecto, Path(salida).resolve(), 6.0)
            miniatura = claude.renderizar_miniatura(proyecto, Path(salida).resolve().with_suffix(".png"))
            assert miniatura, "no se pudo dibujar la miniatura"
            print("miniatura:", miniatura)
        finally:
            claude.quitar_enlace(proyecto)
    print("Motor Claude OK:", salida)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "claude_prueba.mp4")
