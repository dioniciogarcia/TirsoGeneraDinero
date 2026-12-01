"""Pruebas de Claude Director 2.0 sin gastar Claude (se usa un `claude` falso)."""

import json
import os
import stat
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest

from tirso import claude, generar, perfiles
from tirso.claude import cli, director

EJEMPLO = director.PLANTILLA / "ejemplos" / "tierra"
PERFIL = SimpleNamespace(nombre="Canal", nicho="ciencia", idioma="es", velocidad_voz=1.0, instrucciones_guion="",
                         duracion=60)

# Claude falso: en la primera llamada entrega un plan con puntaje bajo; al corregir, el plan bueno.
FALSO = r'''#!{python}
import json, shutil, sys
from pathlib import Path
args = sys.argv[1:]
entrada = sys.stdin.read()
open(sys.argv[0] + ".args", "a").write(json.dumps(args) + "\n")
contador = Path(sys.argv[0] + ".n")
n = int(contador.read_text()) + 1 if contador.exists() else 1
contador.write_text(str(n))
ejemplo = Path({ejemplo!r})
Path("produccion").mkdir(exist_ok=True)
datos = json.loads((ejemplo / "produccion.json").read_text(encoding="utf-8"))
if n == 1 and {malo}:
    datos["evaluation"]["scores"]["gancho"] = 3
(Path("produccion") / "produccion.json").write_text(json.dumps(datos, ensure_ascii=False), encoding="utf-8")
shutil.copy(ejemplo / "produccion.txt", Path("produccion") / "produccion.txt")
print(json.dumps({{"type": "result", "subtype": "success", "is_error": False, "result": "92/100, 28 planos", "session_id": "s", "num_turns": 2}}))
'''


def crear_falso(tmp_path, malo=True):
    if os.name == "nt":
        pytest.skip("el claude falso usa un script con shebang")
    ruta = tmp_path / "claude_falso"
    ruta.write_text(FALSO.format(python=sys.executable, ejemplo=str(EJEMPLO), malo=malo), encoding="utf-8")
    ruta.chmod(ruta.stat().st_mode | stat.S_IEXEC)
    return str(ruta)


@pytest.fixture
def aprendizaje(tmp_path, monkeypatch):
    monkeypatch.setattr(perfiles, "CARPETA_DATOS", tmp_path / "datos")
    return tmp_path / "datos" / "claude"


def ejemplo() -> dict:
    return json.loads((EJEMPLO / "produccion.json").read_text(encoding="utf-8"))


def test_el_ejemplo_de_referencia_cumple_el_contrato():
    assert director.validar(ejemplo(), director.limites(60)) == []


def test_limites_de_un_minuto():
    lim = director.limites(60)
    assert 140 <= lim["min_palabras"] < lim["objetivo"] < lim["max_palabras"] <= 190
    assert lim["min_planos"] >= 27 and lim["max_planos"] >= 40


def test_validar_detecta_guion_largo_huecos_y_puntaje_bajo():
    datos = ejemplo()
    datos["script"] = datos["script"] + " " + datos["script"]  # un guion de 2 minutos
    datos["shots"][3]["start_time"] += 0.8
    datos["shots"][5]["lighting"] = "igual"
    datos["evaluation"]["scores"]["gancho"] = 2
    datos["sources"] = []
    texto = "\n".join(director.validar(datos, director.limites(60)))
    assert "palabras" in texto and "contiguos" in texto and "lighting" in texto
    assert "≥ 90" in texto and "fuentes" in texto and "narration" in texto


def test_validar_respeta_guion_fijo():
    datos = ejemplo()
    assert director.validar(datos, director.limites(60), guion_fijo=datos["script"]) == []
    assert any("guion_fijo" in p for p in director.validar(datos, director.limites(60), guion_fijo="Otro texto distinto."))


def test_sincronizar_con_la_voz_real():
    datos = ejemplo()
    palabras, t = [], 0.3
    for w in datos["script"].split():  # voz un 15 % más lenta que el plan
        palabras.append({"texto": w, "ini": round(t, 2), "fin": round(t + 0.3, 2)})
        t += 0.42
    duracion = palabras[-1]["fin"] + 1.6
    planos = director.sincronizar(datos["shots"], palabras, duracion)
    assert len(planos) == len(datos["shots"]) and planos[0]["start_time"] == 0
    assert planos[-1]["end_time"] == round(duracion, 2)
    for a, b in zip(planos, planos[1:]):
        assert a["end_time"] == b["start_time"] and b["end_time"] > b["start_time"]
    # el plano «Pero tú no.» empieza justo antes de que suene «Pero»
    plano = next(p for p in planos if p["narration"] == "Pero tú no.")
    i = next(k for k, p in enumerate(palabras) if p["texto"] == "Pero")
    assert abs(plano["start_time"] - (palabras[i]["ini"] - 0.12)) < 0.05


def test_dirigir_corrige_hasta_cumplir(tmp_path, aprendizaje):
    falso = crear_falso(tmp_path)
    proyecto = tmp_path / "video" / "claude"
    claude.copiar_plantilla(proyecto)
    avisos = []
    datos = director.dirigir(PERFIL, "La Tierra deja de girar", proyecto, 60, avisar=avisos.append,
                             config={"modelo": "", "cli": falso})
    assert len(datos["shots"]) == 28
    llamadas = [json.loads(x) for x in Path(falso + ".args").read_text().splitlines()]
    assert len(llamadas) == 2 and "--resume" in llamadas[1]  # se le devolvió la lista de problemas
    herramientas = llamadas[0][llamadas[0].index("--tools") + 1]
    assert "WebSearch" in herramientas and "Bash" not in herramientas
    contrato = (proyecto / "director" / "CONTRATO.md").read_text(encoding="utf-8")
    assert "{min_palabras}" not in contrato and str(director.limites(60)["max_palabras"]) in contrato
    assert json.loads((proyecto / "produccion" / "validacion.json").read_text())["ok"]


def test_dirigir_falla_con_mensaje_claro(tmp_path, aprendizaje, monkeypatch):
    falso = crear_falso(tmp_path)
    monkeypatch.setattr(director, "INTENTOS", 1)
    proyecto = tmp_path / "claude"
    claude.copiar_plantilla(proyecto)
    with pytest.raises(cli.ErrorClaude, match="director"):
        director.dirigir(PERFIL, "t", proyecto, 60, avisar=lambda *_: None, config={"cli": falso})


def test_entregables_y_paquete(tmp_path, aprendizaje):
    carpeta = tmp_path / "video"
    proyecto = carpeta / "claude"
    (proyecto / "produccion").mkdir(parents=True)
    (proyecto / "produccion" / "produccion.json").write_text(json.dumps(ejemplo(), ensure_ascii=False), encoding="utf-8")
    (proyecto / "produccion" / "produccion.txt").write_text("x", encoding="utf-8")
    director.entregables(proyecto, carpeta, {"rondas_revision": 1, "tramos_quietos": [], "duracion_real_s": 62.0},
                         {"tirso": "1.8.0"})
    publicacion = (carpeta / "publicacion.txt").read_text(encoding="utf-8")
    assert "TIKTOK" in publicacion and "COMENTARIO FIJADO" in publicacion and "https://" in publicacion
    calidad = json.loads((carpeta / "calidad.json").read_text())
    assert calidad["prompt"]["total"] >= 90 and calidad["planos"] == 28
    guion, textos = director.leer_paquete(carpeta)
    assert guion.startswith("¿Qué pasaría") and textos["titulo"] and textos["descripcion"]
    investigacion = generar.leer_investigacion(carpeta)
    assert len(investigacion["titulos"]) == 5 and investigacion["fuentes"][0]["url"].startswith("http")
    assert "video" in (aprendizaje / "registro.jsonl").read_text(encoding="utf-8")
    # marcar como referencia: el siguiente director la recibe
    director.marcar_referencia(carpeta)
    nuevo = tmp_path / "otro" / "claude"
    nuevo.mkdir(parents=True)
    director.preparar(nuevo, PERFIL, "t", director.limites(60))
    assert (nuevo / "director" / "referencias" / "video" / "produccion.json").is_file()
    assert (nuevo / "director" / "registro_reciente.json").is_file()


def test_tramos_quietos(tmp_path):
    from PIL import Image

    def foto(nombre, color):
        ruta = tmp_path / nombre
        Image.new("RGB", (40, 60), color).save(ruta)
        return str(ruta)

    fotos = [{"segundo": 0.6, "archivo": foto("a.png", "red")}, {"segundo": 1.0, "archivo": foto("b.png", "red")},
             {"segundo": 2.6, "archivo": foto("c.png", "red")}, {"segundo": 3.0, "archivo": foto("d.png", "blue")}]
    principales, pares = claude.separar_fotos(fotos, 5.0)
    assert [f["segundo"] for f in principales] == [0.6, 2.6] or len(pares) == 2
    quietos = claude.tramos_quietos([(fotos[0], fotos[1]), (fotos[2], fotos[3])])
    assert len(quietos) == 1 and quietos[0]["desde"] == 0.6
    assert "diapositiva" in claude.prompt_revision([], 1, quietos, con_plan=True)


def test_terminar_video_usa_los_textos_del_director(tmp_path, monkeypatch):
    carpeta = tmp_path / "video"
    (carpeta / "produccion").mkdir(parents=True)
    (carpeta / "produccion" / "produccion.json").write_text(json.dumps(ejemplo(), ensure_ascii=False), encoding="utf-8")
    render = carpeta / "render.mp4"
    render.write_bytes(b"x")
    monkeypatch.setattr(claude, "ajustes", lambda: {"director": True, "respaldo": True, "modelo": "", "cli": "", "revisiones": 0})
    monkeypatch.setattr(generar, "escribir_guion", lambda *a, **k: pytest.fail("no debe escribir guion con Groq"))
    monkeypatch.setattr(generar, "generar_textos", lambda *a, **k: pytest.fail("no debe pedir textos a Groq"))
    monkeypatch.setattr(generar, "registrar", lambda *a, **k: None)
    monkeypatch.setattr(generar, "guardar_en_tirsodrive", lambda *a, **k: None)
    perfil = SimpleNamespace(motor="claude", id="c", nombre="Canal", hashtags_fijos=[], firma="", idioma="es")
    monkeypatch.setattr(generar, "video_con_claude", lambda *a, **k: render)
    generar.terminar_video(perfil, carpeta, "tema", "", "", None)
    assert (carpeta / "titulo.txt").read_text(encoding="utf-8") == ejemplo()["publishing_metadata"]["titles"][0]
    assert (carpeta / "guion.txt").read_text(encoding="utf-8").startswith("¿Qué pasaría")
