"""Rendimiento de tus videos publicados (vistas públicas de YouTube) para aprender qué funciona."""

from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path

from tirso.viral import fuentes


def archivo() -> Path:
    from tirso import perfiles

    return perfiles.CARPETA_IDEAS / "estadisticas.json"


def leer() -> dict:
    try:
        return json.loads(archivo().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def publicados(perfiles_lista) -> list[dict]:
    lista = []
    for perfil in perfiles_lista:
        if not perfil.carpeta_salida.is_dir():
            continue
        for carpeta in perfil.carpeta_salida.iterdir():
            info_archivo = carpeta / "info.json"
            if not info_archivo.is_file():
                continue
            try:
                info = json.loads(info_archivo.read_text(encoding="utf-8"))
            except ValueError:
                continue
            video_id = fuentes.id_de_youtube(info.get("link", ""))
            if video_id:
                lista.append({"id": video_id, "canal": perfil.id, "tema": info.get("tema", ""),
                              "titulo": info.get("titulo", ""), "carpeta": carpeta.name, "link": info["link"]})
    return lista


def actualizar(perfiles_lista, clave: str) -> dict:
    videos = publicados(perfiles_lista)
    datos = leer()
    if clave and videos:
        numeros = fuentes.youtube_estadisticas(clave, [v["id"] for v in videos])
        ahora = datetime.now().isoformat(timespec="seconds")
        for v in videos:
            if v["id"] in numeros:
                anterior = datos.get(v["id"], {})
                historia = (anterior.get("historia") or [])[-29:] + [{"fecha": ahora, **numeros[v["id"]]}]
                datos[v["id"]] = {**v, **numeros[v["id"]], "actualizado": ahora, "historia": historia}
        archivo().parent.mkdir(parents=True, exist_ok=True)
        archivo().write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf-8")
    return datos


def mejores(canal: str = "", cantidad: int = 10) -> list[dict]:
    lista = [v for v in leer().values() if not canal or v.get("canal") == canal]
    return sorted(lista, key=lambda v: v.get("vistas", 0), reverse=True)[:cantidad]
