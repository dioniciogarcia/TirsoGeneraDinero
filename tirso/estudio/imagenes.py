"""Ilustraciones gratis: se generan con IA y se recortan (fondo transparente).

Proveedores:
- cloudflare: cuenta gratis de Cloudflare (Workers AI, FLUX.1 schnell). Mejor calidad.
- pollinations: sin cuenta. Más lento y de menor calidad; con clave gratis mejora.
Cada imagen se guarda en caché por su descripción, así un objeto repetido no se vuelve a pedir.
"""

from __future__ import annotations

import base64
import hashlib
import io
import re
import time
import urllib.parse
from pathlib import Path

import requests

ESTILO = (", single object centered, stylized 3D render, soft studio lighting, "
          "plain solid dark grey background, no text, no people, high detail")
ESTILO_2D = (", single object centered, flat 2D vector illustration, cartoon style, thick black outlines, "
             "vibrant flat colors, simple shapes, no shading, plain solid light grey background, no text, no people")
PROVEEDORES = ("cloudflare", "pollinations")
URL_CLOUDFLARE = ("https://api.cloudflare.com/client/v4/accounts/{cuenta}/ai/run/"
                  "@cf/black-forest-labs/flux-1-schnell")


class ErrorImagen(RuntimeError):
    pass


def _cloudflare(prompt: str, ajustes: dict, semilla: int) -> bytes:
    cuenta, token = ajustes.get("cloudflare_cuenta", ""), ajustes.get("cloudflare_token", "")
    if not cuenta or not token:
        raise ErrorImagen("faltan la cuenta o el token de Cloudflare")
    r = requests.post(URL_CLOUDFLARE.format(cuenta=cuenta), timeout=120,
                      headers={"Authorization": f"Bearer {token}"},
                      json={"prompt": prompt, "steps": 6, "seed": semilla})
    if r.status_code != 200:
        raise ErrorImagen(f"Cloudflare respondió {r.status_code}: {r.text[:160]}")
    datos = r.json()
    imagen = (datos.get("result") or datos).get("image")
    if not imagen:
        raise ErrorImagen("Cloudflare no devolvió imagen")
    return base64.b64decode(imagen)


def _pollinations(prompt: str, ajustes: dict, semilla: int) -> bytes:
    clave = ajustes.get("pollinations_clave", "")
    parametros = {"width": 768, "height": 768, "nologo": "true", "seed": semilla}
    if clave:
        url = "https://gen.pollinations.ai/image/" + urllib.parse.quote(prompt)
        parametros["model"] = "flux"
        cabeceras = {"Authorization": f"Bearer {clave}"}
    else:
        url = "https://image.pollinations.ai/prompt/" + urllib.parse.quote(prompt)
        cabeceras = {}
    for intento in range(8):
        r = requests.get(url, params=parametros, headers=cabeceras, timeout=150)
        if r.status_code == 200 and r.headers.get("content-type", "").startswith("image"):
            return r.content
        if r.status_code == 402 and "FREE_LIMIT" in r.text:  # gratis: 1 imagen cada 45 s por IP
            m = re.search(r"[Rr]etry after (\d+)\s*s", r.text)
            time.sleep(min(60, int(m.group(1)) if m else 45) + 2)
            continue
        if r.status_code in (429, 500, 502, 503):  # servicio gratis ocupado: se espera y se reintenta
            time.sleep(10 + intento * 5)
            continue
        raise ErrorImagen(f"Pollinations respondió {r.status_code}: {r.text[:160]}")
    raise ErrorImagen("Pollinations está ocupado; prueba más tarde o usa Cloudflare")


MODELO_URL = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx"
MODELO_MD5 = "fc16ebd8b0c10d971d3513d564d01e29"
_SESION = None


def _modelo(carpeta: Path) -> Path:
    """Descarga una sola vez el modelo que separa el objeto del fondo (IS-Net, 179 MB)."""
    import hashlib as _h

    carpeta.mkdir(parents=True, exist_ok=True)
    destino = carpeta / "isnet-general-use.onnx"
    if destino.is_file() and destino.stat().st_size > 100_000_000:
        return destino
    temporal = destino.with_suffix(".parcial")
    suma = _h.md5()
    with requests.get(MODELO_URL, stream=True, timeout=60) as r:
        r.raise_for_status()
        with temporal.open("wb") as archivo:
            for trozo in r.iter_content(1 << 20):
                archivo.write(trozo)
                suma.update(trozo)
    if suma.hexdigest() != MODELO_MD5:
        temporal.unlink(missing_ok=True)
        raise ErrorImagen("el modelo para recortar se descargó dañado; vuelve a intentar")
    temporal.replace(destino)
    return destino


def recortar(datos: bytes, carpeta_modelos: Path | None = None) -> bytes:
    """Quita el fondo y deja solo el objeto (PNG transparente)."""
    global _SESION
    import numpy as np
    from PIL import Image

    imagen = Image.open(io.BytesIO(datos)).convert("RGB")
    try:
        import onnxruntime as ort
    except ImportError:  # sin onnxruntime: se usa la imagen tal cual
        return _a_png(imagen)
    if _SESION is None:
        modelo = _modelo(carpeta_modelos or Path.home() / ".tirso" / "modelos")
        _SESION = ort.InferenceSession(str(modelo), providers=["CPUExecutionProvider"])
    entrada = np.asarray(imagen.resize((1024, 1024), Image.Resampling.LANCZOS), dtype=np.float32)
    entrada = entrada / max(float(entrada.max()), 1e-6) - 0.5
    entrada = entrada.transpose(2, 0, 1)[None]
    salida = _SESION.run(None, {_SESION.get_inputs()[0].name: entrada})[0][0, 0]
    salida = (salida - salida.min()) / max(float(salida.max() - salida.min()), 1e-6)
    mascara = Image.fromarray((salida * 255).astype("uint8"), "L").resize(imagen.size, Image.Resampling.LANCZOS)
    recorte = imagen.convert("RGBA")
    recorte.putalpha(mascara)
    caja = mascara.point(lambda v: 255 if v > 24 else 0).getbbox()
    if caja:
        recorte = recorte.crop(caja)
    return _a_png(_cuadrar(recorte))


def _cuadrar(imagen):
    from PIL import Image

    lado = int(max(imagen.size) * 1.08)
    lienzo = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
    lienzo.paste(imagen, ((lado - imagen.width) // 2, (lado - imagen.height) // 2), imagen if imagen.mode == "RGBA" else None)
    return lienzo


def _a_png(imagen) -> bytes:
    salida = io.BytesIO()
    imagen.save(salida, "PNG", optimize=True)
    return salida.getvalue()


def generar(prompt: str, destino: Path, cache: Path, ajustes: dict, semilla: int = 7,
            carpeta_modelos: Path | None = None, estilo: str = "3d") -> Path:
    """Crea (o toma de la caché) la ilustración recortada en destino (.png)."""
    proveedor = ajustes.get("proveedor_imagenes", "pollinations")
    completo = prompt.strip() + (ESTILO_2D if estilo == "2d" else ESTILO)
    huella = hashlib.sha1(f"{proveedor}|{completo}|{semilla}".encode()).hexdigest()[:16]
    cache.mkdir(parents=True, exist_ok=True)
    guardada = cache / f"{huella}.png"
    if not guardada.is_file():
        orden = [proveedor] + [p for p in PROVEEDORES if p != proveedor]
        errores = []
        for nombre in orden:
            if nombre == "cloudflare" and not ajustes.get("cloudflare_token"):
                continue
            try:
                crudo = (_cloudflare if nombre == "cloudflare" else _pollinations)(completo, ajustes, semilla)
                guardada.write_bytes(recortar(crudo, carpeta_modelos))
                break
            except (ErrorImagen, requests.RequestException) as exc:
                errores.append(f"{nombre}: {exc}")
        else:
            raise ErrorImagen("; ".join(errores) or "no hay proveedor de imágenes")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(guardada.read_bytes())
    return destino
