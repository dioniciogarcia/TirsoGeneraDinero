"""Música de fondo original (generada aquí, sin derechos de terceros) y efectos."""

from __future__ import annotations

import os
import shutil
import subprocess
from pathlib import Path

CARPETA = Path(__file__).resolve().parent / "sonidos"

# Acordes por ambiente (frecuencias en Hz).
AMBIENTES = {
    "calida": [(261.63, 329.63, 392.0, 493.88), (220.0, 261.63, 329.63, 392.0),
               (174.61, 220.0, 261.63, 329.63), (196.0, 246.94, 293.66, 329.63)],
    "noche": [(220.0, 261.63, 329.63, 415.3), (174.61, 220.0, 261.63, 349.23),
              (146.83, 174.61, 220.0, 293.66), (164.81, 207.65, 246.94, 329.63)],
    "neon": [(196.0, 233.08, 293.66, 349.23), (155.56, 196.0, 233.08, 311.13),
             (174.61, 207.65, 261.63, 311.13), (130.81, 155.56, 196.0, 261.63)],
}


def ffmpeg() -> str:
    return os.environ.get("IMAGEIO_FFMPEG_EXE") or shutil.which("ffmpeg") or "ffmpeg"


def musica(destino: Path, segundos: float, ambiente: str = "calida") -> Path:
    """Crea una frase musical corta (4 acordes) y la repite hasta cubrir el video."""
    acordes = AMBIENTES.get(ambiente, AMBIENTES["calida"])
    partes, n = [], 0
    for a, b, c, d in acordes:
        for k, frecuencia in enumerate((a, b, c, d, c, b, a * 2, b)):
            volumen = 0.32 if k % 4 == 0 else 0.22
            partes.append(f"sine=f={frecuencia}:d=0.45,volume={volumen},afade=t=in:d=0.02,"
                          f"afade=t=out:st=0.05:d=0.4[n{n}]")
            n += 1
    cadena = ";".join(partes) + ";" + "".join(f"[n{i}]" for i in range(n)) + f"concat=n={n}:v=0:a=1[m]"
    frase = destino.with_name(destino.stem + "_frase.wav")
    subprocess.run([ffmpeg(), "-loglevel", "error", "-y", "-filter_complex", cadena, "-map", "[m]",
                    "-ar", "48000", str(frase)], check=True)
    subprocess.run([ffmpeg(), "-loglevel", "error", "-y", "-stream_loop", "-1", "-i", str(frase),
                    "-af", "aecho=0.8:0.7:300|450:0.35|0.2,lowpass=f=2600,volume=0.9",
                    "-t", f"{segundos + 1:.2f}", "-ar", "48000", str(destino)], check=True)
    frase.unlink(missing_ok=True)
    return destino


def copiar_efectos(destino: Path) -> None:
    destino.mkdir(parents=True, exist_ok=True)
    for archivo in CARPETA.glob("*.mp3"):
        shutil.copy2(archivo, destino / archivo.name)
