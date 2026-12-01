"""Fuentes gratuitas de ideas e información. Cada función devuelve [] si la fuente no responde."""

from __future__ import annotations

import datetime as _dt
import re
import time
import xml.etree.ElementTree as ET

import requests

AGENTE = "TirsoGeneraDinero/1.5 (https://github.com/dioniciogarcia/TirsoGeneraDinero)"
CABECERAS = {"User-Agent": AGENTE}
PAISES = {"es": "MX", "en": "US"}


def _get(url: str, **kwargs):
    kwargs.setdefault("timeout", 20)
    kwargs.setdefault("headers", CABECERAS)
    for intento in range(3):
        try:
            r = requests.get(url, **kwargs)
        except requests.RequestException:
            time.sleep(1 + intento)
            continue
        if r.status_code == 429:
            time.sleep(2 + 2 * intento)
            continue
        return r if r.status_code == 200 else None
    return None


# ---------------------------------------------------------------------------
# Tendencias y curiosidades del día
# ---------------------------------------------------------------------------

def tendencias_google(idioma: str = "es", pais: str = "") -> list[dict]:
    """Búsquedas en tendencia (Google Trends, RSS público)."""
    r = _get("https://trends.google.com/trending/rss", params={"geo": pais or PAISES.get(idioma[:2], "US")})
    if not r:
        return []
    try:
        raiz = ET.fromstring(r.content)
    except ET.ParseError:
        return []
    ns = {"ht": "https://trends.google.com/trending/rss"}
    salida = []
    for item in raiz.iter("item"):
        titulo = (item.findtext("title") or "").strip()
        trafico = (item.findtext("ht:approx_traffic", namespaces=ns) or "").strip()
        noticias = [n.findtext("ht:news_item_title", namespaces=ns) or "" for n in item.findall("ht:news_item", ns)]
        if titulo:
            salida.append({"fuente": "Google Trends", "titulo": titulo, "detalle": "; ".join(x for x in noticias[:2] if x),
                           "peso": trafico})
    return salida[:25]


def wikipedia_mas_leidos(idioma: str = "es", dias_atras: int = 1) -> list[dict]:
    """Artículos más leídos de Wikipedia ayer (lo que la gente está buscando)."""
    fecha = _dt.date.today() - _dt.timedelta(days=dias_atras)
    r = _get(f"https://api.wikimedia.org/feed/v1/wikipedia/{idioma[:2]}/featured/{fecha:%Y/%m/%d}")
    if not r:
        return []
    datos = r.json()
    salida = []
    for art in (datos.get("mostread") or {}).get("articles", [])[:30]:
        titulo = art.get("normalizedtitle") or art.get("title", "")
        if titulo.startswith(("Especial:", "Special:", "Wikipedia:")) or titulo in ("Main Page", "Wikipedia, la enciclopedia libre"):
            continue
        salida.append({"fuente": "Wikipedia (más leídos)", "titulo": titulo, "detalle": art.get("extract", "")[:300],
                       "peso": art.get("views", 0)})
    for hecho in (datos.get("onthisday") or [])[:5]:
        salida.append({"fuente": "Wikipedia (un día como hoy)", "titulo": hecho.get("text", "")[:160],
                       "detalle": str(hecho.get("year", "")), "peso": 0})
    return salida


def reddit(subreddits: tuple[str, ...] = ("todayilearned", "interestingasfuck", "science")) -> list[dict]:
    """Datos curiosos más votados de la semana (si Reddit responde sin cuenta)."""
    salida = []
    for sub in subreddits:
        r = _get(f"https://www.reddit.com/r/{sub}/top.json", params={"t": "week", "limit": 15})
        if not r:
            continue
        try:
            hijos = r.json()["data"]["children"]
        except (ValueError, KeyError):
            continue
        for h in hijos:
            d = h.get("data", {})
            titulo = re.sub(r"^TIL\s*(that|of|about)?\s*", "", d.get("title", ""), flags=re.I).strip()
            if titulo and not d.get("over_18"):
                salida.append({"fuente": f"Reddit r/{sub}", "titulo": titulo[:220], "detalle": d.get("url", ""),
                               "peso": d.get("ups", 0)})
    return salida


# ---------------------------------------------------------------------------
# YouTube: videos "fuera de serie" (muchas más vistas que suscriptores)
# ---------------------------------------------------------------------------

def youtube_fuera_de_serie(clave: str, consultas: list[str], idioma: str = "es", dias: int = 30,
                           maximo: int = 15) -> list[dict]:
    """Shorts recientes que superan con creces el tamaño de su canal (señal de un tema que pega)."""
    if not clave:
        return []
    desde = (_dt.datetime.now(_dt.timezone.utc) - _dt.timedelta(days=dias)).strftime("%Y-%m-%dT%H:%M:%SZ")
    ids: list[str] = []
    for consulta in consultas[:4]:  # cada búsqueda gasta 100 de las 10.000 unidades diarias gratis
        r = _get("https://www.googleapis.com/youtube/v3/search", params={
            "key": clave, "part": "id", "q": consulta, "type": "video", "videoDuration": "short",
            "order": "viewCount", "publishedAfter": desde, "maxResults": 25,
            "relevanceLanguage": idioma[:2], "regionCode": PAISES.get(idioma[:2], "US")})
        if r:
            ids += [i["id"]["videoId"] for i in r.json().get("items", []) if i.get("id", {}).get("videoId")]
    ids = list(dict.fromkeys(ids))
    if not ids:
        return []
    videos = []
    for i in range(0, len(ids), 50):
        r = _get("https://www.googleapis.com/youtube/v3/videos", params={
            "key": clave, "part": "snippet,statistics", "id": ",".join(ids[i:i + 50])})
        if r:
            videos += r.json().get("items", [])
    canales = list({v["snippet"]["channelId"] for v in videos})
    subs: dict[str, int] = {}
    for i in range(0, len(canales), 50):
        r = _get("https://www.googleapis.com/youtube/v3/channels", params={
            "key": clave, "part": "statistics", "id": ",".join(canales[i:i + 50])})
        if r:
            for c in r.json().get("items", []):
                subs[c["id"]] = int(c.get("statistics", {}).get("subscriberCount") or 0)
    salida = []
    for v in videos:
        vistas = int(v.get("statistics", {}).get("viewCount") or 0)
        suscriptores = max(1000, subs.get(v["snippet"]["channelId"], 0))
        salida.append({"fuente": "YouTube (fuera de serie)", "titulo": v["snippet"]["title"],
                       "detalle": f"{vistas:,} vistas · canal de {subs.get(v['snippet']['channelId'], 0):,} subs",
                       "peso": round(vistas / suscriptores, 1), "vistas": vistas,
                       "url": f"https://youtube.com/shorts/{v['id']}"})
    salida.sort(key=lambda x: x["peso"], reverse=True)
    return salida[:maximo]


def youtube_estadisticas(clave: str, ids: list[str]) -> dict[str, dict]:
    """Vistas, likes y comentarios públicos de tus videos publicados."""
    resultado: dict[str, dict] = {}
    for i in range(0, len(ids), 50):
        r = _get("https://www.googleapis.com/youtube/v3/videos", params={
            "key": clave, "part": "statistics", "id": ",".join(ids[i:i + 50])})
        if not r:
            continue
        for v in r.json().get("items", []):
            e = v.get("statistics", {})
            resultado[v["id"]] = {"vistas": int(e.get("viewCount") or 0), "likes": int(e.get("likeCount") or 0),
                                  "comentarios": int(e.get("commentCount") or 0)}
    return resultado


def id_de_youtube(enlace: str) -> str:
    m = re.search(r"(?:shorts/|v=|youtu\.be/|embed/)([A-Za-z0-9_-]{11})", enlace or "")
    return m.group(1) if m else ""


# ---------------------------------------------------------------------------
# Investigación: Wikipedia como fuente verificable
# ---------------------------------------------------------------------------

def wikipedia_buscar(consulta: str, idioma: str = "es", cantidad: int = 3) -> list[dict]:
    r = _get(f"https://{idioma[:2]}.wikipedia.org/w/api.php", params={
        "action": "query", "list": "search", "srsearch": consulta, "srlimit": cantidad, "format": "json"})
    if not r:
        return []
    return [{"titulo": s["title"]} for s in r.json().get("query", {}).get("search", [])]


def wikipedia_texto(titulo: str, idioma: str = "es", maximo: int = 6000) -> dict | None:
    r = _get(f"https://{idioma[:2]}.wikipedia.org/w/api.php", params={
        "action": "query", "prop": "extracts|info", "explaintext": 1, "exsectionformat": "plain",
        "titles": titulo, "inprop": "url", "redirects": 1, "format": "json"})
    if not r:
        return None
    for pagina in r.json().get("query", {}).get("pages", {}).values():
        texto = (pagina.get("extract") or "").strip()
        if texto:
            texto = re.sub(r"\n{2,}", "\n", texto)
            return {"titulo": pagina.get("title", titulo), "url": pagina.get("fullurl", ""), "texto": texto[:maximo]}
    return None
