"""Programador: varias tandas al día, cada N horas, reintentos por límite de Claude y cuentas de todos los canales."""

from datetime import datetime, timedelta

from fastapi.testclient import TestClient

from tirso import generar, perfiles, programador, publicar
from tirso.panel import servidor

from test.test_tirso_publicar import conectar_falso, entorno, paquete  # noqa: F401 — fixture


def config(**cambios):
    base = programador.normalizar({"activo": True})
    base.update(cambios)
    return programador.normalizar(base)


def test_cada_cinco_horas_sigue_la_cuenta_entre_dias():
    c = config(modo="cada", cada_horas=5, cada_inicio="08:00")
    dia = datetime(2026, 12, 2)
    horas = [t["cuando"] for t in programador.tandas_entre(c, dia, dia + timedelta(days=2))]
    for a, b in zip(horas, horas[1:]):
        assert b - a == timedelta(hours=5)
    assert all(t.minute == 0 for t in horas)
    assert 9 <= len(horas) <= 10
    assert programador.resumen(c)["videos_dia"] == 4.8


def test_horas_fijas_y_dias():
    c = config(modo="horas", tandas=[{"hora": "19:00", "cantidad": 2}, {"hora": "09:00"}], dias=[0, 1, 2, 3, 4])
    assert [t["hora"] for t in c["tandas"]] == ["09:00", "19:00"]
    lunes = datetime(2026, 11, 30)
    semana = programador.tandas_entre(c, lunes, lunes + timedelta(days=7))
    assert len(semana) == 10  # sábado y domingo no
    assert programador.resumen(c)["videos_dia"] == round(3 * 5 / 7, 1)


def test_toca_una_vez_y_reintenta_por_limite():
    c = config(modo="horas", tandas=[{"id": "a", "hora": "09:00"}, {"id": "b", "hora": "13:00"}])
    estado = {"tandas": {}, "turno": 0}
    assert programador.toca(c, estado, datetime(2026, 12, 2, 8, 50)) is None
    tanda = programador.toca(c, estado, datetime(2026, 12, 2, 9, 10))
    assert tanda["id"] == "a"
    estado["tandas"][programador.clave_tanda(tanda)] = {"estado": "limite", "inicio": "2026-12-02T09:10",
                                                       "intento": "2026-12-02T09:10"}
    assert programador.toca(c, estado, datetime(2026, 12, 2, 9, 25)) is None  # espera 30 min
    assert programador.toca(c, estado, datetime(2026, 12, 2, 9, 45))["id"] == "a"
    estado["tandas"][programador.clave_tanda(tanda)]["estado"] = "ok"
    assert programador.toca(c, estado, datetime(2026, 12, 2, 10, 0)) is None
    # La PC estuvo apagada a las 13:00 y se prende a las 15:00: corre la de las 13:00 (sigue vigente).
    assert programador.toca(c, estado, datetime(2026, 12, 2, 15, 0))["id"] == "b"
    # Apagado: nada.
    assert programador.toca(config(activo=False), {"tandas": {}}, datetime(2026, 12, 2, 9, 10)) is None


def test_tanda_vieja_se_salta():
    c = config(modo="horas", tandas=[{"id": "a", "hora": "09:00"}, {"id": "b", "hora": "10:00"}])
    tanda = programador.toca(c, {"tandas": {}}, datetime(2026, 12, 2, 10, 30))
    assert tanda["id"] == "b"


def test_todas_las_cuentas_de_todos_los_canales(entorno):
    (perfiles.CARPETA_CANALES / "cocina.toml").write_text('[canal]\nnombre = "Cocina"\nnicho = "recetas"\n',
                                                          encoding="utf-8")
    conectar_falso("tech")
    publicar.guardar_cuentas("cocina", {"youtube": [{"refresh_token": "r", "canal_id": "UC9", "canal_titulo": "Cocina"},
                                                    {"refresh_token": "r", "canal_id": "UC1", "canal_titulo": "Tech"}],
                                        "meta": []})
    todas = publicar.todas_las_cuentas()
    claves = [c[0] for c in todas]
    assert sorted(claves) == sorted(["youtube:UC1", "instagram:77", "facebook:55", "youtube:UC9"])
    programador.guardar_config({"activo": True, "todas_las_cuentas": False, "cuentas": ["youtube:UC9", "instagram:77"]})
    assert sorted(c[0] for c in programador.cuentas_elegidas()) == ["instagram:77", "youtube:UC9"]
    assert publicar.hay_auto()


def test_video_de_un_canal_se_sube_a_cuenta_de_otro_canal(entorno, monkeypatch):
    (perfiles.CARPETA_CANALES / "cocina.toml").write_text('[canal]\nnombre = "Cocina"\nnicho = "recetas"\n',
                                                          encoding="utf-8")
    publicar.guardar_cuentas("cocina", {"youtube": [{"refresh_token": "r", "canal_id": "UC9", "canal_titulo": "Cocina"}],
                                        "meta": []})
    perfil = perfiles.buscar_perfil("tech")
    carpeta = paquete(entorno)
    publicar.programar(perfil, carpeta, datetime(2026, 12, 2, 10, 0), inmediato=True,
                       lista=[("youtube:UC9", "youtube", "Cocina", "cocina")])
    usados = []

    def subir(p, carpeta, textos, cuenta_id=""):
        usados.append((p.id, cuenta_id, p.nombre))
        return {"id": "x", "link": "https://youtu.be/x"}

    monkeypatch.setattr(publicar, "SUBIR", {"youtube": subir})
    publicar.ejecutar(datetime(2026, 12, 2, 10, 5), avisar=lambda *_: None)
    assert usados == [("cocina", "UC9", "Tech")]
    assert generar.leer_info(carpeta)["estado"] == generar.ESTADO_PUBLICADO


def test_correr_tanda_programa_las_cuentas_y_marca_limite(entorno, monkeypatch):
    conectar_falso("tech")
    programador.guardar_config({"activo": True, "modo": "cada", "aprobar": True})
    vistos = {}

    def generar_falso(perfil, cantidad, tema="", azar=None, avisar=None):
        vistos["pub"] = dict(generar.PUBLICACION_PROGRAMADOR)
        vistos["cantidad"] = cantidad
        return [entorno / "x"]

    monkeypatch.setattr(generar, "generar_para_canal", generar_falso)
    tanda = {"id": "cada", "cuando": datetime(2026, 12, 2, 13, 0), "canal": "", "cantidad": 2}
    registro = programador.correr_tanda(tanda, avisar=lambda *_: None)
    assert registro["estado"] == "ok" and registro["canal"] == "tech"
    assert vistos["cantidad"] == 2 and vistos["pub"]["aprobado"] is False and len(vistos["pub"]["lista"]) == 3
    assert generar.PUBLICACION_PROGRAMADOR is None
    assert not programador._candado().exists()

    def sin_limite(*a, **k):
        generar.ERRORES.append("Llegaste al límite de uso de tu plan de Claude por ahora.")
        return []

    monkeypatch.setattr(generar, "generar_para_canal", sin_limite)
    tanda2 = {**tanda, "cuando": datetime(2026, 12, 2, 18, 0)}
    assert programador.correr_tanda(tanda2, avisar=lambda *_: None)["estado"] == "limite"


def test_ciclo_publica_y_lanza(entorno, monkeypatch):
    programador.guardar_config({"activo": True, "modo": "horas", "tandas": [{"id": "a", "hora": "09:00"}]})
    monkeypatch.setattr(publicar, "ejecutar", lambda *a, **k: 0)
    lanzadas = []
    ahora = datetime(2026, 12, 2, 9, 5)
    assert programador.ciclo(ahora, avisar=lambda *_: None, lanzar=lanzadas.append) == "lanzada"
    assert lanzadas[0]["id"] == "a"
    # Si quedó «corriendo» pero el proceso murió (se apagó la PC), se vuelve a intentar.
    estado = programador.leer_estado()
    estado["tandas"]["2026-12-02 09:00"] = {"estado": "corriendo", "inicio": "2026-12-02T09:05"}
    programador.guardar_estado(estado)
    assert programador.ciclo(ahora + timedelta(minutes=15), avisar=lambda *_: None, lanzar=lanzadas.append) == "lanzada"


def test_api_programador(entorno, monkeypatch):
    conectar_falso("tech")
    monkeypatch.setattr(servidor, "es_windows", lambda: False)
    cliente = TestClient(servidor.crear_app())
    datos = cliente.get("/api/programador").json()
    assert datos["config"]["modo"] == "cada" and len(datos["cuentas"]) == 3
    r = cliente.put("/api/programador", json={"activo": True, "modo": "horas",
                                               "tandas": [{"hora": "09:00", "cantidad": 2}, {"hora": "18:30"}],
                                               "todas_las_cuentas": False, "cuentas": ["youtube:UC1"]})
    assert r.status_code == 200, r.text
    datos = r.json()
    assert datos["resumen"]["videos_dia"] == 3 and datos["resumen"]["cuentas"] == 1
    assert len(datos["proximas"]) > 0
    assert cliente.put("/api/programador", json={"tandas": [{"hora": "25:00"}]}).status_code == 422
    assert cliente.get("/api/estado").json()["programador"]["activo"] is True
