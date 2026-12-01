"""Pruebas de la capa TirsoGeneraDinero (sin red ni generación real)."""

import json
import random
import tomllib
from pathlib import Path

import pytest

from tirso import configurar, generar, perfiles


def _perfil(tmp_path, monkeypatch, texto_extra="", modo="tts"):
    canales = tmp_path / "canales"
    temas = tmp_path / "temas"
    canales.mkdir()
    temas.mkdir()
    monkeypatch.setattr(perfiles, "CARPETA_CANALES", canales)
    monkeypatch.setattr(perfiles, "CARPETA_TEMAS", temas)
    monkeypatch.setattr(perfiles, "CARPETA_MUSICA", tmp_path / "musica")
    monkeypatch.setattr(perfiles, "CARPETA_SALIDA", tmp_path / "salida")
    monkeypatch.setattr(generar, "RAIZ_PROYECTO", tmp_path)
    (canales / "prueba.toml").write_text(
        f'[canal]\nnombre = "Prueba"\nnicho = "ciencia"\n'
        f'[voz]\nmodo = "{modo}"\n{texto_extra}',
        encoding="utf-8",
    )
    (temas / "prueba.txt").write_text(
        "# comentario\nPor qué el cielo es azul\nPor que el cielo es azul?\n"
        "El origen del café\n\nCómo vuelan los aviones\n",
        encoding="utf-8",
    )
    return perfiles.buscar_perfil("prueba")


def test_perfiles_incluidos_son_validos():
    for archivo in sorted(perfiles.CARPETA_CANALES.glob("*.toml")):
        perfil = perfiles.cargar_perfil(archivo)
        assert perfil.archivo_temas.is_file(), f"falta la lista de temas de {archivo.name}"
        args = generar.construir_argumentos(perfil, "tema de prueba")
        assert "--video-subject" in args


def test_perfil_invalido_da_mensaje_claro(tmp_path):
    archivo = tmp_path / "malo.toml"
    archivo.write_text('[canal]\nnicho = "x"\n[voz]\nmodo = "robot"\n', encoding="utf-8")
    with pytest.raises(perfiles.PerfilInvalido, match="modo"):
        perfiles.cargar_perfil(archivo)


def test_temas_sin_repetidos_ni_parecidos(tmp_path, monkeypatch):
    perfil = _perfil(tmp_path, monkeypatch)
    historial = {"temas_usados": ["El origen del cafe"], "videos": []}
    assert generar.temas_pendientes(perfil, historial) == [
        "Por qué el cielo es azul",
        "Cómo vuelan los aviones",
    ]


def test_argumentos_tts_y_grabacion(tmp_path, monkeypatch):
    perfil = _perfil(tmp_path, monkeypatch,
                     '[subtitulos]\nactivados = true\ntamano = 70\nposicion = "center"\n')
    args = generar.construir_argumentos(perfil, "Tema", musica="/m/a.mp3")
    assert args[args.index("--voice-name") + 1] == perfil.voz
    assert args[args.index("--bgm-file") + 1] == "/m/a.mp3"
    assert "--subtitle-enabled" in args
    assert args[args.index("--font-size") + 1] == "70"

    con_voz = generar.construir_argumentos(perfil, "Tema", guion="Hola", audio="voz.m4a")
    assert "--voice-name" not in con_voz
    assert con_voz[con_voz.index("--custom-audio-file") + 1] == "voz.m4a"
    assert con_voz[con_voz.index("--bgm-type") + 1] == "none"

    solo = generar.construir_argumentos(perfil, "Tema", solo_guion=True)
    assert solo[solo.index("--stop-at") + 1] == "script"


def test_argumentos_son_aceptados_por_cli(tmp_path, monkeypatch):
    """Los argumentos que arma Tirso deben pasar el validador real de cli.py."""
    cli = pytest.importorskip("cli")
    perfil = _perfil(tmp_path, monkeypatch, '[subtitulos]\nmodo = "word_by_word"\n'
                     'animacion = "pop_spring"\nfuente = "BeVietnamPro-Bold.ttf"\n')
    for args in (
        generar.construir_argumentos(perfil, "Tema"),
        generar.construir_argumentos(perfil, "Tema", guion="Hola", audio="voz.m4a"),
        generar.construir_argumentos(perfil, "Tema", solo_guion=True),
    ):
        cli.parse_args(args)


def test_flujo_completo_tts_simulado(tmp_path, monkeypatch):
    perfil = _perfil(tmp_path, monkeypatch, '[publicacion]\nhashtags_fijos = ["ciencia"]\n'
                     'firma = "Sígueme"\n')
    video_falso = tmp_path / "render.mp4"
    video_falso.write_bytes(b"mp4")
    llamadas = []

    def mpt_falso(args):
        llamadas.append(args)
        return {"videos": [str(video_falso)], "script": "Guion generado"}

    monkeypatch.setattr(generar, "ejecutar_mpt", mpt_falso)
    monkeypatch.setattr(generar, "escribir_guion", lambda p, t, *a: "Guion generado")
    monkeypatch.setattr(generar, "generar_textos", lambda t, g, i: {
        "titulo": "Título", "descripcion": "Desc", "hashtags": ["#shorts", "#Ciencia"]})

    hechos = generar.generar_para_canal(perfil, 2, azar=random.Random(1))
    assert len(hechos) == 2 and len(llamadas) == 2
    paquete = hechos[0]
    assert (paquete / "video.mp4").read_bytes() == b"mp4"
    descripcion = (paquete / "descripcion.txt").read_text(encoding="utf-8")
    assert "Sígueme" in descripcion and descripcion.endswith("#ciencia #shorts")
    assert "SÍ (la voz la generó una IA)" in (paquete / "PARA_SUBIR.txt").read_text(encoding="utf-8")

    # Una segunda corrida no repite temas.
    hechos2 = generar.generar_para_canal(perfil, 5, azar=random.Random(1))
    assert len(hechos2) == 1
    assert generar.generar_para_canal(perfil, 5) == []


def test_flujo_grabacion_simulado(tmp_path, monkeypatch):
    perfil = _perfil(tmp_path, monkeypatch, modo="grabacion")
    video_falso = tmp_path / "render.mp4"
    video_falso.write_bytes(b"mp4")
    llamadas = []

    def mpt_falso(args):
        llamadas.append(args)
        if "--stop-at" in args:
            return {"script": "Lee esto en voz alta"}
        return {"videos": [str(video_falso)]}

    monkeypatch.setattr(generar, "ejecutar_mpt", mpt_falso)
    monkeypatch.setattr(generar, "escribir_guion", lambda p, t, *a: "Lee esto en voz alta")
    monkeypatch.setattr(generar, "generar_textos", lambda t, g, i: {
        "titulo": "T", "descripcion": "D", "hashtags": []})

    [carpeta] = generar.generar_para_canal(perfil, 1)
    assert "Lee esto en voz alta" in (carpeta / "GUION_PARA_GRABAR.txt").read_text(encoding="utf-8")
    assert not (carpeta / "video.mp4").exists()

    assert generar.completar_grabaciones([perfil]) == []  # aún sin grabación
    (carpeta / "voz.m4a").write_bytes(b"audio")
    assert generar.completar_grabaciones([perfil]) == [carpeta]
    ultima = llamadas[-1]
    assert ultima[ultima.index("--video-script") + 1] == "Lee esto en voz alta"
    assert ultima[ultima.index("--custom-audio-file") + 1].endswith("voz.m4a")
    assert json.loads((carpeta / "info.json").read_text())["estado"] == generar.ESTADO_LISTO
    assert "tu voz es real" in (carpeta / "PARA_SUBIR.txt").read_text(encoding="utf-8")


def test_musica_se_copia_a_carpeta_permitida(tmp_path, monkeypatch):
    perfil = _perfil(tmp_path, monkeypatch)
    carpeta = perfiles.CARPETA_MUSICA / "prueba"
    carpeta.mkdir(parents=True)
    (carpeta / "Canción 1.mp3").write_bytes(b"x")
    ruta = Path(generar.preparar_musica(perfil, random.Random(0)))
    assert ruta.parent == tmp_path / "storage" / "bgm" and ruta.is_file()


def test_configurar_edita_toml_sin_romperlo():
    texto = configurar.EJEMPLO.read_text(encoding="utf-8")
    texto = configurar.poner_valor(texto, "app", "llm_provider", "groq")
    texto = configurar.poner_valor(texto, "app", "pexels_api_keys", ["abc"])
    texto = configurar.poner_valor(texto, "ui", "voice_name", "es-BO-MarceloNeural-Male")
    texto = configurar.poner_valor(texto, "tirso", "telegram_chat_id", "42")
    datos = tomllib.loads(texto)
    assert datos["app"]["llm_provider"] == "groq"
    assert datos["app"]["pexels_api_keys"] == ["abc"]
    assert datos["ui"]["voice_name"] == "es-BO-MarceloNeural-Male"
    assert datos["tirso"]["telegram_chat_id"] == "42"
    assert "WebUI Preferences" in texto  # se conservan los comentarios


def test_pixabay_reemplaza_a_pexels_sin_clave(tmp_path, monkeypatch):
    from tirso import configurar

    config = tmp_path / "config.toml"
    monkeypatch.setattr(configurar, "CONFIG", config)
    config.write_text('[app]\npexels_api_keys = []\npixabay_api_keys = ["abc"]\n', encoding="utf-8")
    assert generar.fuente_efectiva("pexels") == "pixabay"
    config.write_text('[app]\npexels_api_keys = ["x"]\npixabay_api_keys = []\n', encoding="utf-8")
    assert generar.fuente_efectiva("pexels") == "pexels"
    assert generar.fuente_efectiva("pixabay") == "pexels"
    assert generar.fuente_efectiva("local") == "local"
