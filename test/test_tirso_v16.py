import base64
import json

from tirso import perfiles, tiempos
from tirso.estudio import director, plan, voz


def test_elevenlabs_letras_a_palabras_y_numeros(tmp_path, monkeypatch):
    texto = "Mide ciento cuarenta grados."
    letras = list(texto)
    alineacion = {"characters": letras,
                  "character_start_times_seconds": [i * 0.05 for i in range(len(letras))],
                  "character_end_times_seconds": [i * 0.05 + 0.05 for i in range(len(letras))]}

    class Respuesta:
        status_code = 200
        text = ""

        def json(self):
            return {"audio_base64": base64.b64encode(b"mp3").decode(), "alignment": alineacion}

    enviados = {}

    def post(url, **kw):
        enviados.update(kw["json"], url=url)
        return Respuesta()

    import requests
    monkeypatch.setattr(requests, "post", post)
    ruta, palabras = voz.voz_elevenlabs("Mide 140 grados.", "clave", "VOZ123", tmp_path)
    assert ruta.read_bytes() == b"mp3" and "VOZ123/with-timestamps" in enviados["url"]
    assert enviados["text"] == texto  # el número se manda en palabras
    assert [p["texto"] for p in palabras] == ["Mide", "140", "grados."]
    assert palabras[1]["ini"] == 0.25 and palabras[1]["fin"] == 1.0  # "140" cubre "ciento cuarenta"


def test_estimacion_aprende_de_la_pc(tmp_path, monkeypatch):
    monkeypatch.setattr(perfiles, "CARPETA_ESTUDIO", tmp_path)
    perfil = perfiles.Perfil(id="t", nombre="T", nicho="x", motor="estudio", duracion=60)
    assert tiempos.estimar(perfil)["fuente"] == "aproximado"
    tiempos.registrar(perfil, 600, 60)
    tiempos.registrar(perfil, 300, 30)
    est = tiempos.estimar(perfil)
    assert est["fuente"] == "historial" and est["por_video"] == 600
    assert tiempos.texto(600) == "~10 min" and tiempos.texto(7200) == "~2,0 h"


def test_director_tipos_2d():
    guion = "El oro pesa 19 veces más que el agua y la plata 10. Primero, segundo y tercero. Ojo. Sígueme."
    crudo = json.dumps({"objetos": {"oro": "a gold bar", "agua": "a water drop"}, "escenas": [
        {"desde": "El oro pesa", "tipo": "barras", "datos": [{"etiqueta": "Oro", "valor": 19}, {"etiqueta": "Plata", "valor": 10},
                                                           {"etiqueta": "Inventado", "valor": 77}], "sufijo": "x"},
        {"desde": "y la plata", "tipo": "comparacion", "izquierda": "oro", "derecha": "agua", "etiquetas": ["Oro", "Agua"]},
        {"desde": "Primero, segundo", "tipo": "lista", "items": [{"texto": "Primero", "palabra": "Primero,"}, {"texto": "Segundo", "palabra": "segundo"}]},
        {"desde": "Ojo.", "tipo": "impacto", "texto": "OJO CON ESTO AHORA", "accion": "girar"},
        {"desde": "Sígueme.", "tipo": "cierre"}]})
    d = director.dirigir(guion, "oro", "ciencia", generar=lambda p: crudo, estilo="2d")
    e = d["escenas"]
    assert e[0]["tipo"] == "barras" and [x["valor"] for x in e[0]["datos"]] == [19, 10]  # el 77 no está en el guion
    assert e[1]["tipo"] == "comparacion" and e[2]["tipo"] == "lista"
    assert e[3]["texto"] == "OJO CON ESTO" and e[3]["accion"] == "girar"
    palabras = [{"texto": t, "ini": i * 0.3, "fin": i * 0.3 + 0.25} for i, t in enumerate(guion.split())]
    p = plan.armar(d, palabras, 10, {"oro": "img/oro.png", "agua": "img/agua.png"}, {"estilo": "2d"})
    assert p["escenas"][1]["izquierda"] == "img/oro.png" and p["escenas"][2]["items"][1]["en"] > p["escenas"][2]["items"][0]["en"]
    assert "2d" in director.armar_prompt(guion, "oro", "x", estilo="2d").lower()


def test_perfil_guarda_estilo_y_voz(tmp_path, monkeypatch):
    monkeypatch.setattr(perfiles, "CARPETA_CANALES", tmp_path)
    perfil = perfiles.Perfil(id="t", nombre="T", nicho="x", estilo_visual="3d", voz_proveedor="elevenlabs", voz_elevenlabs="abc")
    perfil.archivo = tmp_path / "t.toml"
    perfiles.guardar_perfil(perfil)
    otro = perfiles.cargar_perfil(tmp_path / "t.toml")
    assert (otro.estilo_visual, otro.voz_proveedor, otro.voz_elevenlabs) == ("3d", "elevenlabs", "abc")
