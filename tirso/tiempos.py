"""Cuánto tarda un video en esta PC: se mide cada video y se usa el promedio para estimar."""

from __future__ import annotations

import json
import os
import statistics
from datetime import datetime
from pathlib import Path


def archivo() -> Path:
    from tirso import perfiles

    return perfiles.CARPETA_ESTUDIO / "tiempos.json"


def leer() -> list[dict]:
    try:
        return json.loads(archivo().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []


def clase(perfil) -> str:
    return f"{perfil.motor}|{voz_de(perfil)}"


def voz_de(perfil) -> str:
    if perfil.modo_voz == "grabacion":
        return "grabacion"
    return getattr(perfil, "voz_proveedor", "edge") or "edge"


def registrar(perfil, segundos: float, duracion_video: float) -> None:
    datos = leer()[-79:]
    datos.append({"fecha": datetime.now().isoformat(timespec="seconds"), "clase": clase(perfil),
                  "segundos": round(segundos, 1), "duracion": round(max(1.0, duracion_video), 1)})
    archivo().parent.mkdir(parents=True, exist_ok=True)
    archivo().write_text(json.dumps(datos, ensure_ascii=False), encoding="utf-8")


def aproximado(perfil) -> float:
    """Estimación sin historial, según la PC y lo que hace el canal."""
    nucleos = max(1, (os.cpu_count() or 2) - 1)
    dur = perfil.duracion
    guion = 75 if perfil.viral else 20  # investigación, ganchos, crítica y verificación
    voz = {"edge": 10, "elevenlabs": 15, "grabacion": 8 + dur * 0.5}.get(voz_de(perfil), 10)
    dibujo_25d = dur * min(16.0, 26.0 / nucleos)  # escenas 2.5D (capas, luz, partículas)
    if perfil.motor == "masivo":
        director = 5 * 60  # Claude elige las escenas del catálogo (en cadena se hace mientras se dibuja el anterior)
        return director + voz + dibujo_25d + 30
    if perfil.motor == "claude":
        from tirso import claude as motor_claude

        try:
            con_director = motor_claude.ajustes()["director"]
        except Exception:
            con_director = True
        if con_director:  # investiga y escribe la producción, anima 30–40 planos y revisa 2 veces
            return 10 * 60 + voz + 20 * 60 + 12 * 60 + dibujo_25d + 30
        claude = 10 * 60  # Claude escribe las escenas y las revisa con fotogramas
        dibujo = dur * min(20.0, 24.0 / nucleos)
        return guion + voz + claude + 90 + dibujo + 20
    if perfil.motor == "estudio":
        imagenes = 8 * 20  # unas 8 ilustraciones con su recorte
        dibujo = dur * min(20.0, 24.0 / nucleos)
        return guion + voz + imagenes + dibujo + 20
    return guion + voz + 60 + dur * 2.5  # clips de stock + armado


def estimar(perfil) -> dict:
    propios = [d for d in leer() if d.get("clase") == clase(perfil)][-15:]
    if len(propios) >= 2:
        por_segundo = statistics.median(d["segundos"] / d["duracion"] for d in propios)
        return {"por_video": round(por_segundo * perfil.duracion), "fuente": "historial", "muestras": len(propios)}
    return {"por_video": round(aproximado(perfil)), "fuente": "aproximado", "muestras": len(propios)}


def texto(segundos: float, idioma: str = "es") -> str:
    minutos = segundos / 60
    if minutos < 1:
        return "menos de 1 min" if idioma == "es" else "under 1 min"
    if minutos < 90:
        return f"~{round(minutos)} min"
    return f"~{minutos / 60:.1f} h".replace(".", "," if idioma == "es" else ".")
