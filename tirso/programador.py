"""Programador: genera y sube videos solo, varias veces al día.

Dos formas de horario:
- «horas»: tandas a horas fijas (por ejemplo 09:00 · 2 videos, 13:00 · 1 video…).
- «cada»: una tanda cada N horas (por ejemplo cada 5 horas, que es cuando se renueva el límite de
  Claude Pro). Las horas siguen una cuenta continua, así que no se corren de un día a otro.

Cada tanda genera sus videos y los sube a las cuentas elegidas (o a todas las conectadas en el programa).
Una tarea de Windows corre `TirsoGeneraDinero.exe --publicar` cada 15 minutos: primero publica lo que
ya toca y luego, si toca una tanda, la lanza en otro proceso (así publicar no espera a que termine).

Si la tanda falla porque se acabó el límite de Claude, se reintenta cada 30 minutos mientras
la tanda siga vigente (hasta que empiece la siguiente).

Uso: python -m tirso.programador --ciclo         lo que hace la tarea de Windows
     python -m tirso.programador --tanda ID      corre esa tanda (la lanza el ciclo)
     python -m tirso.programador --ahora         corre ya una tanda de prueba
     python -m tirso.programador --listar        muestra las próximas tandas
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path

from tirso import perfiles

ANCLA = datetime(2026, 1, 1)  # para «cada N horas»: la cuenta sigue igual todos los días
REINTENTO_LIMITE = timedelta(minutes=30)
VIGENCIA_MAXIMA = timedelta(hours=6)
MAX_TANDAS = 24
MAX_VIDEOS_TANDA = 10
LIMITES_DIA = {"youtube": 100, "instagram": 50, "facebook": 30}

CONFIG_INICIAL = {
    "activo": False,
    "modo": "cada",            # "horas" | "cada"
    "tandas": [{"id": "t1", "hora": "09:00", "canal": "", "cantidad": 1},
               {"id": "t2", "hora": "14:00", "canal": "", "cantidad": 1},
               {"id": "t3", "hora": "19:00", "canal": "", "cantidad": 1}],
    "cada_horas": 5,
    "cada_inicio": "08:00",
    "cada_canal": "",         # "" = turnar entre los canales activos
    "cada_cantidad": 1,
    "dias": [0, 1, 2, 3, 4, 5, 6],  # 0 = lunes
    "todas_las_cuentas": True,
    "cuentas": [],            # claves "red:id" cuando no son todas
    "subir": "al_terminar",   # "al_terminar" | "repartir" (en el horario de publicación del canal)
    "aprobar": False,
}


def carpeta_datos() -> Path:
    base = perfiles.CARPETA_DATOS if perfiles.CARPETA_DATOS else perfiles.RAIZ_PROYECTO / "datos_locales"
    return Path(base)


def archivo_config() -> Path:
    return carpeta_datos() / "programador.json"


def archivo_estado() -> Path:
    return carpeta_datos() / "programador_estado.json"


def _leer(archivo: Path) -> dict:
    try:
        datos = json.loads(archivo.read_text(encoding="utf-8"))
        return datos if isinstance(datos, dict) else {}
    except (OSError, ValueError):
        return {}


def _escribir(archivo: Path, datos: dict) -> None:
    archivo.parent.mkdir(parents=True, exist_ok=True)
    temporal = archivo.with_suffix(".tmp")
    temporal.write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf-8")
    temporal.replace(archivo)


def _hora_valida(texto) -> bool:
    try:
        h, m = str(texto).split(":")
        return 0 <= int(h) < 24 and 0 <= int(m) < 60 and len(str(texto)) == 5
    except ValueError:
        return False


def normalizar(datos: dict) -> dict:
    config = json.loads(json.dumps(CONFIG_INICIAL))
    config.update({k: v for k, v in (datos or {}).items() if k in CONFIG_INICIAL})
    config["activo"] = bool(config["activo"])
    config["modo"] = config["modo"] if config["modo"] in ("horas", "cada") else "cada"
    tandas, vistos = [], set()
    for i, t in enumerate(config.get("tandas") or []):
        if not isinstance(t, dict) or not _hora_valida(t.get("hora")):
            continue
        ident = str(t.get("id") or f"t{i + 1}")[:20]
        while ident in vistos:
            ident += "x"
        vistos.add(ident)
        tandas.append({"id": ident, "hora": t["hora"], "canal": str(t.get("canal") or ""),
                       "cantidad": max(1, min(MAX_VIDEOS_TANDA, int(t.get("cantidad") or 1)))})
    config["tandas"] = sorted(tandas, key=lambda t: t["hora"])[:MAX_TANDAS]
    config["cada_horas"] = max(1, min(24, int(config.get("cada_horas") or 5)))
    if not _hora_valida(config.get("cada_inicio")):
        config["cada_inicio"] = "08:00"
    config["cada_canal"] = str(config.get("cada_canal") or "")
    config["cada_cantidad"] = max(1, min(MAX_VIDEOS_TANDA, int(config.get("cada_cantidad") or 1)))
    config["dias"] = sorted({int(d) for d in config.get("dias") or [] if str(d).isdigit() and 0 <= int(d) <= 6})
    config["todas_las_cuentas"] = bool(config["todas_las_cuentas"])
    config["cuentas"] = [str(c) for c in config.get("cuentas") or [] if ":" in str(c)]
    config["subir"] = config["subir"] if config["subir"] in ("al_terminar", "repartir") else "al_terminar"
    config["aprobar"] = bool(config["aprobar"])
    return config


def leer_config() -> dict:
    return normalizar(_leer(archivo_config()))


def guardar_config(datos: dict) -> dict:
    config = normalizar(datos)
    _escribir(archivo_config(), config)
    return config


def leer_estado() -> dict:
    estado = _leer(archivo_estado())
    estado.setdefault("tandas", {})
    estado.setdefault("turno", 0)
    return estado


def guardar_estado(estado: dict) -> None:
    # Se guardan solo las últimas 60 tandas.
    claves = sorted(estado.get("tandas", {}))[-60:]
    estado["tandas"] = {k: estado["tandas"][k] for k in claves}
    _escribir(archivo_estado(), estado)


# ---------------------------------------------------------------------------
# Horario
# ---------------------------------------------------------------------------

def _a_las(dia: datetime, hora: str) -> datetime:
    h, m = hora.split(":")
    return dia.replace(hour=int(h), minute=int(m), second=0, microsecond=0)


def tandas_entre(config: dict, desde: datetime, hasta: datetime) -> list[dict]:
    """Las tandas que empiezan en [desde, hasta), en orden: {id, cuando, canal, cantidad}."""
    salida = []
    if config["modo"] == "cada":
        paso = timedelta(hours=config["cada_horas"])
        inicio = _a_las(ANCLA, config["cada_inicio"])
        k = max(0, int((desde - inicio) / paso))
        cuando = inicio + k * paso
        while cuando < hasta:
            if cuando >= desde and cuando.weekday() in config["dias"]:
                salida.append({"id": "cada", "cuando": cuando, "canal": config["cada_canal"],
                               "cantidad": config["cada_cantidad"]})
            cuando += paso
        return salida
    dia = desde.replace(hour=0, minute=0, second=0, microsecond=0)
    while dia < hasta:
        if dia.weekday() in config["dias"]:
            for t in config["tandas"]:
                cuando = _a_las(dia, t["hora"])
                if desde <= cuando < hasta:
                    salida.append({"id": t["id"], "cuando": cuando, "canal": t["canal"], "cantidad": t["cantidad"]})
        dia += timedelta(days=1)
    return sorted(salida, key=lambda x: x["cuando"])


def clave_tanda(tanda: dict) -> str:
    return tanda["cuando"].strftime("%Y-%m-%d %H:%M")


def proximas(config: dict | None = None, ahora: datetime | None = None, cuantas: int = 6) -> list[dict]:
    config = config or leer_config()
    ahora = ahora or datetime.now()
    if not config["dias"] or (config["modo"] == "horas" and not config["tandas"]):
        return []
    return tandas_entre(config, ahora, ahora + timedelta(days=8))[:cuantas]


def vigencia(config: dict, tanda: dict) -> datetime:
    """Hasta cuándo se puede correr (o reintentar) una tanda: hasta que empiece la siguiente."""
    siguiente = tandas_entre(config, tanda["cuando"] + timedelta(minutes=1),
                             tanda["cuando"] + VIGENCIA_MAXIMA)
    return siguiente[0]["cuando"] if siguiente else tanda["cuando"] + VIGENCIA_MAXIMA


def toca(config: dict | None = None, estado: dict | None = None, ahora: datetime | None = None) -> dict | None:
    """La tanda que hay que correr ahora (o None)."""
    config = config or leer_config()
    estado = estado or leer_estado()
    ahora = ahora or datetime.now()
    if not config["activo"]:
        return None
    candidatas = tandas_entre(config, ahora - VIGENCIA_MAXIMA, ahora + timedelta(seconds=1))
    for tanda in reversed(candidatas):  # la más reciente primero; las viejas que no se hicieron se saltan
        if ahora >= vigencia(config, tanda):
            continue
        hecho = estado["tandas"].get(clave_tanda(tanda))
        if not hecho:
            return tanda
        if hecho.get("estado") == "limite":
            ultimo = datetime.fromisoformat(hecho.get("intento") or hecho.get("inicio"))
            if ahora - ultimo >= REINTENTO_LIMITE:
                return tanda
        return None
    return None


# ---------------------------------------------------------------------------
# Cuentas y canales
# ---------------------------------------------------------------------------

def cuentas_elegidas(config: dict | None = None) -> list[tuple[str, str, str, str]]:
    from tirso import publicar

    config = config or leer_config()
    todas = publicar.todas_las_cuentas()
    if config["todas_las_cuentas"]:
        return todas
    elegidas = set(config["cuentas"])
    return [c for c in todas if c[0] in elegidas]


def elegir_canal(config: dict, canal: str, estado: dict) -> perfiles.Perfil | None:
    """El canal de la tanda; con canal vacío se turnan los canales activos."""
    activos = perfiles.listar_perfiles(True)
    if canal:
        for perfil in perfiles.listar_perfiles(False):
            if perfil.id == canal:
                return perfil
    if not activos:
        return None
    turno = int(estado.get("turno", 0))
    estado["turno"] = turno + 1
    return activos[turno % len(activos)]


def resumen(config: dict | None = None) -> dict:
    """Cuántos videos por día salen y cuántas subidas por red, con avisos de límites."""
    config = config or leer_config()
    if config["modo"] == "cada":
        por_dia = 24 / config["cada_horas"] * config["cada_cantidad"]
    else:
        por_dia = sum(t["cantidad"] for t in config["tandas"])
    por_dia *= len(config["dias"]) / 7 if config["dias"] else 0
    cuentas = cuentas_elegidas(config)
    por_red: dict[str, int] = {}
    for _, red, _, _ in cuentas:
        por_red[red] = por_red.get(red, 0) + 1
    avisos = []
    maximo = 24 / config["cada_horas"] * config["cada_cantidad"] if config["modo"] == "cada" else \
        sum(t["cantidad"] for t in config["tandas"])
    for red, limite in LIMITES_DIA.items():
        if red in por_red and maximo > limite:
            avisos.append({"red": red, "limite": limite})
    return {"videos_dia": round(por_dia, 1), "cuentas": len(cuentas), "por_red": por_red,
            "subidas_dia": round(por_dia * len(cuentas), 1), "avisos": avisos}


# ---------------------------------------------------------------------------
# Correr
# ---------------------------------------------------------------------------

def _candado() -> Path:
    return carpeta_datos() / "programador.lock"


def generando() -> bool:
    from tirso.aplicar_actualizacion import proceso_vivo

    try:
        pid = int(_candado().read_text(encoding="utf-8").strip() or 0)
    except (OSError, ValueError):
        return False
    return proceso_vivo(pid)


def correr_tanda(tanda: dict, config: dict | None = None, avisar=print) -> dict:
    """Genera los videos de la tanda (en este proceso) y deja su publicación programada."""
    from tirso import generar

    config = config or leer_config()
    estado = leer_estado()
    clave = clave_tanda(tanda)
    previo = estado["tandas"].get(clave) or {}
    registro = {"estado": "corriendo", "inicio": previo.get("inicio") or datetime.now().isoformat(timespec="minutes"),
                "intento": datetime.now().isoformat(timespec="minutes"), "intentos": previo.get("intentos", 0) + 1,
                "cantidad": tanda["cantidad"]}
    perfil = elegir_canal(config, tanda.get("canal", ""), estado)
    if perfil is None:
        registro.update({"estado": "error", "mensaje": "No hay canales activos."})
        estado["tandas"][clave] = registro
        guardar_estado(estado)
        return registro
    registro["canal"] = perfil.id
    registro["canal_nombre"] = perfil.nombre
    estado["tandas"][clave] = registro
    guardar_estado(estado)

    _candado().parent.mkdir(parents=True, exist_ok=True)
    _candado().write_text(str(os.getpid()), encoding="utf-8")
    cuentas = cuentas_elegidas(config)
    generar.PUBLICAR_AL_TERMINAR = True
    generar.PUBLICACION_PROGRAMADOR = {"lista": cuentas, "inmediato": config["subir"] == "al_terminar",
                                       "aprobado": not config["aprobar"]}
    generar.ERRORES.clear()
    hechos: list = []
    try:
        aviso_tg = None
        try:
            from tirso.telegram import Telegram

            aviso_tg = Telegram.desde_config()
        except Exception:
            pass
        avisar(f"{datetime.now():%Y-%m-%d %H:%M} — tanda {clave}: {tanda['cantidad']} video(s) de {perfil.nombre}, "
               f"se suben a {len(cuentas)} cuenta(s)")
        hechos = generar.generar_para_canal(perfil, tanda["cantidad"], avisar=aviso_tg)
    except Exception as exc:  # noqa: BLE001
        generar.ERRORES.append(str(exc))
    finally:
        generar.PUBLICACION_PROGRAMADOR = None
        _candado().unlink(missing_ok=True)

    errores = " | ".join(generar.ERRORES)[-400:]
    estado = leer_estado()
    registro = estado["tandas"].get(clave, registro)
    registro["fin"] = datetime.now().isoformat(timespec="minutes")
    registro["videos"] = len(hechos)
    if hechos:
        registro["estado"] = "ok"
        registro["mensaje"] = errores
    elif "límite de uso" in errores.lower() or "limit" in errores.lower():
        registro["estado"] = "limite"
        registro["mensaje"] = "Se acabó el límite de Claude por ahora: se reintenta en 30 minutos."
    else:
        registro["estado"] = "error"
        registro["mensaje"] = errores or "No se hizo ningún video (¿quedan temas en el canal?)."
    estado["tandas"][clave] = registro
    guardar_estado(estado)
    avisar(f"  → {registro['estado']}: {registro.get('videos', 0)} video(s). {registro.get('mensaje', '')}")
    return registro


def lanzar_tanda(tanda: dict) -> None:
    """Corre la tanda en otro proceso (sin ventana) para que la tarea de 15 minutos termine rápido."""
    estado = leer_estado()
    clave = clave_tanda(tanda)
    previo = estado["tandas"].get(clave) or {}
    estado["tandas"][clave] = {**previo, "estado": "corriendo", "inicio": previo.get("inicio") or
                               datetime.now().isoformat(timespec="minutes"),
                               "intento": datetime.now().isoformat(timespec="minutes")}
    guardar_estado(estado)
    registros = carpeta_datos() / "logs"
    registros.mkdir(parents=True, exist_ok=True)
    banderas = 0
    if os.name == "nt":
        banderas = 0x08000000 | 0x00000008 | 0x00000200  # sin ventana, separado, grupo nuevo
    log = (registros / "programador.log").open("a", encoding="utf-8")
    subprocess.Popen([sys.executable, "-m", "tirso.programador", "--tanda", tanda["cuando"].isoformat(timespec="minutes"),
                      "--id", tanda["id"]], stdout=log, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL,
                     creationflags=banderas, close_fds=True, cwd=str(perfiles.RAIZ_PROYECTO))


def ciclo(ahora: datetime | None = None, avisar=print, lanzar=lanzar_tanda) -> str:
    """Lo que hace la tarea de Windows cada 15 minutos."""
    from tirso import publicar

    try:
        publicar.ejecutar(ahora, avisar)
    except Exception as exc:  # noqa: BLE001
        avisar(f"⚠ publicar: {exc}")
    config = leer_config()
    if not config["activo"]:
        return "apagado"
    if generando():
        return "generando"
    estado = leer_estado()
    # Una tanda marcada «corriendo» cuyo proceso ya no existe (se apagó la PC): se puede volver a correr.
    for clave, hecho in estado["tandas"].items():
        if hecho.get("estado") == "corriendo":
            hecho["estado"] = "limite"  # reintentar pronto, como si fuera el límite
            hecho["mensaje"] = "Se interrumpió (¿se apagó la PC?): se reintenta."
            hecho["intento"] = "2000-01-01T00:00"
    guardar_estado(estado)
    tanda = toca(config, estado, ahora)
    if not tanda:
        return "nada"
    lanzar(tanda)
    return "lanzada"


def tanda_por_cuando(config: dict, cuando: str, ident: str) -> dict:
    momento = datetime.fromisoformat(cuando)
    for tanda in tandas_entre(config, momento, momento + timedelta(minutes=1)):
        if tanda["id"] == ident:
            return tanda
    canal = config["cada_canal"] if ident in ("cada", "ahora") else ""
    cantidad = config["cada_cantidad"] if ident in ("cada", "ahora") else 1
    for t in config["tandas"]:
        if t["id"] == ident:
            canal, cantidad = t["canal"], t["cantidad"]
    return {"id": ident, "cuando": momento, "canal": canal, "cantidad": cantidad}


def historial(cuantas: int = 8) -> list[dict]:
    estado = leer_estado()
    return [{"cuando": k, **v} for k, v in sorted(estado["tandas"].items(), reverse=True)[:cuantas]]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Programador de videos.")
    parser.add_argument("--ciclo", action="store_true")
    parser.add_argument("--tanda", default="")
    parser.add_argument("--id", default="")
    parser.add_argument("--ahora", action="store_true")
    parser.add_argument("--listar", action="store_true")
    args = parser.parse_args(argv)
    from tirso.generar import preparar_datos

    preparar_datos()
    config = leer_config()
    if args.listar:
        for t in proximas(config, cuantas=12):
            print(t["cuando"].strftime("%a %d %H:%M"), t["cantidad"], t["canal"] or "(turnar)")
        return 0
    if args.tanda:
        registro = correr_tanda(tanda_por_cuando(config, args.tanda, args.id or "cada"), config)
        return 0 if registro["estado"] == "ok" else 1
    if args.ahora:
        tanda = {"id": "ahora", "cuando": datetime.now().replace(second=0, microsecond=0),
                 "canal": config["cada_canal"] if config["modo"] == "cada" else
                 (config["tandas"][0]["canal"] if config["tandas"] else ""),
                 "cantidad": 1}
        return 0 if correr_tanda(tanda, config)["estado"] == "ok" else 1
    print(f"{datetime.now():%Y-%m-%d %H:%M} — programador: {ciclo()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
