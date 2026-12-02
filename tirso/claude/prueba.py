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
    probar_masivo(Path(salida).resolve().with_name("masivo_prueba.png"))


def probar_masivo(salida: Path) -> None:
    """Compila el motor masivo con el ejemplo del celular y saca 6 fotogramas de escenas distintas."""
    import json

    from tirso.claude import director, masivo
    from tirso.estudio import render, sonidos

    datos = json.loads((claude.PLANTILLA / "ejemplos" / "masivo" / "produccion.json").read_text(encoding="utf-8"))
    palabras, t = [], 0.2
    for w in datos["script"].split():
        palabras.append({"texto": w, "ini": round(t, 2), "fin": round(t + 0.3, 2)})
        t += 0.37
    duracion = round(t + 1.6, 2)
    perfil = SimpleNamespace(nombre="Prueba", nicho="tecnología", idioma="es", logo_para=lambda tema: None)
    with tempfile.TemporaryDirectory() as tmp:
        proyecto = Path(tmp) / "claude"
        (proyecto / "public").mkdir(parents=True)
        subprocess.run([sonidos.ffmpeg(), "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono",
                        "-t", "3", str(proyecto / "public" / "voz.mp3")], check=True)
        claude.preparar(perfil, "Prueba", datos["script"], proyecto, palabras, duracion, con_plan=True)
        (proyecto / "produccion").mkdir(exist_ok=True)
        plan = director.plan_masivo({**datos, "shots": director.sincronizar(datos["shots"], palabras, duracion)})
        masivo.escribir_proyecto(proyecto, plan)
        segundos = [round((p["ini"] + p["fin"]) / 2, 2) for p in plan["planos"][::5]][:6]
        try:
            r = subprocess.run([render.node(), "revisar.mjs", str(proyecto / "fotos"), ",".join(map(str, segundos)), "0.25"],
                               cwd=proyecto, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=900)
            assert r.returncode == 0, r.stderr[-800:]
            fotos = json.loads(r.stdout.strip().splitlines()[-1])["fotos"]
            hojas = claude.hojas(fotos, proyecto / "fotos")
            shutil.copy2(hojas[0], salida)
            print("Motor masivo OK:", len(fotos), "fotogramas en", salida)
        finally:
            claude.quitar_enlace(proyecto)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "claude_prueba.mp4")
