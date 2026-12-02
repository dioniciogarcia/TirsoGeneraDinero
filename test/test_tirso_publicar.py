"""Publicación automática (YouTube, Instagram, Facebook) con un servidor simulado: no toca cuentas reales."""

import json
import shutil
from datetime import datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from tirso import configurar, generar, perfiles, publicar
from tirso.claude import director
from tirso.panel import servidor

EJEMPLO = director.PLANTILLA / "ejemplos" / "masivo" / "produccion.json"


class Respuesta:
    def __init__(self, datos=None, estado=200, cabeceras=None):
        self.datos, self.status_code, self.headers = datos or {}, estado, cabeceras or {}
        self.text = json.dumps(self.datos)

    def json(self):
        return self.datos


class HttpFalso:
    """Responde según la URL y guarda cada llamada."""

    def __init__(self, rutas):
        self.rutas = rutas
        self.llamadas = []

    def _responder(self, metodo, url, **kw):
        if "data" in kw and hasattr(kw["data"], "read"):
            kw["data"] = kw["data"].read()
        self.llamadas.append((metodo, url, kw))
        for (m, trozo), respuesta in self.rutas.items():
            if m == metodo and trozo in url:
                return respuesta(kw) if callable(respuesta) else respuesta
        raise AssertionError(f"llamada inesperada {metodo} {url}")

    def get(self, url, **kw):
        return self._responder("GET", url, **kw)

    def post(self, url, **kw):
        return self._responder("POST", url, **kw)

    def put(self, url, **kw):
        return self._responder("PUT", url, **kw)


@pytest.fixture
def entorno(tmp_path, monkeypatch):
    canales = tmp_path / "canales"
    canales.mkdir()
    (tmp_path / "temas").mkdir()
    monkeypatch.setattr(perfiles, "CARPETA_CANALES", canales)
    monkeypatch.setattr(perfiles, "CARPETA_TEMAS", tmp_path / "temas")
    monkeypatch.setattr(perfiles, "CARPETA_MUSICA", tmp_path / "musica")
    monkeypatch.setattr(perfiles, "CARPETA_SALIDA", tmp_path / "salida")
    monkeypatch.setattr(perfiles, "CARPETA_DATOS", tmp_path / "datos")
    monkeypatch.setattr(configurar, "CONFIG", tmp_path / "config.toml")
    (tmp_path / "config.toml").write_text('[tirso]\nyoutube_cliente_id = "cliente"\nyoutube_cliente_secreto = "secreto"\n',
                                          encoding="utf-8")
    (canales / "tech.toml").write_text('[canal]\nnombre = "Tech"\nnicho = "tecnología"\nvideos_por_dia = 3\n'
                                       '[publicacion]\nhashtags_fijos = ["#TirsoTech"]\n'
                                       '[publicar_auto]\nauto = true\nredes = ["youtube", "instagram", "facebook"]\n'
                                       'desde = "09:00"\nhasta = "21:00"\n', encoding="utf-8")
    return tmp_path


def paquete(base: Path, nombre="2026-12-02_0300_celular", estado="listo_para_subir") -> Path:
    carpeta = base / "salida" / "tech" / nombre
    (carpeta / "produccion").mkdir(parents=True)
    shutil.copy(EJEMPLO, carpeta / "produccion" / "produccion.json")
    (carpeta / "video.mp4").write_bytes(b"\x00\x00\x00\x18ftypmp42video")
    (carpeta / "titulo.txt").write_text("¿Se daña tu celular si lo cargas toda la noche? 🔋", encoding="utf-8")
    (carpeta / "descripcion.txt").write_text("Desc\n\n#celular", encoding="utf-8")
    (carpeta / "info.json").write_text(json.dumps({"tema": "Celular", "estado": estado, "titulo": "T"}), encoding="utf-8")
    return carpeta


def test_ajustes_del_canal_se_leen_y_guardan(entorno):
    perfil = perfiles.buscar_perfil("tech")
    aj = publicar.ajustes_canal(perfil)
    assert aj["auto"] and aj["redes"] == ["youtube", "instagram", "facebook"] and aj["privacidad"] == "public"
    perfil.publicar = {**aj, "aprobar": True, "redes": ["youtube"]}
    perfiles.guardar_perfil(perfil)
    otra = perfiles.buscar_perfil("tech")
    assert publicar.ajustes_canal(otra)["aprobar"] and publicar.ajustes_canal(otra)["redes"] == ["youtube"]
    assert otra.hashtags_fijos == ["#TirsoTech"]


def test_horarios_repartidos_en_la_ventana(entorno):
    perfil = perfiles.buscar_perfil("tech")
    ahora = datetime(2026, 12, 2, 3, 0)
    conectar_falso()
    horas = []
    for k in range(5):
        carpeta = paquete(entorno, f"2026-12-02_030{k}_v{k}")
        horas.append(datetime.fromisoformat(publicar.programar(perfil, carpeta, ahora)["hora"]))
    assert horas[0] == datetime(2026, 12, 2, 9, 0)  # antes de la ventana → a la hora de inicio
    assert horas[1] == datetime(2026, 12, 2, 13, 0) and horas[2] == datetime(2026, 12, 2, 17, 0)  # 12 h / 3 videos
    assert horas[3] == datetime(2026, 12, 3, 9, 0)  # se pasa de las 21:00 → mañana
    assert horas[4] == datetime(2026, 12, 3, 13, 0)


def conectar_falso(canal="tech"):
    publicar.guardar_cuentas(canal, {
        "youtube": [{"refresh_token": "r", "canal_id": "UC1", "canal_titulo": "Tech"}],
        "meta": [{"tipo": "facebook", "token": "PAGINA", "page_id": "55", "page_nombre": "Tech", "ig_id": "77",
                  "ig_usuario": "tirsotech"}]})


def test_publicar_todo_lo_que_toca(entorno, monkeypatch):
    perfil = perfiles.buscar_perfil("tech")
    carpeta = paquete(entorno)
    conectar_falso()
    publicar.programar(perfil, carpeta, datetime(2026, 12, 2, 10, 0), inmediato=True)
    llamadas = []

    def falso(red):
        def subir(perfil, carpeta, textos, cuenta_id=""):
            llamadas.append((red, textos["redes"][red]["hashtags"]))
            if red == "facebook" and len([x for x in llamadas if x[0] == "facebook"]) == 1:
                raise publicar.ErrorPublicar("Facebook caído")
            return {"id": red, "link": f"https://{red}.com/v"}
        return subir

    monkeypatch.setattr(publicar, "SUBIR", {r: falso(r) for r in publicar.REDES})
    assert publicar.ejecutar(datetime(2026, 12, 2, 10, 5), avisar=lambda *_: None) == 1
    info = generar.leer_info(carpeta)
    redes = info["publicacion"]["redes"]
    assert redes["youtube:UC1"]["estado"] == "publicado" and redes["facebook:55"]["estado"] == "error"
    assert redes["facebook:55"]["intentos"] == 1 and info["estado"] == "listo_para_subir"
    assert llamadas[0][1].startswith("#TirsoTech")
    # la siguiente vuelta solo reintenta Facebook
    assert publicar.ejecutar(datetime(2026, 12, 2, 10, 20), avisar=lambda *_: None) == 1
    info = generar.leer_info(carpeta)
    assert [r for r, _ in llamadas].count("youtube") == 1 and info["estado"] == "publicado"
    assert info["link"] == "https://youtube.com/v"
    assert publicar.pendientes(datetime(2026, 12, 2, 11, 0)) == []


def test_espera_aprobacion(entorno, monkeypatch):
    perfil = perfiles.buscar_perfil("tech")
    perfil.publicar = {**publicar.ajustes_canal(perfil), "aprobar": True}
    carpeta = paquete(entorno)
    conectar_falso()
    pub = publicar.programar(perfil, carpeta, datetime(2026, 12, 2, 10, 0))
    assert not pub["aprobado"] and publicar.pendientes(datetime(2026, 12, 9)) == []
    info = generar.leer_info(carpeta)
    info["publicacion"]["aprobado"] = True
    generar.guardar_info(carpeta, info)
    assert len(publicar.pendientes(datetime(2026, 12, 9))) == 1


def test_subir_a_youtube(entorno, monkeypatch):
    perfil = perfiles.buscar_perfil("tech")
    carpeta = paquete(entorno)
    publicar.guardar_cuentas("tech", {"youtube": {"refresh_token": "r", "access_token": "viejo", "expira": 0,
                                                  "canal_id": "UC1"}})  # formato viejo (una cuenta) también sirve
    http = HttpFalso({
        ("POST", "oauth2.googleapis.com/token"): Respuesta({"access_token": "nuevo", "expires_in": 3600}),
        ("POST", "upload/youtube/v3/videos"): Respuesta({}, cabeceras={"Location": "https://subida/123"}),
        ("PUT", "https://subida/123"): Respuesta({"id": "abc", "status": {"privacyStatus": "public"}}),
    })
    monkeypatch.setattr(publicar, "HTTP", http)
    resultado = publicar.subir_youtube(perfil, carpeta, generar.textos_por_red(carpeta, perfil.hashtags_fijos))
    assert resultado["link"] == "https://youtube.com/shorts/abc"
    _, _, inicio = http.llamadas[1]
    assert inicio["headers"]["Authorization"] == "Bearer nuevo"
    assert inicio["json"]["status"] == {"privacyStatus": "public", "selfDeclaredMadeForKids": False,
                                        "containsSyntheticMedia": True}
    assert inicio["json"]["snippet"]["title"].startswith("¿Se daña") and "#Shorts" in inicio["json"]["snippet"]["description"]
    assert http.llamadas[2][2]["data"].endswith(b"video")
    assert publicar.leer_cuentas("tech")["youtube"][0]["access_token"] == "nuevo"  # se guardó el token renovado


def test_subir_a_instagram_y_facebook_con_token_de_pagina(entorno, monkeypatch):
    perfil = perfiles.buscar_perfil("tech")
    carpeta = paquete(entorno)
    conectar_falso()
    estados = iter(["IN_PROGRESS", "FINISHED"])
    http = HttpFalso({
        ("POST", "graph.facebook.com/v25.0/77/media_publish"): Respuesta({"id": "900"}),
        ("POST", "graph.facebook.com/v25.0/77/media"): Respuesta({"id": "C1", "uri": "x"}),
        ("POST", "rupload.facebook.com/ig-api-upload/v25.0/C1"): Respuesta({"success": True}),
        ("GET", "graph.facebook.com/v25.0/C1"): lambda kw: Respuesta({"status_code": next(estados)}),
        ("GET", "graph.facebook.com/v25.0/900"): Respuesta({"permalink": "https://instagram.com/reel/900"}),
        ("POST", "graph.facebook.com/v25.0/55/video_reels"): lambda kw: Respuesta(
            {"video_id": "V9", "upload_url": "https://rupload.facebook.com/video-upload/v25.0/V9"}
            if kw["data"]["upload_phase"] == "start" else {"success": True}),
        ("POST", "rupload.facebook.com/video-upload/v25.0/V9"): Respuesta({"success": True}),
    })
    monkeypatch.setattr(publicar, "HTTP", http)
    monkeypatch.setattr(publicar.time, "sleep", lambda s: None)
    textos = generar.textos_por_red(carpeta, perfil.hashtags_fijos)
    ig = publicar.subir_instagram(perfil, carpeta, textos)
    assert ig["link"] == "https://instagram.com/reel/900"
    crear = next(kw for m, u, kw in http.llamadas if u.endswith("/77/media"))
    assert crear["data"]["media_type"] == "REELS" and crear["data"]["upload_type"] == "resumable"
    assert crear["data"]["caption"].startswith("¿Lo cargas toda la noche?") and "#TirsoTech" in crear["data"]["caption"]
    subida = next(kw for m, u, kw in http.llamadas if "ig-api-upload" in u)
    assert subida["headers"]["Authorization"] == "OAuth PAGINA" and subida["headers"]["offset"] == "0"
    fb = publicar.subir_facebook(perfil, carpeta, textos)
    assert fb["link"] == "https://www.facebook.com/reel/V9"
    fin = [kw for m, u, kw in http.llamadas if u.endswith("/55/video_reels")][-1]
    assert fin["data"]["upload_phase"] == "finish" and fin["data"]["video_state"] == "PUBLISHED"


def test_conectar_meta_elige_pagina(entorno, monkeypatch):
    http = HttpFalso({("GET", "/me/accounts"): Respuesta({"data": [
        {"id": "1", "name": "Tech", "access_token": "T1", "instagram_business_account": {"id": "11", "username": "tech"}},
        {"id": "2", "name": "Otra", "access_token": "T2"}]})})
    monkeypatch.setattr(publicar, "HTTP", http)
    eleccion = publicar.conectar_meta("tech", "EAAusuario")
    assert [p["id"] for p in eleccion["elegir"]] == ["1", "2"]
    assert publicar.conectar_meta("tech", "EAAusuario", pagina="1")["ig_usuario"] == "tech"
    estado = publicar.estado_cuentas("tech")
    assert estado["instagram"] == [{"id": "11", "nombre": "tech"}] and estado["facebook"][0]["nombre"] == "Tech"
    assert "T1" not in json.dumps(estado)
    # segunda cuenta en el mismo canal (otra Página): se agrega, no reemplaza
    http.rutas[("GET", "/me/accounts")] = Respuesta({"data": [
        {"id": "2", "name": "Otra", "access_token": "T2", "instagram_business_account": {"id": "22", "username": "otra"}}]})
    publicar.conectar_meta("tech", "EAAotro")
    assert [c["nombre"] for c in publicar.estado_cuentas("tech")["instagram"]] == ["tech", "otra"]
    publicar.desconectar("tech", "meta", "22")
    assert [c["nombre"] for c in publicar.estado_cuentas("tech")["instagram"]] == ["tech"]


def test_url_de_youtube(entorno):
    url = publicar.url_youtube("tech", "http://127.0.0.1:8600/api/publicar/youtube/volver")
    assert "client_id=cliente" in url and "state=tech" in url and "access_type=offline" in url


def test_generar_programa_o_no_segun_la_tanda(entorno, monkeypatch):
    perfil = perfiles.buscar_perfil("tech")
    carpeta = paquete(entorno)
    monkeypatch.setattr(generar, "PUBLICAR_AL_TERMINAR", False)
    generar.programar_publicacion(perfil, carpeta)
    assert "publicacion" not in generar.leer_info(carpeta)
    monkeypatch.setattr(generar, "PUBLICAR_AL_TERMINAR", True)
    conectar_falso()
    generar.programar_publicacion(perfil, carpeta)
    assert set(generar.leer_info(carpeta)["publicacion"]["redes"]) == {"youtube:UC1", "instagram:77", "facebook:55"}


def test_varias_cuentas_por_red(entorno, monkeypatch):
    perfil = perfiles.buscar_perfil("tech")
    carpeta = paquete(entorno)
    publicar.guardar_cuentas("tech", {"youtube": [{"refresh_token": "a", "canal_id": "UC1", "canal_titulo": "Uno"},
                                                  {"refresh_token": "b", "canal_id": "UC2", "canal_titulo": "Dos"}],
                                      "meta": [{"tipo": "instagram", "token": "IGa", "ig_id": "7", "ig_usuario": "a"},
                                               {"tipo": "instagram", "token": "IGb", "ig_id": "8", "ig_usuario": "b"}]})
    perfil.publicar = {**publicar.ajustes_canal(perfil), "redes": ["youtube", "instagram"]}
    publicar.programar(perfil, carpeta, datetime(2026, 12, 2, 10, 0), inmediato=True)
    usadas = []
    monkeypatch.setattr(publicar, "SUBIR", {r: (lambda red: lambda p, c, tx, cuenta_id="": usadas.append((red, cuenta_id))
                                                 or {"link": f"https://{red}/{cuenta_id}"})(r) for r in publicar.REDES})
    publicar.ejecutar(datetime(2026, 12, 2, 10, 5), avisar=lambda *_: None)
    assert sorted(usadas) == [("instagram", "7"), ("instagram", "8"), ("youtube", "UC1"), ("youtube", "UC2")]
    info = generar.leer_info(carpeta)
    assert info["estado"] == "publicado" and info["publicacion"]["redes"]["youtube:UC2"]["nombre"] == "Dos"


def test_api_publicar(entorno, monkeypatch):
    carpeta = paquete(entorno)
    conectar_falso()
    cliente = TestClient(servidor.crear_app())
    canal = cliente.put("/api/publicar/tech", json={"redes": ["youtube", "instagram"], "aprobar": True,
                                                    "desde": "10:30"}).json()
    assert canal["publicar"]["redes"] == ["youtube", "instagram"] and canal["publicar"]["desde"] == "10:30"
    assert cliente.put("/api/publicar/tech", json={"desde": "25:00"}).status_code == 422
    assert "accounts.google.com" in cliente.get("/api/publicar/tech/youtube").json()["url"]
    r = cliente.post(f"/api/paquetes/tech/{carpeta.name}/publicar", json={"modo": "cola"}).json()
    assert r["publicacion"]["aprobado"] is True
    lista = cliente.get("/api/paquetes").json()
    assert lista[0]["publicacion"]["redes"]["youtube:UC1"]["estado"] == "programado"
    assert cliente.delete("/api/publicar/tech/youtube/UC1").json()["youtube"] == []
    cliente.post(f"/api/paquetes/tech/{carpeta.name}/publicar", json={"modo": "quitar"})
    assert generar.leer_info(carpeta)["publicacion"]["redes"] == {}
    llamadas = []
    monkeypatch.setattr(servidor.TRABAJOS, "iniciar", lambda *a, **k: llamadas.append((a, k)) or {"ok": True})
    cliente.post("/api/generar", json={"canal": "tech", "cantidad": 3, "publicar": False})
    assert "--sin-publicar" in llamadas[0][0][1] and "--cantidad" in llamadas[0][0][1]
