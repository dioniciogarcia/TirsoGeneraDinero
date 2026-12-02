"""Pruebas de la API del panel (sin red, en carpetas temporales)."""

import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

pytest.importorskip("fastapi")
from fastapi.testclient import TestClient  # noqa: E402

from tirso import configurar, generar, perfiles  # noqa: E402
from tirso.panel import servidor  # noqa: E402


@pytest.fixture
def entorno(tmp_path, monkeypatch):
    canales = tmp_path / "canales"
    temas = tmp_path / "temas"
    shutil.copytree(perfiles.CARPETA_CANALES, canales)
    shutil.copytree(perfiles.CARPETA_TEMAS, temas)
    monkeypatch.setattr(perfiles, "CARPETA_CANALES", canales)
    monkeypatch.setattr(perfiles, "CARPETA_TEMAS", temas)
    monkeypatch.setattr(perfiles, "CARPETA_MUSICA", tmp_path / "musica")
    monkeypatch.setattr(perfiles, "CARPETA_SALIDA", tmp_path / "salida")
    monkeypatch.setattr(configurar, "CONFIG", tmp_path / "config.toml")
    return tmp_path


def _paquete(base, canal, nombre, info, video=False):
    carpeta = base / "salida" / canal / nombre
    carpeta.mkdir(parents=True)
    (carpeta / "info.json").write_text(json.dumps(info), encoding="utf-8")
    (carpeta / "titulo.txt").write_text("Título", encoding="utf-8")
    if video:
        (carpeta / "video.mp4").write_bytes(b"\x00\x00\x00\x18ftypmp42")
    return carpeta


def test_estado_y_contadores(entorno):
    _paquete(entorno, "tirso", "2026-11-30_0900_a", {"tema": "A", "estado": "esperando_voz", "guion": "Hola"})
    _paquete(entorno, "tirso", "2026-11-30_0901_b", {"tema": "B", "estado": "listo_para_subir"}, video=True)
    cliente = TestClient(servidor.crear_app())
    datos = cliente.get("/api/estado").json()
    assert datos["contadores"]["grabar"] == 1 and datos["contadores"]["subir"] == 1
    assert {c["id"] for c in datos["canales"]} >= {"tirso", "ege"}
    assert datos["listo_para_generar"] is False
    assert cliente.get("/").status_code == 200
    assert cliente.get("/app.js").status_code == 200


def test_subir_voz_y_publicar(entorno):
    carpeta = _paquete(entorno, "tirso", "2026-11-30_0900_a",
                       {"tema": "A", "estado": "esperando_voz", "guion": "Hola"})
    cliente = TestClient(servidor.crear_app())
    r = cliente.post("/api/paquetes/tirso/2026-11-30_0900_a/voz",
                     files={"archivo": ("mi voz.m4a", b"audio", "audio/mp4")})
    assert r.status_code == 200 and (carpeta / "voz.m4a").is_file()

    r = cliente.post("/api/paquetes/tirso/2026-11-30_0900_a/publicado",
                     json={"link": "https://youtube.com/shorts/x"})
    assert r.status_code == 200
    info = json.loads((carpeta / "info.json").read_text())
    assert info["estado"] == generar.ESTADO_PUBLICADO and info["link"].endswith("/x")
    assert cliente.get("/api/estado").json()["contadores"]["publicados_mes"] == 1


def test_grabacion_del_navegador_se_convierte(entorno):
    if not shutil.which("ffmpeg"):
        pytest.skip("ffmpeg no disponible")
    carpeta = _paquete(entorno, "tirso", "2026-11-30_0900_a",
                       {"tema": "A", "estado": "esperando_voz", "guion": "Hola"})
    webm = entorno / "g.webm"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i",
                    "sine=duration=1", "-c:a", "libopus", str(webm)], check=True)
    cliente = TestClient(servidor.crear_app())
    r = cliente.post("/api/paquetes/tirso/2026-11-30_0900_a/voz",
                     files={"archivo": ("grabacion.webm", webm.read_bytes(), "audio/webm")})
    assert r.status_code == 200 and r.json()["archivo"] == "voz.wav"
    assert (carpeta / "voz.wav").stat().st_size > 1000


def test_rutas_no_salen_de_salida(entorno):
    _paquete(entorno, "tirso", "2026-11-30_0900_a", {"tema": "A", "estado": "esperando_voz"})
    cliente = TestClient(servidor.crear_app())
    assert cliente.get("/api/paquetes/tirso/..%2F..%2Fcanales/video").status_code == 404
    assert cliente.post("/api/paquetes/nadie/x/publicado", json={}).status_code == 404


def test_editar_canal_y_temas(entorno):
    cliente = TestClient(servidor.crear_app())
    canal = next(c for c in cliente.get("/api/canales").json() if c["id"] == "tirso")
    canal["subtitulos"]["color"] = "#FFD54A"
    cuerpo = {k: canal[k] for k in ("nombre", "nicho", "activo", "videos_por_dia", "modo_voz", "voz",
                                    "velocidad_voz", "instrucciones_guion", "hashtags_fijos",
                                    "firma", "subtitulos", "musica")}
    cuerpo["videos_por_dia"] = 2
    r = cliente.put("/api/canales/tirso", json=cuerpo)
    assert r.status_code == 200, r.text
    perfil = perfiles.buscar_perfil("tirso")
    assert perfil.videos_por_dia == 2 and perfil.subtitulos["color"] == "#FFD54A"
    assert "Empieza con una pregunta" in perfil.instrucciones_guion

    cuerpo["modo_voz"] = "robot"
    assert cliente.put("/api/canales/tirso", json=cuerpo).status_code == 400

    r = cliente.post("/api/canales/tirso/temas", json={"temas": ["Por qué el mar es salado"]})
    assert "Por qué el mar es salado" in r.json()["temas_pendientes"]
    r = cliente.delete("/api/canales/tirso/temas", params={"tema": "Por qué el mar es salado"})
    assert "Por qué el mar es salado" not in r.json()["temas_pendientes"]

    r = cliente.post("/api/canales", json={"id": "cocina", "nombre": "Cocina", "nicho": "recetas"})
    assert r.status_code == 200 and perfiles.buscar_perfil("cocina").modo_voz == "tts"
    assert cliente.post("/api/canales", json={"id": "../x", "nombre": "x", "nicho": "y"}).status_code == 422


def test_claves_se_guardan_ocultas(entorno):
    cliente = TestClient(servidor.crear_app())
    r = cliente.put("/api/ajustes/claves", json={"groq": "gsk_secreta1234", "pexels": "px9876"})
    assert r.json()["groq"].endswith("1234") and "secreta" not in r.json()["groq"]
    texto = configurar.CONFIG.read_text(encoding="utf-8")
    assert 'groq_api_key = "gsk_secreta1234"' in texto and 'llm_provider = "groq"' in texto
    assert cliente.get("/api/estado").json()["listo_para_generar"] is True


def test_pin_protege_el_acceso_remoto(entorno):
    remoto = TestClient(servidor.crear_app(pin="123456"), client=("192.168.1.20", 5000))
    assert remoto.get("/api/estado").status_code == 401
    assert remoto.get("/", follow_redirects=False).headers["location"] == "/pin"
    assert remoto.post("/pin", data={"pin": "000000"}, follow_redirects=False).headers["location"].endswith("error=1")
    remoto.post("/pin", data={"pin": "123456"}, follow_redirects=False)
    assert remoto.get("/api/estado").status_code == 200
    local = TestClient(servidor.crear_app(pin="123456"))
    assert local.get("/api/estado").status_code == 200


def test_trabajo_en_segundo_plano(entorno, monkeypatch):
    llamadas = []

    class Falso:
        def __init__(self, comando, **kw):
            llamadas.append(comando)
            self.stdout = iter(["2026-11-30 | INFO ruido\n", "  → Canal: «Tema»\n", "    ✓ Video listo\n"])

        def wait(self):
            return 0

    monkeypatch.setattr(servidor.subprocess, "Popen", Falso)
    trabajos = servidor.Trabajos()
    monkeypatch.setattr(servidor, "TRABAJOS", trabajos)
    cliente = TestClient(servidor.crear_app())
    r = cliente.post("/api/generar", json={"canal": "tirso", "cantidad": 1})
    assert r.status_code == 200
    for _ in range(50):
        if trabajos.actual["estado"] != "corriendo":
            break
        import time
        time.sleep(0.02)
    resumen = cliente.get("/api/trabajo").json()
    assert resumen["estado"] == "terminado"
    assert resumen["lineas"] == ["→ Canal: «Tema»", "✓ Video listo"]
    assert llamadas[0][1:] == ["-m", "tirso.generar", "--canal", "tirso", "--cantidad", "1"]
    assert sys.executable == llamadas[0][0]
    # tema propio escrito en el inicio
    trabajos.actual = None
    tema = "¿Hace daño dejar el celular siempre conectado al cargador?"
    assert cliente.post("/api/generar", json={"canal": "tirso", "cantidad": 1, "tema": tema}).status_code == 200
    assert llamadas[1][-2:] == ["--tema", tema]
    assert "tema-propio" in (Path(servidor.__file__).parent / "static" / "app.js").read_text(encoding="utf-8")


def test_resumir_error():
    texto = "2026 | INFO algo\n2026 | ERROR | cli.py:1 - CLI task failed: stage=terms\nfin\n"
    assert generar.resumir_error(texto) == "CLI task failed: stage=terms"


def test_limpiar_temas_sugeridos():
    from tirso.ia import limpiar_temas

    texto = "1. Por qué el mar es salado\n- Por que el mar es salado?\n* El origen del chocolate\nok\n"
    assert limpiar_temas(texto, ["El origen del café"], 5) == [
        "Por qué el mar es salado", "El origen del chocolate"]


def test_pagina_principal_y_estaticos():
    cliente = TestClient(servidor.crear_app())
    for ruta in ("/", "/app.js", "/estilos.css", "/favicon.svg"):
        assert cliente.get(ruta).status_code == 200, ruta
    assert "app.js" in cliente.get("/").text
    assert "carpeta" in cliente.get("/api/version").json()


def test_pagina_principal_si_faltan_archivos(tmp_path, monkeypatch):
    monkeypatch.setattr(servidor, "ESTATICOS", tmp_path)
    cliente = TestClient(servidor.crear_app())
    respuesta = cliente.get("/")
    assert respuesta.status_code == 500
    assert "Extraer todo" in respuesta.text


def test_version_sin_archivo(monkeypatch, tmp_path):
    from tirso import actualizar

    monkeypatch.setattr(actualizar, "RAIZ_PROYECTO", tmp_path)
    assert actualizar.version_actual() == "0.0.0"


def test_lanzador_detecta_zip_sin_descomprimir():
    from pathlib import Path

    from tirso import lanzador

    assert lanzador.abierto_sin_descomprimir(
        Path(r"C:\Users\a\AppData\Local\Temp\Rar$EXa22288.41327.rartemp\TirsoGeneraDinero"))
    assert lanzador.abierto_sin_descomprimir(Path(r"C:\Users\a\Downloads\TGD.zip\TirsoGeneraDinero"))
    assert not lanzador.abierto_sin_descomprimir(Path(r"C:\Users\a\Desktop\TirsoGeneraDinero"))


def test_lanzador_panel_viejo_sin_carpeta():
    from pathlib import Path

    from tirso import lanzador

    assert not lanzador.es_mismo_panel({"version": "1.2.0"}, Path("."))


def test_tunel_exige_pin_y_bloquea():
    from tirso.panel import remoto

    remoto.TUNEL.pin = "12345678"
    remoto.TUNEL.fallos.clear()
    try:
        cliente = TestClient(servidor.crear_app())
        afuera = {"cf-ray": "x", "cf-connecting-ip": "8.8.8.8"}
        assert cliente.get("/api/estado", headers=afuera).status_code == 401
        assert cliente.get("/api/remoto", headers=afuera).status_code in (401, 403)
        for _ in range(5):
            r = cliente.post("/pin", data={"pin": "00000000"}, headers=afuera, follow_redirects=False)
            assert "error" in r.headers["location"]
        r = cliente.post("/pin", data={"pin": "12345678"}, headers=afuera, follow_redirects=False)
        assert "bloqueado" in r.headers["location"]  # bloqueado aunque el PIN sea correcto
        remoto.TUNEL.fallos.clear()
        r = cliente.post("/pin", data={"pin": "12345678"}, headers={**afuera, "cf-connecting-ip": "1.1.1.1"}, follow_redirects=False)
        assert r.headers["location"] == "/" and "tirso_remoto" in r.headers.get("set-cookie", "")
        cliente.cookies.set("tirso_remoto", "12345678")
        assert cliente.get("/api/estado", headers=afuera).status_code == 200
        assert cliente.post("/api/salir", headers=afuera).status_code == 403  # nada de apagar la PC desde afuera
    finally:
        remoto.TUNEL.pin = ""
        remoto.TUNEL.fallos.clear()
