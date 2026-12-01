"""Pruebas de la conexión con TirsoDrive (Telegram simulado, sin red)."""

import json
from datetime import datetime, timezone
from pathlib import Path

import pytest

pytest.importorskip("fastapi")
from fastapi.testclient import TestClient  # noqa: E402

from tirso import generar, perfiles, tirsodrive  # noqa: E402
from tirso.panel import servidor  # noqa: E402

TOKEN = "123456789:" + "A" * 35
CONEXION = {"program": "TirsoGeneraDinero", "api_id": 1234, "api_hash": "h" * 32, "bot_username": "tgd_x_bot",
            "bot_token": TOKEN, "channels": {"Tirso": -1001, "Ege": -1002}}


class Archivo:
    def __init__(self, size):
        self.size, self.duration = size, 30


class Mensaje:
    def __init__(self, id, texto, con_archivo=True):
        self.id, self.message = id, texto
        self.file = Archivo(1000) if con_archivo else None
        self.date = datetime(2026, 11, 30, 12, id % 60, tzinfo=timezone.utc)


class Sesion:
    def save(self):
        return "sesion-guardada"


class TelegramFalso:
    """Lo mínimo de Telethon que usa tirso.tirsodrive."""

    canales: dict = {}

    def __init__(self, datos):
        self.session = Sesion()
        self.enviados = []

    async def start(self, bot_token):
        assert bot_token == TOKEN

    async def disconnect(self):
        pass

    async def get_me(self):
        return type("Yo", (), {"username": "tgd_x_bot"})()

    async def get_entity(self, chat_id):
        if chat_id not in self.canales:
            raise ValueError("sin acceso")
        return type("Canal", (), {"title": f"TD - {chat_id}"})()

    async def send_file(self, chat_id, ruta, caption, **kw):
        canal = self.canales.setdefault(chat_id, {})
        nuevo = max(canal, default=0) + 1
        canal[nuevo] = Mensaje(nuevo, caption)
        self.enviados.append((chat_id, ruta, kw))
        return canal[nuevo]

    async def edit_message(self, chat_id, mensaje_id, text):
        self.canales[chat_id][mensaje_id].message = text

    async def get_messages(self, chat_id, ids):
        canal = self.canales.get(chat_id, {})
        return [canal.get(i) for i in ids]

    async def download_media(self, mensaje, file, thumb=None):
        Path(file).write_bytes(b"jpg" if thumb is not None else b"mp4")
        return file


@pytest.fixture
def entorno(tmp_path, monkeypatch):
    import shutil

    datos = tmp_path / "datos"
    monkeypatch.setattr(perfiles, "CARPETA_DATOS", datos)
    monkeypatch.setattr(perfiles, "CARPETA_CANALES", datos / "canales")
    monkeypatch.setattr(perfiles, "CARPETA_TEMAS", datos / "temas")
    monkeypatch.setattr(perfiles, "CARPETA_MUSICA", datos / "musica")
    monkeypatch.setattr(perfiles, "CARPETA_SALIDA", datos / "salida")
    shutil.copytree(perfiles.CANALES_INCLUIDOS, datos / "canales")
    shutil.copytree(perfiles.TEMAS_INCLUIDOS, datos / "temas")
    monkeypatch.setattr(tirsodrive, "atributos_video", lambda video, nombre: [])
    TelegramFalso.canales = {-1001: {}, -1002: {}}
    monkeypatch.setattr(servidor, "_PUENTE", tirsodrive.Puente(fabrica=TelegramFalso))
    return datos


def _paquete(datos, nombre="2026-11-30_0900_nube"):
    carpeta = datos / "salida" / "tirso" / nombre
    carpeta.mkdir(parents=True)
    (carpeta / "video.mp4").write_bytes(b"\x00" * 100)
    (carpeta / "titulo.txt").write_text("¿Cuánto pesa una nube? ☁️", encoding="utf-8")
    (carpeta / "descripcion.txt").write_text("Una nube pesa como 100 elefantes.\n\n#curiosidades #shorts",
                                             encoding="utf-8")
    (carpeta / "info.json").write_text(json.dumps({"tema": "Peso de una nube", "estado": "listo_para_subir",
                                                   "voz_real": True}), encoding="utf-8")
    return carpeta


def test_texto_ida_y_vuelta():
    info = {"titulo": "¿Cuánto pesa una nube?", "descripcion": "Pesa mucho.\n\n#curiosidades #shorts",
            "canal": "tirso", "tema": "Nube", "voz_real": True, "estado": "listo", "mtime": 1700000000}
    texto = tirsodrive.armar_texto(info)
    assert texto.startswith("¿Cuánto pesa una nube?\n\nPesa mucho.")
    assert "\ntirsodrive v1 mtime=1700000000 src=tgd name=" in texto
    leido = tirsodrive.leer_texto(texto)
    assert leido["titulo"] == info["titulo"] and leido["descripcion"] == info["descripcion"]
    assert leido["hashtags"] == ["#curiosidades", "#shorts"] and leido["voz_real"] and leido["canal"] == "tirso"
    # Si TirsoDrive reescribe el texto en una sola línea, el título sigue intacto.
    plano = " ".join(texto.split())
    assert tirsodrive.leer_texto(plano)["titulo"] == info["titulo"]
    assert tirsodrive.leer_texto("tirsodrive v1 mtime=1 src=pc name=a.mp4") is None


def test_texto_largo_respeta_el_limite_y_los_hashtags():
    info = {"titulo": "Título", "descripcion": "palabra " * 400 + "\n\n#uno #dos", "canal": "x", "tema": "y"}
    texto = tirsodrive.armar_texto(info)
    assert len(texto) <= tirsodrive.LIMITE_TEXTO
    assert "#uno #dos" in texto and tirsodrive.leer_texto(texto)["titulo"] == "Título"


def test_config_valida_y_canal_por_nombre(entorno):
    with pytest.raises(ValueError):
        tirsodrive.guardar_config({"api_id": 1, "api_hash": "x", "bot_token": "malo", "channels": {"a": 1}})
    datos = tirsodrive.guardar_config(dict(CONEXION))
    assert datos["tgd"]["canal_defecto"] == "Tirso" and datos["tgd"]["auto"] is True
    assert tirsodrive.canal_para("ege", "Canal de Ege") == ("Ege", -1002)
    assert tirsodrive.canal_para("cocina", "Cocina") == ("Tirso", -1001)
    tirsodrive.ajustar({"canal_defecto": "Ege"})
    assert tirsodrive.canal_para("cocina", "Cocina") == ("Ege", -1002)


def test_subir_paquete_y_sincronizar(entorno):
    datos = tirsodrive.guardar_config(dict(CONEXION))
    carpeta = _paquete(entorno)
    perfil = perfiles.buscar_perfil("tirso")
    destino = tirsodrive.ejecutar(lambda d: tirsodrive.subir_paquete(d, carpeta, perfil), datos, TelegramFalso)
    assert destino["chat_id"] == -1001 and destino["mensaje_id"] == 1
    assert json.loads((carpeta / "info.json").read_text())["tirsodrive"]["canal"] == "Tirso"
    assert tirsodrive.leer_config()["tgd"]["sesion"] == "sesion-guardada"

    # Ege sube desde su PC con el mismo bot, y hay mensajes que no son videos de este programa.
    canal_ege = TelegramFalso.canales[-1002]
    canal_ege[1] = Mensaje(1, tirsodrive.armar_texto({"titulo": "Napoleón no era bajito", "descripcion": "#historia",
                                                      "canal": "ege", "tema": "Napoleón"}))
    canal_ege[2] = Mensaje(2, "hola", con_archivo=True)
    canal_ege[350] = Mensaje(350, tirsodrive.armar_texto({"titulo": "Después de un hueco", "canal": "ege"}))
    indice = tirsodrive.ejecutar(lambda d: tirsodrive.sincronizar(d), datos, TelegramFalso)
    titulos = {v["titulo"] for v in tirsodrive.lista_biblioteca(indice)}
    assert titulos == {"¿Cuánto pesa una nube? ☁️", "Napoleón no era bajito", "Después de un hueco"}

    # Una edición hecha en otra PC se ve en la siguiente sincronización.
    canal_ege[1].message = tirsodrive.cambiar_etiquetas(canal_ege[1].message, {"estado": "publicado"})
    indice = tirsodrive.ejecutar(lambda d: tirsodrive.sincronizar(d), datos, TelegramFalso)
    napoleon = next(v for v in tirsodrive.lista_biblioteca(indice) if v["titulo"].startswith("Napoleón"))
    assert napoleon["estado"] == "publicado"


def test_panel_conexion_biblioteca_y_publicado(entorno):
    cliente = TestClient(servidor.crear_app())
    assert cliente.get("/api/tirsodrive").json() == {"conectado": False}
    r = cliente.post("/api/tirsodrive/conexion",
                     files={"archivo": ("tirsogeneradinero-telegram.json", json.dumps(CONEXION), "application/json")})
    assert r.status_code == 200 and r.json()["canales"] == ["Tirso", "Ege"]
    assert cliente.post("/api/tirsodrive/conexion",
                        files={"archivo": ("x.json", "{}", "application/json")}).status_code == 400

    carpeta = _paquete(entorno)
    r = cliente.post(f"/api/paquetes/tirso/{carpeta.name}/tirsodrive")
    assert r.status_code == 200, r.text
    paquete = next(p for p in cliente.get("/api/paquetes").json() if p["carpeta"] == carpeta.name)
    assert paquete["tirsodrive"]["mensaje_id"] == 1

    r = cliente.post(f"/api/paquetes/tirso/{carpeta.name}/publicado", json={"link": "https://youtu.be/x"})
    assert r.json() == {"ok": True}
    texto = TelegramFalso.canales[-1001][1].message
    assert "estado=publicado" in texto and "link=https%3A%2F%2Fyoutu.be%2Fx" in texto

    assert cliente.post("/api/biblioteca/sincronizar").json()["total"] == 1
    video = cliente.get("/api/biblioteca").json()["videos"][0]
    assert video["estado"] == "publicado" and "texto" not in video
    assert cliente.get("/api/biblioteca/-1001/1/video").content == b"mp4"
    assert cliente.get("/api/biblioteca/-1001/1/miniatura").content == b"jpg"
    assert cliente.get("/api/biblioteca/-1001/99/video").status_code == 404
    assert cliente.post("/api/tirsodrive/probar").json()["canales"]["Tirso"] == "TD - -1001"

    remoto = TestClient(servidor.crear_app(pin="222222"), client=("192.168.0.7", 1))
    remoto.post("/pin", data={"pin": "222222"})
    assert remoto.post("/api/tirsodrive/conexion",
                       files={"archivo": ("x.json", json.dumps(CONEXION), "application/json")}).status_code == 403
    assert cliente.delete("/api/tirsodrive/conexion").json() == {"conectado": False}


def test_generador_guarda_en_tirsodrive(entorno, monkeypatch):
    tirsodrive.guardar_config(dict(CONEXION))
    llamadas = []
    monkeypatch.setattr(tirsodrive, "ejecutar", lambda f, datos: llamadas.append(datos) or {"canal": "Tirso"})
    carpeta = _paquete(entorno)
    generar.guardar_en_tirsodrive(perfiles.buscar_perfil("tirso"), carpeta)
    assert len(llamadas) == 1
    tirsodrive.ajustar({"auto": False})
    generar.guardar_en_tirsodrive(perfiles.buscar_perfil("tirso"), carpeta)
    assert len(llamadas) == 1
