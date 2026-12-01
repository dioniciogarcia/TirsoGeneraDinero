import json

from tirso import perfiles
from tirso.viral import estadisticas, fuentes, guion_viral, ia, ideas


def _perfil(**extra):
    return perfiles.Perfil(id="t", nombre="Canal", nicho="ciencia curiosa", duracion=30, **extra)


def _ia_falsa(prompt: str) -> str:
    if "10 ganchos" in prompt:
        return json.dumps({"ganchos": [
            {"texto": "Hola, hoy te cuento algo sobre el pan", "puntaje": 9},
            {"texto": "Tu pan esconde 540 olores distintos", "puntaje": 8}]})
    if "editor exigente" in prompt:
        return json.dumps({"puntajes": {"gancho": 6, "ritmo": 6, "novedad": 6, "claridad": 7, "final": 6},
                           "cambios": ["Sube la apuesta en la segunda frase"]})
    if "verificador" in prompt:
        return json.dumps({"afirmaciones": [
            {"texto": "Tu pan esconde 540 olores distintos", "estado": "ok", "fuente": "F1"},
            {"texto": "Los romanos inventaron el pan", "estado": "falso", "fuente": "F1", "correccion": "quitarlo"}]})
    if "títulos" in prompt:
        return json.dumps({"titulos": ["El olor secreto del pan", "Por qué el pan huele así"]})
    if "Corrige este guion" in prompt:
        return "Tu pan esconde 540 olores distintos. " + "dato " * 75
    if "Propón" in prompt:
        return json.dumps({"ideas": [
            {"tema": "El planeta donde llueve vidrio", "gancho": "En este planeta llueve vidrio a 7.000 km/h",
             "puntajes": {"sorpresa": 9, "curiosidad": 9, "compartir": 8, "visual": 9, "verificable": 8}},
            {"tema": "Por qué el cielo es azul", "gancho": "El cielo no es azul",
             "puntajes": {"sorpresa": 3, "curiosidad": 4, "compartir": 3, "visual": 6, "verificable": 9}}]})
    return "Tu pan esconde 540 olores distintos. Los romanos inventaron el pan. " + "dato " * 70


def test_guion_viral_completo(monkeypatch):
    ia.usar(_ia_falsa)
    monkeypatch.setattr(fuentes, "wikipedia_buscar", lambda q, l="es", n=3: [{"titulo": "Pan"}])
    monkeypatch.setattr(fuentes, "wikipedia_texto", lambda t, l="es", m=5000: {
        "titulo": "Pan", "url": f"https://{l}.wikipedia.org/wiki/Pan", "texto": "El pan tiene 540 compuestos aromáticos."})
    try:
        r = guion_viral.crear(_perfil(), "Por qué el pan huele tan bien", avisar=lambda *_: None)
    finally:
        ia.usar(None)
    assert r["gancho"] == "Tu pan esconde 540 olores distintos"  # el "Hola" se penaliza
    assert "romanos" not in r["guion"]  # la afirmación falsa se corrigió
    assert r["verificacion"]["problemas"] == 1 and r["titulos"][0] == "El olor secreto del pan"
    assert r["fuentes"][0]["url"].startswith("https://es.wikipedia.org")


def test_ideas_puntuadas_y_sin_repetir(monkeypatch):
    ia.usar(_ia_falsa)
    for nombre in ("tendencias_google", "wikipedia_mas_leidos", "reddit"):
        monkeypatch.setattr(fuentes, nombre, lambda *a, **k: [{"fuente": "X", "titulo": "algo", "peso": 1}])
    monkeypatch.setattr(fuentes, "youtube_fuera_de_serie", lambda *a, **k: [])
    try:
        lista = ideas.buscar(_perfil(), 5, usados=["Por qué el cielo es azul"], avisar=lambda *_: None)
    finally:
        ia.usar(None)
    assert [i["tema"] for i in lista] == ["El planeta donde llueve vidrio"]
    assert lista[0]["puntaje"] > 8


def test_fuente_caida_no_rompe(monkeypatch):
    def caida(*a, **k):
        raise RuntimeError("sin internet")
    monkeypatch.setattr(fuentes, "tendencias_google", caida)
    monkeypatch.setattr(fuentes, "wikipedia_mas_leidos", lambda *a, **k: [])
    monkeypatch.setattr(fuentes, "reddit", lambda *a, **k: [])
    assert ideas.recolectar(_perfil(), "", avisar=lambda *_: None) == []


def test_estadisticas_de_publicados(tmp_path, monkeypatch):
    monkeypatch.setattr(perfiles, "CARPETA_IDEAS", tmp_path / "ideas")
    monkeypatch.setattr(perfiles, "CARPETA_SALIDA", tmp_path / "salida")
    perfil = _perfil()
    carpeta = perfil.carpeta_salida / "2026-12-01_x"
    carpeta.mkdir(parents=True)
    (carpeta / "info.json").write_text(json.dumps({"tema": "T", "titulo": "Título", "link": "https://youtube.com/shorts/abcdefghijk"}))
    monkeypatch.setattr(fuentes, "youtube_estadisticas", lambda clave, ids: {"abcdefghijk": {"vistas": 1200, "likes": 50, "comentarios": 3}})
    estadisticas.actualizar([perfil], "clave")
    assert estadisticas.mejores("t")[0]["vistas"] == 1200
    assert fuentes.id_de_youtube("https://www.youtube.com/watch?v=abcdefghijk&t=3") == "abcdefghijk"


def test_groq_gpt_oss_no_se_corta():
    from app.services import llm

    assert llm._extra_chat_options("groq", "openai/gpt-oss-120b") == {"reasoning_effort": "low", "max_completion_tokens": 16384}
    assert llm._extra_chat_options("openai", "gpt-4o-mini") == {}
