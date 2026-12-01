import json

from tirso.estudio import director, plan, voz

GUION = ("Hay un olor que tu cerebro reconoce. Cuando la masa pasa de unos 140 grados, empieza la magia. "
         "Se llama reacción de Maillard. Sígueme para más ciencia.")


def _palabras(texto):
    return [{"texto": t, "ini": i * 0.4, "fin": i * 0.4 + 0.35} for i, t in enumerate(texto.split())]


def test_numeros_en_palabras():
    assert voz.decir_numero("140") == "ciento cuarenta"
    assert voz.decir_numero("2,5%") == "dos coma cinco por ciento"
    assert voz.decir_numero("¿170.000?") == "¿ciento setenta mil?"
    assert voz.decir_numero("2.5", "en") == "two point five"
    assert voz.decir_numero("hola") == "hola"


def test_alinear_numeros_y_h_muda():
    tokens, dichos = voz.texto_para_voz("Hay química a 140 grados.")
    oidas = [("Ay", 0.0, 0.2), ("química", 0.2, 0.6), ("a", 0.6, 0.7), ("140", 0.7, 1.3), ("grados.", 1.3, 1.7)]
    resultado = voz.alinear(tokens, dichos, oidas)
    assert [r["texto"] for r in resultado] == tokens
    assert resultado[0]["ini"] == 0.0 and resultado[3]["ini"] == 0.7 and resultado[3]["fin"] == 1.3


def test_director_valida_y_corrige():
    crudo = json.dumps({
        "objetos": {"Pan Dorado": "a golden bread loaf", "cafe": "a cup of coffee"},
        "escenas": [
            {"desde": "Hay un olor", "tipo": "objeto", "grafico": "cerebro", "fondo": "neon"},
            {"desde": "Cuando la masa", "objeto": "pandorado", "numero": {"valor": 140, "sufijo": "°C"}},
            {"desde": "Se llama", "objeto": "pandorado", "numero": {"valor": 999}, "fondo": "inventado",
             "etiqueta": "Reacción de Maillard", "etiqueta_palabra": "Maillard."},
            {"desde": "Sígueme", "tipo": "iconos", "iconos": [{"objeto": "cafe", "palabra": "ciencia."}]},
        ]})
    plan_d = director.dirigir(GUION, "pan", "cocina", generar=lambda p: "```json\n" + crudo + "\n```")
    escenas = plan_d["escenas"]
    assert "pandorado" in plan_d["objetos"]
    assert escenas[1]["numero"]["valor"] == 140
    assert "numero" not in escenas[2] and escenas[2]["fondo"] == "calida"  # 999 no está en el guion
    assert escenas[3]["tipo"] == "objeto" and escenas[3]["objeto"] == "cafe"  # un solo ícono → objeto
    assert escenas[-1]["tipo"] == "cierre"


def test_director_respaldo_si_la_ia_falla():
    resultado = director.dirigir(GUION, "pan", "cocina", generar=lambda p: "no sé")
    assert resultado["escenas"][-1]["tipo"] == "cierre" and resultado["escenas"][0]["tipo"] == "texto"


def test_plan_tiempos_y_sonidos():
    palabras = _palabras(GUION)
    d = {"objetos": {"pan": "x"}, "escenas": [
        {"desde": "Hay un olor", "grafico": "cerebro"},
        {"desde": "Cuando la masa", "objeto": "pan", "numero": {"valor": 140}},
        {"desde": "Se llama", "tipo": "iconos", "iconos": [{"objeto": "pan", "palabra": "Maillard."}, {"objeto": "falta", "palabra": "x"}]},
        {"desde": "", "tipo": "cierre", "ultima_frase": True}]}
    p = plan.armar(d, palabras, 9.0, {"pan": "img/pan.png"})
    ini = [e["ini"] for e in p["escenas"]]
    assert ini[0] == 0 and ini == sorted(ini) and p["escenas"][-1]["fin"] == 9.0
    assert p["escenas"][1]["objeto"] == "img/pan.png"
    assert len(p["escenas"][2]["iconos"]) == 1
    assert p["escenas"][-1]["tipo"] == "cierre" and palabras[[w["texto"] for w in palabras].index("Sígueme")]["ini"] - 0.12 == p["escenas"][-1]["ini"]
    archivos = {s["archivo"] for s in p["sonidos"]}
    assert {"sfx/whoosh.mp3", "sfx/tic.mp3", "sfx/pop.mp3"} <= archivos


def test_logo_por_tema(tmp_path, monkeypatch):
    from tirso import perfiles

    monkeypatch.setattr(perfiles, "CARPETA_LOGOS", tmp_path)
    (tmp_path / "hd.png").write_bytes(b"png")
    perfil = perfiles.Perfil(id="x", nombre="X", nicho="cocina", logo="hd.png", logo_palabras=["pastel", "repostería"])
    assert perfil.logo_para("Cómo hacer un PASTEL de chocolate")
    assert perfil.logo_para("Secretos de la reposteria francesa")
    assert perfil.logo_para("Por qué el cielo es azul") is None
    perfil.logo_palabras = []
    assert perfil.logo_para("Cualquier tema")


def test_pollinations_espera_el_limite_gratis(monkeypatch):
    from tirso.estudio import imagenes

    class R:
        def __init__(self, codigo, texto="", tipo="text/plain", contenido=b""):
            self.status_code, self.text, self.headers, self.content = codigo, texto, {"content-type": tipo}, contenido

    respuestas = iter([R(402, '{"error":{"code":"FREE_LIMIT","message":"Free limit reached: 1 image every 45 seconds per IP. Retry after 14s"}}'),
                       R(200, tipo="image/jpeg", contenido=b"img")])
    esperas = []
    monkeypatch.setattr(imagenes.requests, "get", lambda *a, **k: next(respuestas))
    monkeypatch.setattr(imagenes.time, "sleep", esperas.append)
    assert imagenes._pollinations("una manzana", {}, 1) == b"img"
    assert esperas == [16]
