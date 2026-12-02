"""Publicación automática en YouTube, Instagram y Facebook.

- YouTube: API de YouTube (OAuth de una app «de escritorio» de Google Cloud). Se conecta una vez por canal.
- Instagram y Facebook: una app de Meta. El token de la Página de Facebook (conectada al Instagram
  profesional) publica Reels en Instagram y en la Página. También se acepta un token de «Instagram Login».
- Cada video listo se programa en un horario repartido dentro de la ventana del canal (por ejemplo,
  de 9:00 a 21:00). Una tarea de Windows corre `TirsoGeneraDinero.exe --publicar` cada 15 minutos y
  publica lo que ya toca. Opcionalmente, cada video espera tu aprobación en el panel.

Uso: python -m tirso.publicar            publica lo pendiente y corre el Programador
     python -m tirso.publicar --listar   muestra la cola
"""

from __future__ import annotations

import argparse
import json
import os
import time
import urllib.parse
from datetime import datetime, timedelta
from pathlib import Path

import requests

from tirso import perfiles

REDES = ("youtube", "instagram", "facebook")
VERSION_META = "v25.0"
GRAPH = f"https://graph.facebook.com/{VERSION_META}"
GRAPH_IG = f"https://graph.instagram.com/{VERSION_META}"
RUPLOAD = "https://rupload.facebook.com"
GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN = "https://oauth2.googleapis.com/token"
YT_API = "https://www.googleapis.com/youtube/v3"
YT_SUBIDA = "https://www.googleapis.com/upload/youtube/v3/videos"
ALCANCES_YT = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly"
PERMISOS_META = ("pages_show_list,pages_read_engagement,pages_manage_posts,publish_video,business_management,"
                 "instagram_basic,instagram_content_publish")
INTENTOS = 3
ESPERA_INSTAGRAM = 600  # segundos máximos esperando que Instagram procese el video

HTTP = requests.Session()  # se reemplaza en las pruebas


class ErrorPublicar(Exception):
    """Error con un mensaje claro para el usuario."""


# ---------------------------------------------------------------------------
# Ajustes del canal y cuentas guardadas
# ---------------------------------------------------------------------------

AJUSTES_CANAL = {"auto": False, "redes": ["youtube", "instagram"], "privacidad": "public", "aprobar": False,
                 "desde": "09:00", "hasta": "21:00"}


def ajustes_canal(perfil) -> dict:
    datos = dict(AJUSTES_CANAL)
    datos.update({k: v for k, v in (getattr(perfil, "publicar", None) or {}).items() if k in AJUSTES_CANAL})
    datos["redes"] = [r for r in datos.get("redes") or [] if r in REDES]
    if datos["privacidad"] not in ("public", "unlisted", "private"):
        datos["privacidad"] = "public"
    return datos


def carpeta_datos() -> Path:
    base = perfiles.CARPETA_DATOS if perfiles.CARPETA_DATOS else perfiles.RAIZ_PROYECTO / "datos_locales"
    return Path(base)


def archivo_cuentas(canal: str) -> Path:
    return carpeta_datos() / "cuentas" / f"{canal}.json"


def leer_cuentas(canal: str) -> dict:
    """{"youtube": [cuenta, …], "meta": [cuenta, …]}: un canal puede publicar en varias cuentas."""
    archivo = archivo_cuentas(canal)
    try:
        datos = json.loads(archivo.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        datos = {}
    for clave in ("youtube", "meta"):  # versión anterior: una sola cuenta por red
        valor = datos.get(clave)
        datos[clave] = [valor] if isinstance(valor, dict) and valor else [c for c in (valor or []) if isinstance(c, dict)]
    return datos


def id_cuenta(red: str, cuenta: dict) -> str:
    return str(cuenta.get("canal_id") if red == "youtube" else cuenta.get("page_id") if red == "facebook"
               else cuenta.get("ig_id") or "")


def _poner(lista: list[dict], nueva: dict, campo: str) -> list[dict]:
    """Agrega la cuenta o reemplaza la que tenga el mismo identificador."""
    return [c for c in lista if c.get(campo) != nueva.get(campo)] + [nueva]


def guardar_cuentas(canal: str, datos: dict) -> None:
    archivo = archivo_cuentas(canal)
    archivo.parent.mkdir(parents=True, exist_ok=True)
    temporal = archivo.with_suffix(".tmp")
    temporal.write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf-8")
    temporal.replace(archivo)


def configuracion() -> dict:
    from tirso.telegram import leer_config_tirso

    return leer_config_tirso()


def estado_cuentas(canal: str) -> dict:
    """Lo que el panel muestra (sin tokens): las cuentas conectadas de cada red."""
    c = leer_cuentas(canal)
    return {"youtube": [{"id": y["canal_id"], "nombre": y.get("canal_titulo", "")} for y in c["youtube"]
                        if y.get("refresh_token") and y.get("canal_id")],
            "instagram": [{"id": m["ig_id"], "nombre": m.get("ig_usuario", "")} for m in c["meta"] if m.get("ig_id")],
            "facebook": [{"id": m["page_id"], "nombre": m.get("page_nombre", "")} for m in c["meta"]
                         if m.get("tipo") == "facebook" and m.get("page_id")]}


def destinos(perfil) -> list[tuple[str, str, str]]:
    """(clave, red, nombre) de cada cuenta donde se publica: las redes marcadas × sus cuentas conectadas."""
    estado = estado_cuentas(perfil.id)
    salida = []
    for red in ajustes_canal(perfil)["redes"]:
        for cuenta in estado[red]:
            salida.append((f"{red}:{cuenta['id']}", red, cuenta["nombre"]))
    return salida


def todas_las_cuentas() -> list[tuple[str, str, str, str]]:
    """(clave, red, nombre, canal) de todas las cuentas conectadas en todos los canales, sin repetir."""
    salida, vistas = [], set()
    for perfil in perfiles.listar_perfiles(False):
        estado = estado_cuentas(perfil.id)
        for red in REDES:
            for cuenta in estado[red]:
                clave = f"{red}:{cuenta['id']}"
                if clave not in vistas:
                    vistas.add(clave)
                    salida.append((clave, red, cuenta["nombre"], perfil.id))
    return salida


def desconectar(canal: str, red: str, cuenta_id: str = "") -> None:
    cuentas = leer_cuentas(canal)
    if red == "youtube":
        cuentas["youtube"] = [c for c in cuentas["youtube"] if cuenta_id and c.get("canal_id") != cuenta_id]
    else:
        cuentas["meta"] = [c for c in cuentas["meta"] if cuenta_id and cuenta_id not in (c.get("ig_id"), c.get("page_id"))]
    guardar_cuentas(canal, cuentas)


def _json(respuesta: requests.Response, que: str) -> dict:
    try:
        datos = respuesta.json()
    except ValueError:
        datos = {}
    if respuesta.status_code >= 400 or (isinstance(datos, dict) and datos.get("error")):
        error = datos.get("error") if isinstance(datos, dict) else None
        if isinstance(error, dict):
            mensaje = error.get("error_user_msg") or error.get("message") or str(error)
        else:
            mensaje = str(datos.get("error_description") or error or respuesta.text[:300])
        raise ErrorPublicar(f"{que}: {mensaje}")
    return datos


# ---------------------------------------------------------------------------
# YouTube
# ---------------------------------------------------------------------------

def url_youtube(canal: str, redireccion: str) -> str:
    cfg = configuracion()
    cliente = cfg.get("youtube_cliente_id", "")
    if not cliente:
        raise ErrorPublicar("Falta el «ID de cliente» de Google en Ajustes → Publicación")
    return GOOGLE_AUTH + "?" + urllib.parse.urlencode({
        "client_id": cliente, "redirect_uri": redireccion, "response_type": "code", "scope": ALCANCES_YT,
        "access_type": "offline", "prompt": "consent select_account", "state": canal})


def conectar_youtube(canal: str, codigo: str, redireccion: str) -> dict:
    cfg = configuracion()
    datos = _json(HTTP.post(GOOGLE_TOKEN, data={
        "code": codigo, "client_id": cfg.get("youtube_cliente_id", ""),
        "client_secret": cfg.get("youtube_cliente_secreto", ""), "redirect_uri": redireccion,
        "grant_type": "authorization_code"}, timeout=30), "Google")
    if not datos.get("refresh_token"):
        raise ErrorPublicar("Google no entregó un permiso permanente; vuelve a conectar")
    cuenta = {"refresh_token": datos["refresh_token"], "access_token": datos.get("access_token", ""),
              "expira": time.time() + int(datos.get("expires_in", 3600)) - 60}
    info = _json(HTTP.get(f"{YT_API}/channels", params={"part": "snippet", "mine": "true"},
                          headers={"Authorization": f"Bearer {cuenta['access_token']}"}, timeout=30), "YouTube")
    elementos = info.get("items") or []
    if not elementos:
        raise ErrorPublicar("Esa cuenta de Google no tiene un canal de YouTube")
    cuenta.update({"canal_id": elementos[0]["id"], "canal_titulo": elementos[0]["snippet"]["title"]})
    cuentas = leer_cuentas(canal)
    cuentas["youtube"] = _poner(cuentas["youtube"], cuenta, "canal_id")
    guardar_cuentas(canal, cuentas)
    return cuenta


def token_youtube(canal: str, cuenta_id: str = "") -> str:
    cuentas = leer_cuentas(canal)
    lista = cuentas["youtube"]
    yt = next((c for c in lista if not cuenta_id or c.get("canal_id") == cuenta_id), None)
    if not yt or not yt.get("refresh_token"):
        raise ErrorPublicar("Esa cuenta de YouTube ya no está conectada en este canal")
    if yt.get("access_token") and yt.get("expira", 0) > time.time():
        return yt["access_token"]
    cfg = configuracion()
    datos = _json(HTTP.post(GOOGLE_TOKEN, data={
        "client_id": cfg.get("youtube_cliente_id", ""), "client_secret": cfg.get("youtube_cliente_secreto", ""),
        "refresh_token": yt["refresh_token"], "grant_type": "refresh_token"}, timeout=30),
        "Google (vuelve a conectar YouTube si el permiso venció)")
    yt.update({"access_token": datos["access_token"], "expira": time.time() + int(datos.get("expires_in", 3600)) - 60})
    cuentas["youtube"] = _poner(lista, yt, "canal_id")
    guardar_cuentas(canal, cuentas)
    return yt["access_token"]


def subir_youtube(perfil, carpeta: Path, textos: dict, cuenta_id: str = "") -> dict:
    token = token_youtube(perfil.id, cuenta_id)
    video = carpeta / "video.mp4"
    yt = textos["redes"]["youtube"]
    titulo = (textos["titulos"][0] if textos["titulos"] else carpeta.name)[:100]
    etiquetas = [h.lstrip("#") for h in yt["hashtags"].split() if h.lstrip("#").lower() != "shorts"][:15]
    cuerpo = {"snippet": {"title": titulo, "description": yt["completo"][:4900], "tags": etiquetas, "categoryId": "22",
                          "defaultLanguage": perfil.idioma, "defaultAudioLanguage": perfil.idioma},
              "status": {"privacyStatus": ajustes_canal(perfil)["privacidad"], "selfDeclaredMadeForKids": False,
                         "containsSyntheticMedia": True}}
    inicio = HTTP.post(YT_SUBIDA, params={"uploadType": "resumable", "part": "snippet,status"}, json=cuerpo,
                       headers={"Authorization": f"Bearer {token}", "X-Upload-Content-Type": "video/mp4",
                                "X-Upload-Content-Length": str(video.stat().st_size)}, timeout=60)
    _json(inicio, "YouTube")
    destino = inicio.headers.get("Location")
    if not destino:
        raise ErrorPublicar("YouTube no aceptó la subida")
    with video.open("rb") as f:
        datos = _json(HTTP.put(destino, data=f, headers={"Content-Type": "video/mp4"}, timeout=1800), "YouTube")
    return {"id": datos["id"], "link": f"https://youtube.com/shorts/{datos['id']}",
            "privacidad": (datos.get("status") or {}).get("privacyStatus", "")}


# ---------------------------------------------------------------------------
# Meta (Instagram y Facebook)
# ---------------------------------------------------------------------------

def paginas_meta(token_usuario: str) -> list[dict]:
    """Con un token de usuario de Facebook: lista las Páginas y su Instagram conectado."""
    cfg = configuracion()
    if cfg.get("meta_app_id") and cfg.get("meta_app_secreto"):
        try:  # token de 60 días → los tokens de Página que salen de él no vencen
            largo = _json(HTTP.get(f"{GRAPH}/oauth/access_token", params={
                "grant_type": "fb_exchange_token", "client_id": cfg["meta_app_id"],
                "client_secret": cfg["meta_app_secreto"], "fb_exchange_token": token_usuario}, timeout=30), "Meta")
            token_usuario = largo.get("access_token", token_usuario)
        except ErrorPublicar:
            pass
    datos = _json(HTTP.get(f"{GRAPH}/me/accounts", params={
        "fields": "id,name,access_token,instagram_business_account{id,username}", "limit": 100,
        "access_token": token_usuario}, timeout=30), "Facebook")
    paginas = []
    for p in datos.get("data") or []:
        ig = p.get("instagram_business_account") or {}
        paginas.append({"id": p["id"], "nombre": p.get("name", ""), "token": p.get("access_token", ""),
                        "ig_id": ig.get("id", ""), "ig_usuario": ig.get("username", "")})
    return paginas


def conectar_meta(canal: str, token: str, pagina: str = "") -> dict:
    """Guarda la cuenta de Meta del canal. Devuelve {"elegir": [...]} si hay varias Páginas."""
    token = token.strip()
    if token.startswith("IG"):  # token de «Instagram Login» (sin Página de Facebook)
        yo = _json(HTTP.get(f"{GRAPH_IG}/me", params={"fields": "user_id,username", "access_token": token},
                            timeout=30), "Instagram")
        meta = {"tipo": "instagram", "token": token, "ig_id": str(yo.get("user_id") or yo.get("id")),
                "ig_usuario": yo.get("username", ""), "renovado": time.time()}
    else:
        paginas = paginas_meta(token)
        if not paginas:
            raise ErrorPublicar("Ese token no tiene Páginas de Facebook. Revisa los permisos al generarlo")
        if pagina:
            paginas = [p for p in paginas if p["id"] == pagina]
        if len(paginas) > 1:
            return {"elegir": [{"id": p["id"], "nombre": p["nombre"], "ig_usuario": p["ig_usuario"]} for p in paginas],
                    "token": token}
        p = paginas[0]
        meta = {"tipo": "facebook", "token": p["token"], "page_id": p["id"], "page_nombre": p["nombre"],
                "ig_id": p["ig_id"], "ig_usuario": p["ig_usuario"]}
    cuentas = leer_cuentas(canal)
    campo = "page_id" if meta.get("page_id") else "ig_id"
    cuentas["meta"] = _poner(cuentas["meta"], meta, campo)
    guardar_cuentas(canal, cuentas)
    return {"ok": True, "ig_usuario": meta.get("ig_usuario", ""), "pagina": meta.get("page_nombre", "")}


def meta_de(canal: str, cuenta_id: str = "") -> dict:
    cuentas = leer_cuentas(canal)
    meta = next((m for m in cuentas["meta"] if not cuenta_id or cuenta_id in (m.get("ig_id"), m.get("page_id"))), None)
    if not meta or not meta.get("token"):
        raise ErrorPublicar("Esa cuenta de Instagram/Facebook ya no está conectada en este canal")
    if meta.get("tipo") == "instagram" and time.time() - meta.get("renovado", 0) > 20 * 86400:
        try:  # el token de Instagram dura 60 días; se renueva solo cada 20
            datos = _json(HTTP.get(f"{GRAPH_IG.rsplit('/', 1)[0]}/refresh_access_token", params={
                "grant_type": "ig_refresh_token", "access_token": meta["token"]}, timeout=30), "Instagram")
            meta.update({"token": datos.get("access_token", meta["token"]), "renovado": time.time()})
            cuentas["meta"] = _poner(cuentas["meta"], meta, "ig_id")
            guardar_cuentas(canal, cuentas)
        except ErrorPublicar:
            pass
    return meta


def _rupload(url: str, token: str, video: Path) -> None:
    with video.open("rb") as f:
        _json(HTTP.post(url, data=f, headers={"Authorization": f"OAuth {token}", "offset": "0",
                                              "file_size": str(video.stat().st_size)}, timeout=1800), "Subida a Meta")


def subir_instagram(perfil, carpeta: Path, textos: dict, cuenta_id: str = "") -> dict:
    meta = meta_de(perfil.id, cuenta_id)
    if not meta.get("ig_id"):
        raise ErrorPublicar("La Página de Facebook de este canal no tiene un Instagram profesional conectado")
    base = GRAPH_IG if meta["tipo"] == "instagram" else GRAPH
    token = meta["token"]
    contenedor = _json(HTTP.post(f"{base}/{meta['ig_id']}/media", data={
        "media_type": "REELS", "upload_type": "resumable", "caption": textos["redes"]["instagram"]["completo"][:2200],
        "share_to_feed": "true", "access_token": token}, timeout=60), "Instagram")
    _rupload(f"{RUPLOAD}/ig-api-upload/{VERSION_META}/{contenedor['id']}", token, carpeta / "video.mp4")
    limite = time.time() + ESPERA_INSTAGRAM
    while True:
        estado = _json(HTTP.get(f"{base}/{contenedor['id']}", params={"fields": "status_code,status",
                                                                       "access_token": token}, timeout=30), "Instagram")
        if estado.get("status_code") == "FINISHED":
            break
        if estado.get("status_code") in ("ERROR", "EXPIRED"):
            raise ErrorPublicar(f"Instagram no pudo procesar el video: {estado.get('status', '')}")
        if time.time() > limite:
            raise ErrorPublicar("Instagram tardó demasiado en procesar el video; se reintentará")
        time.sleep(10)
    publicado = _json(HTTP.post(f"{base}/{meta['ig_id']}/media_publish", data={
        "creation_id": contenedor["id"], "access_token": token}, timeout=60), "Instagram")
    link = ""
    try:
        link = _json(HTTP.get(f"{base}/{publicado['id']}", params={"fields": "permalink", "access_token": token},
                              timeout=30), "Instagram").get("permalink", "")
    except ErrorPublicar:
        pass
    return {"id": publicado["id"], "link": link or f"https://www.instagram.com/{meta.get('ig_usuario', '')}"}


def subir_facebook(perfil, carpeta: Path, textos: dict, cuenta_id: str = "") -> dict:
    meta = meta_de(perfil.id, cuenta_id)
    if meta.get("tipo") != "facebook" or not meta.get("page_id"):
        raise ErrorPublicar("Para Facebook, conecta el canal con un token de Página de Facebook")
    token, pagina = meta["token"], meta["page_id"]
    inicio = _json(HTTP.post(f"{GRAPH}/{pagina}/video_reels", data={"upload_phase": "start", "access_token": token},
                             timeout=60), "Facebook")
    video_id = inicio["video_id"]
    _rupload(inicio.get("upload_url") or f"{RUPLOAD}/video-upload/{VERSION_META}/{video_id}", token,
             carpeta / "video.mp4")
    fb = textos["redes"]["facebook"]
    _json(HTTP.post(f"{GRAPH}/{pagina}/video_reels", data={
        "upload_phase": "finish", "video_id": video_id, "video_state": "PUBLISHED", "description": fb["completo"][:5000],
        "title": (textos["titulos"][0] if textos["titulos"] else "")[:250], "access_token": token}, timeout=60),
        "Facebook")
    return {"id": video_id, "link": f"https://www.facebook.com/reel/{video_id}"}


SUBIR = {"youtube": subir_youtube, "instagram": subir_instagram, "facebook": subir_facebook}


# ---------------------------------------------------------------------------
# Cola: programar y publicar
# ---------------------------------------------------------------------------

def _hora(texto: str, dia: datetime) -> datetime:
    h, m = (texto or "09:00").split(":")[:2]
    return dia.replace(hour=int(h), minute=int(m), second=0, microsecond=0)


def _paquetes(perfil):
    from tirso import generar

    base = perfil.carpeta_salida
    if not base.is_dir():
        return
    for carpeta in sorted(base.iterdir()):
        if (carpeta / "info.json").is_file():
            try:
                yield carpeta, generar.leer_info(carpeta)
            except ValueError:
                continue


def siguiente_hora(perfil, ahora: datetime | None = None) -> datetime:
    """Reparte los videos del canal dentro de su ventana (desde–hasta), uno tras otro."""
    ahora = ahora or datetime.now()
    aj = ajustes_canal(perfil)
    desde, hasta = _hora(aj["desde"], ahora), _hora(aj["hasta"], ahora)
    if hasta <= desde:
        hasta = desde + timedelta(hours=12)
    intervalo = max(timedelta(minutes=20), (hasta - desde) / max(1, perfil.videos_por_dia))
    ultima = None
    for _, info in _paquetes(perfil):
        pub = info.get("publicacion") or {}
        if pub.get("hora") and any((r.get("estado") in ("programado", "error")) for r in (pub.get("redes") or {}).values()):
            hora = datetime.fromisoformat(pub["hora"])
            ultima = hora if ultima is None or hora > ultima else ultima
    candidato = max(ahora + timedelta(minutes=5), (ultima + intervalo) if ultima else ahora + timedelta(minutes=5))
    dia_desde, dia_hasta = _hora(aj["desde"], candidato), _hora(aj["hasta"], candidato)
    if dia_hasta <= dia_desde:
        dia_hasta = dia_desde + timedelta(hours=12)
    if candidato < dia_desde:
        candidato = dia_desde
    elif candidato >= dia_hasta:
        candidato = dia_desde + timedelta(days=1)
    return candidato.replace(second=0, microsecond=0)


def programar(perfil, carpeta: Path, ahora: datetime | None = None, inmediato: bool = False,
              aprobado: bool | None = None, lista: list[tuple] | None = None) -> dict:
    """Pone el video en la cola de publicación del canal (según sus ajustes).

    `lista`: cuentas elegidas por el Programador, como (clave, red, nombre, canal_dueño); pueden ser
    cuentas conectadas en otros canales del programa.
    """
    from tirso import generar

    aj = ajustes_canal(perfil)
    info = generar.leer_info(carpeta)
    anterior = (info.get("publicacion") or {}).get("redes") or {}
    hora = (ahora or datetime.now()) if inmediato else siguiente_hora(perfil, ahora)
    redes = {clave: d for clave, d in anterior.items() if d.get("estado") == "publicado"}
    elegidas = lista if lista is not None else [(c, r, n, perfil.id) for c, r, n in destinos(perfil)]
    for clave, red, nombre, canal in elegidas:
        datos = {"estado": "programado", "red": red, "nombre": nombre}
        if canal and canal != perfil.id:
            datos["canal"] = canal
        redes.setdefault(clave, datos)
    info["publicacion"] = {
        "hora": hora.isoformat(timespec="minutes"),
        "aprobado": (not aj["aprobar"]) if aprobado is None else aprobado,
        "redes": redes,
    }
    generar.guardar_info(carpeta, info)
    return info["publicacion"]


def quitar_de_cola(carpeta: Path) -> None:
    from tirso import generar

    info = generar.leer_info(carpeta)
    pub = info.get("publicacion") or {}
    pub["redes"] = {r: d for r, d in (pub.get("redes") or {}).items() if d.get("estado") == "publicado"}
    info["publicacion"] = pub
    generar.guardar_info(carpeta, info)


def _con_cuentas_de(perfil, canal: str | None):
    """El mismo canal, pero leyendo las cuentas guardadas en `canal` (cuentas de otro canal del programa)."""
    if not canal or canal == perfil.id:
        return perfil
    import copy

    otro = copy.copy(perfil)
    otro.id = canal
    return otro


def publicar_paquete(perfil, carpeta: Path, avisar=print) -> dict:
    """Publica el video en cada red pendiente. Devuelve el estado por red."""
    from tirso import generar

    info = generar.leer_info(carpeta)
    pub = info.get("publicacion") or {}
    textos = generar.textos_por_red(carpeta, perfil.hashtags_fijos)
    for clave, estado in (pub.get("redes") or {}).items():
        if estado.get("estado") == "publicado" or estado.get("intentos", 0) >= INTENTOS:
            continue
        red, _, cuenta_id = clave.partition(":")
        red = estado.get("red") or red
        try:
            avisar(f"  → {perfil.nombre}: subiendo «{info.get('tema', carpeta.name)}» a {red} {estado.get('nombre', '')}")
            resultado = SUBIR[red](_con_cuentas_de(perfil, estado.get("canal")), carpeta, textos, cuenta_id)
            estado.update({"estado": "publicado", "link": resultado.get("link", ""), "id": resultado.get("id", ""),
                           "fecha": datetime.now().isoformat(timespec="minutes"), "mensaje": ""})
            if resultado.get("privacidad") == "private" and ajustes_canal(perfil)["privacidad"] == "public":
                estado["mensaje"] = ("YouTube lo dejó privado: tu proyecto de Google aún no está verificado. "
                                     "Cámbialo a público desde YouTube Studio.")
            avisar(f"    ✓ {red}: {estado['link']}")
        except Exception as exc:  # noqa: BLE001 — cada cuenta se reintenta por separado
            estado.update({"estado": "error", "mensaje": str(exc)[:300], "intentos": estado.get("intentos", 0) + 1})
            avisar(f"    ⚠ {red}: {str(exc)[:200]}")
        info = generar.leer_info(carpeta)  # releer por si el panel cambió algo
        info.setdefault("publicacion", pub)["redes"][clave] = estado
        generar.guardar_info(carpeta, info)
    info = generar.leer_info(carpeta)
    redes = (info.get("publicacion") or {}).get("redes") or {}
    if redes and all(d.get("estado") == "publicado" for d in redes.values()):
        info["estado"] = generar.ESTADO_PUBLICADO
        info["publicado"] = datetime.now().isoformat(timespec="seconds")
        info["link"] = next((d.get("link", "") for k, d in redes.items() if k.startswith("youtube")),
                            next(iter(redes.values())).get("link", ""))
        generar.guardar_info(carpeta, info)
        try:
            generar.registrar(perfil, info.get("tema", ""), carpeta, generar.ESTADO_PUBLICADO)
        except Exception:
            pass
    return redes


def pendientes(ahora: datetime | None = None) -> list[tuple]:
    ahora = ahora or datetime.now()
    salida = []
    for perfil in perfiles.listar_perfiles(False):
        for carpeta, info in _paquetes(perfil):
            pub = info.get("publicacion") or {}
            if not pub.get("redes") or not pub.get("aprobado") or info.get("estado") == "publicado":
                continue
            if datetime.fromisoformat(pub.get("hora", ahora.isoformat())) > ahora:
                continue
            if any(d.get("estado") != "publicado" and d.get("intentos", 0) < INTENTOS for d in pub["redes"].values()):
                salida.append((perfil, carpeta, info))
    return salida


def _candado() -> Path:
    return carpeta_datos() / "publicar.lock"


def ejecutar(ahora: datetime | None = None, avisar=print) -> int:
    """Publica todo lo que ya toca. Devuelve cuántos videos se procesaron."""
    candado = _candado()
    candado.parent.mkdir(parents=True, exist_ok=True)
    if candado.exists() and time.time() - candado.stat().st_mtime < 3600:
        avisar("Ya hay una publicación en curso.")
        return 0
    candado.write_text(str(os.getpid()), encoding="utf-8")
    try:
        lista = pendientes(ahora)
        resumen = []
        for perfil, carpeta, info in lista:
            redes = publicar_paquete(perfil, carpeta, avisar)
            linea = "\n".join(f"{d.get('red') or r.partition(':')[0]} {d.get('nombre', '')}: "
                               f"{'✅ ' + d.get('link', '') if d.get('estado') == 'publicado' else '⚠️ ' + d.get('mensaje', '')[:80]}"
                               for r, d in redes.items())
            resumen.append(f"{perfil.nombre} — {info.get('titulo') or info.get('tema', '')}\n{linea}")
        if resumen:
            try:
                from tirso.telegram import Telegram

                bot = Telegram.desde_config()
                if bot:
                    bot.texto("📤 Publicado:\n\n" + "\n\n".join(resumen))
            except Exception:
                pass
        return len(lista)
    finally:
        candado.unlink(missing_ok=True)


def hay_auto() -> bool:
    """¿Hace falta la tarea de Windows? (algún canal publica solo o el Programador está encendido)."""
    try:
        from tirso import programador

        if programador.leer_config().get("activo"):
            return True
    except Exception:
        pass
    return any(ajustes_canal(p)["auto"] for p in perfiles.listar_perfiles(False))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Publica los videos programados.")
    parser.add_argument("--listar", action="store_true")
    args = parser.parse_args(argv)
    if args.listar:
        for perfil, carpeta, info in pendientes(datetime.now() + timedelta(days=30)):
            print(perfil.nombre, info["publicacion"]["hora"], carpeta.name)
        return 0
    # La tarea de Windows (exe --publicar) llega aquí: publica lo que toca y corre el Programador.
    from tirso import programador

    print(f"{datetime.now():%Y-%m-%d %H:%M} — programador: {programador.ciclo()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
