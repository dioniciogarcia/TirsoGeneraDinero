"""Arma el paquete portable de Windows (lo usa GitHub Actions).

    python -m tirso.empaquetar icono <archivo.ico>
    python -m tirso.empaquetar paquete --runtime <python base> --site <site-packages>
        --herramientas <carpeta con ffmpeg.exe y ffprobe.exe> --lanzador <TirsoGeneraDinero.exe>
        --salida <carpeta>

Resultado en <salida>:
    TirsoGeneraDinero/                       carpeta lista para usar
    TirsoGeneraDinero-windows-x64.zip        programa completo
    TirsoGeneraDinero-codigo.zip             solo app/ (sin resource/) para actualizaciones rápidas
    manifest.json                            versión, huellas y SHA-256 de los ZIP
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
NOMBRE = "TirsoGeneraDinero"
APP_INCLUIR = ["app", "tirso", "webui", "resource", "cli.py", "main.py", "config.example.toml",
               "pyproject.toml", "LICENSE", "GUIA_TIRSO.md"]
IGNORAR = shutil.ignore_patterns("__pycache__", "*.pyc", "*.pyo")

LEEME = """TirsoGeneraDinero {version}
=========================

ESPAÑOL
1. Abre TirsoGeneraDinero.exe (doble clic). Se abre el panel en tu navegador.
   Si Windows muestra "Windows protegió su PC": Más información -> Ejecutar de todas formas.
2. En Ajustes pega tus claves gratuitas de Groq y Pexels.
3. Tus canales, videos y configuración se guardan en Documentos\\TirsoGeneraDinero.
   Las actualizaciones (Ajustes -> Actualizaciones) nunca borran esa carpeta.
No muevas archivos dentro de esta carpeta: el programa necesita python, app y tools.

ENGLISH
1. Open TirsoGeneraDinero.exe (double click). The panel opens in your browser.
   If Windows shows "Windows protected your PC": More info -> Run anyway.
2. In Settings paste your free Groq and Pexels keys.
3. Your channels, videos and settings live in Documents\\TirsoGeneraDinero.
   Updates (Settings -> Updates) never delete that folder.
"""


def sha256_archivo(ruta: Path) -> str:
    h = hashlib.sha256()
    with ruta.open("rb") as archivo:
        for trozo in iter(lambda: archivo.read(1024 * 1024), b""):
            h.update(trozo)
    return h.hexdigest()


def huella_carpeta(carpeta: Path) -> str:
    h = hashlib.sha256()
    for archivo in sorted(p for p in carpeta.rglob("*") if p.is_file() and "__pycache__" not in p.parts):
        h.update(archivo.relative_to(carpeta).as_posix().encode())
        h.update(sha256_archivo(archivo).encode())
    return h.hexdigest()


def huella_motor(nodo: Path) -> str:
    """Cambia si cambian las dependencias del motor Estudio o la versión de Node."""
    h = hashlib.sha256()
    bloqueo = RAIZ / "tirso" / "estudio" / "motor" / "package-lock.json"
    if bloqueo.is_file():
        h.update(sha256_archivo(bloqueo).encode())
    for nombre in ("node.exe", "bin/node"):
        if (nodo / nombre).is_file():
            h.update(sha256_archivo(nodo / nombre).encode())
    return h.hexdigest()


def version_python(runtime: Path) -> str:
    for nombre in ("python.exe", "bin/python3"):
        ejecutable = runtime / nombre
        if ejecutable.is_file():
            salida = subprocess.run([str(ejecutable), "-I", "-c", "import sys,sysconfig;"
                                     "print(sys.version.split()[0], sysconfig.get_platform())"],
                                    capture_output=True, text=True, check=True)
            return salida.stdout.strip()
    raise SystemExit(f"No hay Python en {runtime}")


def comprimir(origen: Path, destino: Path, prefijo: str) -> None:
    with zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as archivo:
        for ruta in sorted(origen.rglob("*")):
            if ruta.is_file():
                archivo.write(ruta, f"{prefijo}/{ruta.relative_to(origen).as_posix()}")


def copiar_app(destino: Path) -> None:
    destino.mkdir(parents=True)
    for nombre in APP_INCLUIR:
        origen = RAIZ / nombre
        if origen.is_dir():
            shutil.copytree(origen, destino / nombre, ignore=IGNORAR)
        elif origen.is_file():
            shutil.copy2(origen, destino / nombre)
    # Carpetas de usuario que nunca deben viajar en el paquete.
    for sobrante in ("tirso/musica", "storage", "salida"):
        musica = destino / sobrante
        if musica.is_dir():
            for hijo in musica.iterdir():
                if hijo.is_dir():
                    shutil.rmtree(hijo)


def armar(args: argparse.Namespace) -> dict:
    version = (RAIZ / "tirso" / "VERSION").read_text(encoding="utf-8").strip()
    salida = Path(args.salida).resolve()
    shutil.rmtree(salida, ignore_errors=True)
    dist = salida / NOMBRE
    runtime, site = Path(args.runtime), Path(args.site)

    shutil.copytree(runtime, dist / "python",
                    ignore=shutil.ignore_patterns("site-packages", "__pycache__", "*.pyc", "test", "tests"))
    if (runtime / "Lib").is_dir():
        sitio_destino = dist / "python" / "Lib" / "site-packages"
    else:
        sitio_destino = next((dist / "python" / "lib").glob("python3.*")) / "site-packages"
    shutil.copytree(site, sitio_destino, ignore=IGNORAR, dirs_exist_ok=True)
    copiar_app(dist / "app")
    icono(str(dist / "app" / "tirso" / "icono.ico"))
    herramientas = dist / "tools"
    herramientas.mkdir()
    for nombre in ("ffmpeg.exe", "ffprobe.exe", "ffmpeg", "ffprobe", "LICENSE.txt"):
        origen = Path(args.herramientas) / nombre
        if origen.is_file():
            shutil.copy2(origen, herramientas / nombre)
    nodo = Path(args.herramientas) / "node"
    if nodo.is_dir():  # Node.js para el motor Estudio
        shutil.copytree(nodo, herramientas / "node")
    shutil.copy2(args.lanzador, dist / f"{NOMBRE}.exe")
    (dist / "LEEME.txt").write_text(LEEME.format(version=version), encoding="utf-8-sig")

    huellas = {
        "python": hashlib.sha256(version_python(runtime).encode()).hexdigest(),
        "dependencias": sha256_archivo(RAIZ / "uv.lock"),
        "recursos": huella_carpeta(RAIZ / "resource"),
        "lanzador": sha256_archivo(RAIZ / "tirso" / "lanzador.py"),
        "motor": huella_motor(Path(args.herramientas) / "node"),
    }
    local = {"version": version, "huellas": huellas}
    (dist / "manifest.json").write_text(json.dumps(local, indent=2), encoding="utf-8")

    zip_completo = salida / f"{NOMBRE}-windows-x64.zip"
    comprimir(dist, zip_completo, NOMBRE)
    codigo = salida / "_codigo"
    shutil.copytree(dist / "app", codigo, ignore=shutil.ignore_patterns("resource", "__pycache__", "node_modules"))
    zip_codigo = salida / f"{NOMBRE}-codigo.zip"
    comprimir(codigo, zip_codigo, "app")
    shutil.rmtree(codigo)

    manifiesto = {**local, "archivos": {
        z.name: {"sha256": sha256_archivo(z), "tamano": z.stat().st_size} for z in (zip_completo, zip_codigo)
    }}
    (salida / "manifest.json").write_text(json.dumps(manifiesto, indent=2), encoding="utf-8")
    return manifiesto


def icono(destino: str) -> None:
    from PIL import Image, ImageDraw

    lado = 256
    imagen = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
    dibujo = ImageDraw.Draw(imagen)
    dibujo.rounded_rectangle((8, 8, lado - 8, lado - 8), radius=56, fill=(61, 220, 132, 255))
    dibujo.polygon([(96, 70), (96, 186), (190, 128)], fill=(14, 17, 22, 255))
    imagen.save(destino, sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="accion", required=True)
    p_icono = sub.add_parser("icono")
    p_icono.add_argument("destino")
    p_paquete = sub.add_parser("paquete")
    for nombre in ("--runtime", "--site", "--herramientas", "--lanzador", "--salida"):
        p_paquete.add_argument(nombre, required=True)
    args = parser.parse_args(argv)
    if args.accion == "icono":
        icono(args.destino)
    else:
        print(json.dumps(armar(args), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
