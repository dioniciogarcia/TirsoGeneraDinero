"""Pruebas del motor masivo (Claude dirige, el programa anima) sin gastar Claude ni dibujar."""

import copy
import json
import re
import shutil
from pathlib import Path
from types import SimpleNamespace

import pytest

from tirso import claude, generar, perfiles
from tirso.claude import director, masivo

PLANTILLA = director.PLANTILLA
EJEMPLO = PLANTILLA / "ejemplos" / "masivo" / "produccion.json"
LIM = director.limites(60, modo="masivo")


def ejemplo() -> dict:
    return json.loads(EJEMPLO.read_text(encoding="utf-8"))


def test_el_ejemplo_masivo_cumple_el_contrato():
    assert director.validar(ejemplo(), LIM) == []


def test_el_catalogo_coincide_con_el_motor():
    escenas = (PLANTILLA / "src" / "masivo" / "Escenas.jsx").read_text(encoding="utf-8")
    bloque = escenas[escenas.index("export const ESCENAS"):]
    assert set(re.findall(r"(\w+):", bloque)) == director.ESCENAS
    video = (PLANTILLA / "src" / "masivo" / "VideoMasivo.jsx").read_text(encoding="utf-8")
    camaras = video[video.index("const CAMARAS"):video.index("const camara")]
    assert set(re.findall(r"^\s+(\w+): \(u\)", camaras, re.M)) == director.CAMARAS
    sonidos = video[video.index("const SONIDOS"):video.index("const CAMARAS")]
    assert set(re.findall(r"(\w+): \d", sonidos)) == director.SONIDOS
    for efecto in director.EFECTOS - {"destello", "temblor"}:
        assert f"'{efecto}'" in video
    catalogo = (PLANTILLA / "director" / "CATALOGO.md").read_text(encoding="utf-8")
    for nombre in director.ESCENAS | director.CAMARAS | director.TRANSICIONES:
        assert f"`{nombre}`" in catalogo
    for sonido in director.SONIDOS:
        assert (PLANTILLA / "public" / f"{sonido}.mp3").is_file()
    lista = json.loads((PLANTILLA / "src" / "masivo" / "emojis.json").read_text(encoding="utf-8"))
    assert len(lista) > 3000 and all((claude.EMOJI_SVG / f"{c}.svg").is_file() for c in ("1f50b", "1f525", "26a0", "1f4f1"))
    # todos los emojis del ejemplo tienen su dibujo vectorial
    usados = set(re.findall(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]", EJEMPLO.read_text(encoding="utf-8")))
    faltan = [e for e in usados if format(ord(e), "x") not in set(lista)]
    assert not faltan, faltan


def test_borrar_carpeta_no_borra_los_emojis(tmp_path):
    carpeta = tmp_path / "video"
    proyecto = carpeta / "claude"
    (proyecto / "public").mkdir(parents=True)
    modulos = tmp_path / "modulos"
    modulos.mkdir()
    (modulos / "x.js").write_text("x")
    claude.enlazar_modulos(proyecto, modulos)
    assert (proyecto / "public" / "emoji" / "svg" / "1f50b.svg").is_file()
    generar.borrar_carpeta(carpeta)
    assert not carpeta.exists() and (modulos / "x.js").is_file() and (claude.EMOJI_SVG / "1f50b.svg").is_file()


def test_validar_masivo_detecta_errores():
    datos = ejemplo()
    datos["shots"][2]["escena"] = "dragon"
    datos["shots"][3]["camara"] = "volar"
    datos["shots"][4]["efectos"] = ["arcoiris"]
    datos["shots"][5]["parametros"] = {}
    datos["shots"][5]["escena"] = "dato"
    datos["shots"][-1]["escena"] = "objeto"
    for k in (8, 9, 10):
        datos["shots"][k]["escena"] = "pantalla"
    texto = "\n".join(director.validar(datos, LIM))
    assert "dragon" in texto and "volar" in texto and "arcoiris" in texto
    assert "«valor»" in texto and "cierre" in texto and "3 planos seguidos" in texto


def test_validar_masivo_pide_variedad():
    datos = ejemplo()
    for k, p in enumerate(datos["shots"][:-1]):
        p["escena"] = ["objeto", "pregunta"][k % 2]
        p["parametros"] = {"emoji": "📱", "texto": "x"}
    assert any("escenas distintas" in p for p in director.validar(datos, LIM))


def test_plan_masivo_para_el_motor():
    datos = ejemplo()
    plan = director.plan_masivo(datos)
    assert len(plan["planos"]) == len(datos["shots"])
    primero = plan["planos"][0]
    assert primero["escena"] == "pregunta" and primero["p"]["emoji"] == "📱" and primero["camara"] == "empuje"
    s13 = next(p for p in plan["planos"] if p["id"] == "S13")
    assert s13["ini"] < plan["miniatura"]["segundo"] < s13["fin"] and plan["miniatura"]["texto"] == "¿SE DAÑA?"
    assert plan["cierre_seguir"] == pytest.approx(plan["planos"][-1]["ini"] + 0.3)
    malo = copy.deepcopy(datos)
    malo["shots"][0]["escena"] = "inventada"
    malo["shots"][0]["efectos"] = ["x", "particulas"]
    p0 = director.plan_masivo(malo)["planos"][0]
    assert p0["escena"] == "pregunta" and p0["efectos"] == ["particulas"]
    assert "calor" in masivo.claves_de(plan)


@pytest.fixture
def aprendizaje(tmp_path, monkeypatch):
    monkeypatch.setattr(perfiles, "CARPETA_DATOS", tmp_path / "datos")


def test_hacer_video_masivo_sin_dibujar(tmp_path, monkeypatch, aprendizaje):
    from tirso.estudio import voz

    perfil = SimpleNamespace(nombre="Canal", nicho="tecnología", idioma="es", velocidad_voz=1.0, instrucciones_guion="",
                             duracion=60, voz_proveedor="edge", voz="es-MX", voz_elevenlabs="", logo_para=lambda tema: None)
    carpeta = tmp_path / "video"
    carpeta.mkdir()
    llamadas = []

    def dirigir_falso(perfil, tema, proyecto, duracion, guion_fijo="", avisar=print, config=None, modo="premium"):
        llamadas.append(modo)
        (proyecto / "produccion").mkdir(exist_ok=True)
        shutil.copy(EJEMPLO, proyecto / "produccion" / "produccion.json")
        return ejemplo()

    def voz_falsa(guion, nombre, velocidad, publico, idioma):
        palabras, t = [], 0.2
        for w in guion.split():
            palabras.append({"texto": w, "ini": round(t, 2), "fin": round(t + 0.3, 2)})
            t += 0.38
        (publico / "voz.mp3").write_bytes(b"x")
        return publico / "voz.mp3", palabras

    def render_falso(proyecto, salida, duracion, avisar=print):
        salida.write_bytes(b"video")
        return salida

    monkeypatch.setattr(claude, "disponible", lambda: (True, ""))
    monkeypatch.setattr(director, "dirigir", dirigir_falso)
    monkeypatch.setattr(voz, "voz_automatica", voz_falsa)
    monkeypatch.setattr(claude, "renderizar", render_falso)
    monkeypatch.setattr(claude, "normalizar_volumen", lambda crudo, salida: shutil.copy(crudo, salida) and salida)
    monkeypatch.setattr(claude, "renderizar_miniatura", lambda proyecto, salida: None)
    monkeypatch.setattr(claude, "enlazar_modulos", lambda *a: None)
    salida = masivo.hacer_video(perfil, "celular", "", carpeta, avisar=lambda *_: None)
    assert salida.read_bytes() == b"video" and llamadas == ["masivo"]
    plan = json.loads((carpeta / "claude" / "src" / "plan.json").read_text(encoding="utf-8"))
    duracion = json.loads((carpeta / "claude" / "src" / "datos.json").read_text())["duracion"]
    assert plan["planos"][-1]["fin"] == pytest.approx(duracion, abs=0.02)
    assert "VideoMasivo" in (carpeta / "claude" / "src" / "Video.jsx").read_text()
    assert (carpeta / "publicacion.txt").is_file() and (carpeta / "produccion" / "produccion_sincronizada.json").is_file()
    assert json.loads((carpeta / "calidad.json").read_text())["motor"] == "masivo"
    # la segunda vez (trabajo en cadena) no vuelve a llamar al director
    assert masivo.plan_listo(carpeta / "claude", perfil) is not None


def test_cadena_dirige_el_siguiente_mientras_dibuja(tmp_path, monkeypatch):
    perfil = SimpleNamespace(id="c", nombre="Canal", motor="masivo", modo_voz="ia", carpeta_salida=tmp_path / "salida",
                             duracion=60)
    orden = []
    monkeypatch.setattr(generar, "leer_historial", lambda p: {})
    monkeypatch.setattr(masivo, "dirigir", lambda perfil, tema, carpeta, **k: orden.append(("dirige", tema, carpeta.name)))

    def terminar(perfil, carpeta, tema, guion, audio, azar):
        orden.append(("dibuja", tema, carpeta.name))
        return carpeta / "video.mp4"

    monkeypatch.setattr(generar, "terminar_video", terminar)
    monkeypatch.setattr(generar, "duracion_de", lambda *a: 60)
    from tirso import tiempos

    monkeypatch.setattr(tiempos, "registrar", lambda *a, **k: None)
    monkeypatch.setattr(tiempos, "estimar", lambda p: {"por_video": 600})
    monkeypatch.setattr(generar, "temas_pendientes", lambda p, h: ["uno", "dos", "tres"])
    hechos = generar.generar_para_canal(perfil, 3)
    assert len(hechos) == 3
    dirigidos = {t: c for (a, t, c) in orden if a == "dirige"}
    dibujados = {t: c for (a, t, c) in orden if a == "dibuja"}
    assert set(dirigidos) == {"dos", "tres"}  # el primero lo dirige terminar_video; los demás, adelantados
    assert dirigidos["dos"] == dibujados["dos"] and dirigidos["tres"] == dibujados["tres"]
    assert orden.index(("dirige", "dos", dirigidos["dos"])) < orden.index(("dibuja", "dos", dibujados["dos"]))


def test_motor_masivo_en_el_panel_y_los_canales():
    assert "masivo" in perfiles.MOTORES
    app = (Path(generar.__file__).parent / "panel" / "static" / "app.js").read_text(encoding="utf-8")
    assert 'data-valor="masivo"' in app


def test_textos_por_red_con_director(tmp_path):
    carpeta = tmp_path / "video"
    (carpeta / "produccion").mkdir(parents=True)
    shutil.copy(EJEMPLO, carpeta / "produccion" / "produccion.json")
    (carpeta / "titulo.txt").write_text("¿Se daña tu celular si lo cargas toda la noche? 🔋", encoding="utf-8")
    pub = generar.textos_por_red(carpeta, ["#MiCanal"])
    assert len(pub["titulos"]) == 5 and pub["titulos"][0].startswith("¿Se daña")
    assert set(pub["redes"]) == {"youtube", "tiktok", "instagram", "facebook"}
    tiktok = pub["redes"]["tiktok"]
    assert tiktok["hashtags"].startswith("#MiCanal") and "#tips" in tiktok["hashtags"]
    assert tiktok["completo"].startswith("El enemigo de tu batería") and tiktok["completo"].endswith(tiktok["hashtags"])
    assert "#Shorts" in pub["redes"]["youtube"]["hashtags"] and "#Shorts" not in tiktok["hashtags"]
    assert pub["comentario"].startswith("¿Tú dónde")


def test_textos_por_red_sin_director(tmp_path):
    (tmp_path / "titulo.txt").write_text("Título", encoding="utf-8")
    (tmp_path / "descripcion.txt").write_text("Una descripción.\n\n#uno #dos", encoding="utf-8")
    pub = generar.textos_por_red(tmp_path, [])
    assert pub["titulos"] == ["Título"] and pub["comentario"] == ""
    for red, datos in pub["redes"].items():
        assert datos["descripcion"] == "Una descripción." and datos["hashtags"].startswith("#uno #dos")


def test_instagram_maximo_5_hashtags(tmp_path):
    (tmp_path / "titulo.txt").write_text("T", encoding="utf-8")
    (tmp_path / "descripcion.txt").write_text("D\n\n" + " ".join(f"#tag{i}" for i in range(12)), encoding="utf-8")
    pub = generar.textos_por_red(tmp_path, ["#Fijo1", "#Fijo2"])
    ig = pub["redes"]["instagram"]["hashtags"].split()
    assert len(ig) == 5 and ig[:2] == ["#Fijo1", "#Fijo2"]
    assert pub["redes"]["instagram"]["completo"].count("#") == 5
    yt = pub["redes"]["youtube"]["hashtags"].split()
    assert len(yt) <= 15 and yt[-1] == "#Shorts"
