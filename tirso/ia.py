"""Pequeñas tareas de IA que el panel ejecuta en un proceso aparte.

Se ejecutan como subproceso para leer siempre el config.toml recién guardado.
Imprimen una sola línea JSON en la salida estándar.

    python -m tirso.ia probar
    python -m tirso.ia temas --canal tirso --cantidad 10
"""

from __future__ import annotations

import argparse
import json
import re
import sys


def _salida(datos: dict) -> None:
    sys.stdout.write(json.dumps(datos, ensure_ascii=False) + "\n")


def probar() -> dict:
    from app.services import llm

    ok, error, segundos = llm.test_connection()
    return {"ok": bool(ok), "mensaje": error or "", "segundos": round(segundos, 1)}


def limpiar_temas(texto: str, existentes: list[str], cantidad: int) -> list[str]:
    from tirso.generar import es_parecido

    temas: list[str] = []
    for linea in texto.splitlines():
        linea = re.sub(r"^\s*(?:[-*•]|\d+[.)])\s*", "", linea).strip().strip('"').strip()
        if len(linea) < 8 or len(linea) > 120:
            continue
        if es_parecido(linea, existentes + temas):
            continue
        temas.append(linea)
        if len(temas) >= cantidad:
            break
    return temas


def sugerir_temas(canal: str, cantidad: int) -> dict:
    from app.services import llm
    from tirso.generar import leer_historial, leer_temas
    from tirso.perfiles import buscar_perfil

    perfil = buscar_perfil(canal)
    existentes = leer_temas(perfil) + leer_historial(perfil).get("temas_usados", [])
    ejemplos = "\n".join(f"- {t}" for t in existentes[-15:])
    prompt = (
        f"Eres guionista de videos cortos (YouTube Shorts) en idioma '{perfil.idioma}'.\n"
        f"Tema del canal: {perfil.nicho}.\n"
        f"Propón {cantidad + 5} temas NUEVOS, concretos y verificables, que generen curiosidad.\n"
        "No repitas ni parafrasees estos temas ya usados:\n"
        f"{ejemplos or '- (ninguno)'}\n\n"
        "Responde solo con la lista, un tema por línea, sin numeración ni comentarios."
    )
    respuesta = llm._generate_response(prompt)
    if not respuesta or respuesta.startswith("Error:"):
        return {"ok": False, "mensaje": respuesta or "respuesta vacía", "temas": []}
    return {"ok": True, "temas": limpiar_temas(respuesta, existentes, cantidad)}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("accion", choices=["probar", "temas"])
    parser.add_argument("--canal", default="")
    parser.add_argument("--cantidad", type=int, default=10)
    args = parser.parse_args(argv)
    try:
        if args.accion == "probar":
            _salida(probar())
        else:
            _salida(sugerir_temas(args.canal, max(1, min(args.cantidad, 30))))
    except Exception as exc:  # siempre responder JSON al panel
        _salida({"ok": False, "mensaje": str(exc), "temas": []})
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
