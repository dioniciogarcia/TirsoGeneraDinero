"""Pruebas de la versión instalada: datos separados, lanzador y actualizaciones."""

import json
import zipfile
from pathlib import Path

import pytest

pytest.importorskip("fastapi")
from fastapi.testclient import TestClient  # noqa: E402

from tirso import actualizar, configurar, lanzador, perfiles  # noqa: E402
from tirso.panel import servidor  # noqa: E402

HUELLAS = {"python": "p", "dependencias": "d", "recursos": "r", "lanzador": "l", "motor": "m"}


@pytest.fixture
def instalado(tmp_path, monkeypatch):
    base = tmp_path / "TirsoGeneraDinero"
    (base / "python").mkdir(parents=True)
    (base / "app").mkdir()
    (base / "manifest.json").write_text(json.dumps({"version": "1.0.0", "huellas": HUELLAS}))
    datos = tmp_path / "datos"
    monkeypatch.setenv("TIRSO_INSTALACION", str(base))
    monkeypatch.setattr(perfiles, "CARPETA_DATOS", datos)
    monkeypatch.setattr(perfiles, "CARPETA_CANALES", datos / "canales")
    monkeypatch.setattr(perfiles, "CARPETA_TEMAS", datos / "temas")
    monkeypatch.setattr(perfiles, "CARPETA_MUSICA", datos / "musica")
    monkeypatch.setattr(perfiles, "CARPETA_SALIDA", datos / "salida")
    monkeypatch.setattr(actualizar, "CARPETA_DATOS", datos)
    monkeypatch.setattr(configurar, "CONFIG", datos / "config.toml")
    return base


def test_primera_ejecucion_copia_canales_de_ejemplo(instalado):
    perfiles.preparar_datos()
    assert (perfiles.CARPETA_CANALES / "tirso.toml").is_file()
    assert (perfiles.CARPETA_TEMAS / "tirso.txt").is_file()
    (perfiles.CARPETA_CANALES / "tirso.toml").write_text("editado", encoding="utf-8")
    perfiles.preparar_datos()  # nunca pisa lo del usuario
    assert (perfiles.CARPETA_CANALES / "tirso.toml").read_text(encoding="utf-8") == "editado"


def test_versiones():
    assert actualizar.a_tupla("v1.2") == (1, 2, 0)
    assert actualizar.a_tupla("1.10.0") > actualizar.a_tupla("1.9.9")
    assert actualizar.version_actual() == (perfiles.RAIZ_PROYECTO / "tirso" / "VERSION").read_text().strip()


def test_plan_rapido_o_completo():
    archivos = {actualizar.ZIP_CODIGO: {"url": "c", "tamano": 5}, actualizar.ZIP_COMPLETO: {"url": "z", "tamano": 900}}
    remoto = {"version": "1.1.0", "huellas": dict(HUELLAS),
              "archivos": {actualizar.ZIP_CODIGO: {"sha256": "abc"}}}
    plan = actualizar.elegir_plan({"huellas": HUELLAS}, remoto, archivos)
    assert plan["tipo"] == "rapida" and plan["url"] == "c" and plan["sha256"] == "abc"
    remoto["huellas"]["dependencias"] = "otra"
    assert actualizar.elegir_plan({"huellas": HUELLAS}, remoto, archivos)["tipo"] == "completa"
    assert actualizar.elegir_plan({}, remoto, archivos)["tipo"] == "completa"


def test_consultar_con_github_simulado(instalado, monkeypatch):
    respuestas = {
        actualizar.API_ULTIMA.format(repo=actualizar.REPO): {
            "tag_name": "v9.0.0", "body": "Notas", "html_url": "https://x",
            "assets": [{"name": n, "browser_download_url": f"https://dl/{n}", "size": 10}
                       for n in (actualizar.ZIP_COMPLETO, actualizar.ZIP_CODIGO, actualizar.MANIFIESTO)]},
        f"https://dl/{actualizar.MANIFIESTO}": {"version": "9.0.0", "huellas": HUELLAS, "archivos": {}},
    }

    class Respuesta:
        def __init__(self, url):
            self.url, self.status_code = url, 200

        def json(self):
            return respuestas[self.url]

        def raise_for_status(self):
            pass

    monkeypatch.setattr(actualizar.requests, "get", lambda url, **kw: Respuesta(url))
    info = actualizar.consultar()
    assert info["hay_nueva"] and info["ultima"] == "9.0.0" and info["instalado"]
    assert info["plan"]["tipo"] == "rapida"


def test_rutas_de_copia_validan_el_paquete(tmp_path):
    inst = tmp_path / "inst"
    nueva = tmp_path / "nueva"
    with pytest.raises(actualizar.ErrorActualizacion):
        actualizar.rutas_copia("rapida", nueva, inst)
    (nueva / "app" / "tirso").mkdir(parents=True)
    (nueva / "app" / "tirso" / "VERSION").write_text("2.0.0")
    assert actualizar.rutas_copia("rapida", nueva, inst) == (nueva / "app", inst / "app")
    completo = nueva / "TirsoGeneraDinero"
    (completo / "app" / "tirso").mkdir(parents=True)
    (completo / "app" / "tirso" / "VERSION").write_text("2.0.0")
    (completo / "TirsoGeneraDinero.exe").write_bytes(b"MZ")
    assert actualizar.rutas_copia("completa", nueva, inst) == (completo, inst)


def test_descarga_verificada_y_lanza_el_script(instalado, monkeypatch, tmp_path):
    zip_codigo = tmp_path / "codigo.zip"
    with zipfile.ZipFile(zip_codigo, "w") as z:
        z.writestr("app/tirso/VERSION", "2.0.0")
    datos_zip = zip_codigo.read_bytes()

    class Flujo:
        headers = {"Content-Length": str(len(datos_zip))}

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

        def raise_for_status(self):
            pass

        def iter_content(self, n):
            yield datos_zip

    monkeypatch.setattr(actualizar.requests, "get", lambda *a, **k: Flujo())
    lanzado = {}
    monkeypatch.setattr(actualizar, "lanzar_script", lambda *a: lanzado.setdefault("args", a))
    terminado = []
    act = actualizar.Actualizador()
    plan = {"tipo": "rapida", "archivo": actualizar.ZIP_CODIGO, "url": "u", "tamano": len(datos_zip),
            "sha256": actualizar.sha256(zip_codigo)}
    act.iniciar(plan, lambda: terminado.append(True))
    act.hilo.join(5)
    assert act.estado["fase"] == "reiniciando", act.estado
    script, origen, destino, exe, tipo, _ = lanzado["args"]
    assert script.read_text(encoding="utf-8-sig").startswith("param(")
    assert (origen / "tirso" / "VERSION").read_text() == "2.0.0"
    assert destino == instalado / "app" and tipo == "rapida" and terminado == [True]

    plan["sha256"] = "malo"
    act2 = actualizar.Actualizador()
    act2.iniciar(plan, lambda: None)
    act2.hilo.join(5)
    assert act2.estado["fase"] == "error" and "archivo_danado" in act2.estado["mensaje"]


def test_api_version_actualizacion_y_seguridad(instalado, monkeypatch):
    monkeypatch.setattr(actualizar, "consultar", lambda: {"actual": "1.0.0", "ultima": "1.0.0",
                                                          "hay_nueva": False, "plan": None})
    local = TestClient(servidor.crear_app())
    assert local.get("/api/version").json()["instalado"] is True
    assert local.get("/api/actualizacion").json()["hay_nueva"] is False
    assert local.post("/api/actualizacion").json()["detail"] == "sin_actualizacion"

    remoto = TestClient(servidor.crear_app(pin="111111"), client=("192.168.0.9", 1))
    remoto.post("/pin", data={"pin": "111111"})
    assert remoto.post("/api/actualizacion").status_code == 403
    assert remoto.post("/api/salir").status_code == 403
    assert "pin" not in remoto.get("/api/ajustes").json()["celular"]


def test_preferencia_celular_y_pin(instalado):
    cliente = TestClient(servidor.crear_app())
    datos = cliente.put("/api/ajustes/celular", json={"activo": True}).json()
    assert datos["celular"]["activo"] is True and len(datos["celular"]["pin"]) == 6
    guardado = json.loads(servidor.archivo_preferencias().read_text())
    assert guardado["celular"] is True and guardado["pin"] == datos["celular"]["pin"]


def test_entorno_del_lanzador(tmp_path):
    base = tmp_path / "TirsoGeneraDinero"
    (base / "tools").mkdir(parents=True)
    (base / "tools" / "ffmpeg.exe").write_bytes(b"")
    env = lanzador.entorno(base, tmp_path / "datos")
    assert env["MPT_HOME"] == env["TIRSO_DATOS"] == str(tmp_path / "datos")
    assert env["PYTHONPATH"] == str(base / "app") and env["TIRSO_INSTALACION"] == str(base)
    assert env["IMAGEIO_FFMPEG_EXE"].endswith("ffmpeg.exe")
    assert env["PATH"].startswith(str(base / "tools"))


def test_huellas_del_empaquetado(tmp_path):
    from tirso import empaquetar

    (tmp_path / "a").mkdir()
    (tmp_path / "a" / "x.txt").write_text("1")
    h1 = empaquetar.huella_carpeta(tmp_path / "a")
    (tmp_path / "a" / "x.txt").write_text("2")
    assert empaquetar.huella_carpeta(tmp_path / "a") != h1
    assert Path(empaquetar.RAIZ / "tirso" / "lanzador.py").is_file()


def test_modo_ventana_y_accesos(instalado, monkeypatch, tmp_path):
    from tirso.empaquetar import icono
    from tirso.panel import ventana

    monkeypatch.setattr(servidor, "MODO_VENTANA", True)
    cliente = TestClient(servidor.crear_app())
    assert cliente.get("/api/version").json()["ventana"] is True
    assert cliente.post("/api/ventana/mostrar").json() == {"ok": False}  # sin ventana real
    assert cliente.post("/api/ventana/atencion").json() == {"ok": False}
    assert cliente.post("/api/accesos-directos").status_code == 400  # solo en el .exe de Windows
    remoto = TestClient(servidor.crear_app(pin="333333"), client=("192.168.0.4", 1))
    remoto.post("/pin", data={"pin": "333333"})
    assert remoto.post("/api/ventana/mostrar").status_code == 403
    assert lanzador.crear_accesos_directos(tmp_path / "x.exe") is False
    destino = tmp_path / "icono.ico"
    icono(str(destino))
    assert destino.read_bytes()[:4] == b"\x00\x00\x01\x00"
    assert ventana.archivo_icono().is_file()
