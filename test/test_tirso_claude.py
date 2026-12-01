"""Pruebas del motor Claude (1.7.0) sin gastar Claude: se usa un `claude` falso."""

import json
import os
import shutil
import stat
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest

from tirso import claude, configurar, generar, perfiles
from tirso.claude import cli

FALSO = r'''#!{python}
import json, sys
args = sys.argv[1:]
if args[:1] == ["--version"]:
    print("2.1.300 (Claude Code)"); sys.exit(0)
if args[:2] == ["auth", "status"]:
    print(json.dumps({{"authMethod": "{metodo}", "email": "yo@ejemplo.com"}})); sys.exit(0 if "{metodo}" != "none" else 1)
entrada = sys.stdin.read()
open(sys.argv[0] + ".args", "a").write(json.dumps(args) + "\n")
if "-p" in args and "--output-format" in args and args[args.index("--output-format") + 1] == "json":
    print(json.dumps({{"result": "listo", "is_error": False}})); sys.exit(0)
print(json.dumps({{"type": "assistant", "message": {{"content": [{{"type": "tool_use", "name": "Write", "input": {{"file_path": "src/Video.jsx"}}}}]}}}}))
print(json.dumps({{"type": "result", "subtype": "success", "is_error": {error}, "result": "{texto}", "session_id": "abc", "num_turns": 3}}))
'''


def crear_falso(tmp_path, metodo="claude.ai", error="False", texto="Dibujé el video."):
    if os.name == "nt":
        pytest.skip("el claude falso usa un script con shebang")
    ruta = tmp_path / "claude"
    ruta.write_text(FALSO.format(python=sys.executable, metodo=metodo, error=error, texto=texto), encoding="utf-8")
    ruta.chmod(ruta.stat().st_mode | stat.S_IEXEC)
    return str(ruta)


def test_entorno_quita_claves_de_api_y_conserva_la_sesion():
    env = cli.entorno({"ANTHROPIC_API_KEY": "x", "ANTHROPIC_BASE_URL": "y", "CLAUDE_CODE_USE_BEDROCK": "1",
                       "CLAUDE_CODE_OAUTH_TOKEN": "t", "CLAUDE_CONFIG_DIR": "c", "PATH": "p"})
    assert "ANTHROPIC_API_KEY" not in env and "ANTHROPIC_BASE_URL" not in env and "CLAUDE_CODE_USE_BEDROCK" not in env
    assert env["CLAUDE_CODE_OAUTH_TOKEN"] == "t" and env["CLAUDE_CONFIG_DIR"] == "c" and env["PATH"] == "p"


def test_errores_traducidos():
    assert "límite" in cli.traducir_error("Claude usage limit reached. Your limit will reset at 5pm")
    assert "sesión" in cli.traducir_error("Invalid API key · Please run /login")


def test_estado_con_y_sin_sesion(tmp_path):
    con = cli.estado(crear_falso(tmp_path))
    assert con["instalado"] and con["sesion"] and con["version"] == "2.1.300" and con["cuenta"] == "yo@ejemplo.com"
    otro = tmp_path / "otro"
    otro.mkdir()
    sin = cli.estado(crear_falso(otro, metodo="none"))
    assert sin["instalado"] and not sin["sesion"]


def test_ejecutar_lee_el_resultado_y_avisa(tmp_path):
    falso = crear_falso(tmp_path)
    avisos = []
    r = cli.ejecutar("hola", tmp_path, "sesion-1", avisar=avisos.append, configurado=falso)
    assert r["texto"] == "Dibujé el video." and r["session_id"] == "abc"
    assert any("escribe Video.jsx" in a for a in avisos)
    args = json.loads(Path(falso + ".args").read_text().splitlines()[-1])
    assert "--session-id" in args and "--safe-mode" in args and "acceptEdits" in args
    assert args[args.index("--tools") + 1] == cli.HERRAMIENTAS  # sin Bash ni internet
    cli.ejecutar("otra", tmp_path, "sesion-1", reanudar=True, configurado=falso)
    args = json.loads(Path(falso + ".args").read_text().splitlines()[-1])
    assert args[args.index("--resume") + 1] == "sesion-1"


def test_ejecutar_avisa_el_limite_del_plan(tmp_path):
    falso = crear_falso(tmp_path, error="True", texto="Claude usage limit reached")
    with pytest.raises(cli.ErrorClaude, match="límite"):
        cli.ejecutar("hola", tmp_path, "s", configurado=falso)


def test_probar(tmp_path):
    assert cli.probar(crear_falso(tmp_path))["ok"]


def test_momento_seguir():
    palabras = [{"texto": "Y", "ini": 10.0, "fin": 10.1}, {"texto": "sígueme", "ini": 10.2, "fin": 10.6}]
    assert claude.momento_seguir(palabras) == 10.2
    assert claude.momento_seguir([{"texto": "hola", "ini": 0, "fin": 1}]) is None


def test_preparar_y_restaurar(tmp_path):
    from tirso.estudio import render

    if not (render.MOTOR / "node_modules").is_dir():
        pytest.skip("sin node_modules del motor")
    proyecto = tmp_path / "claude"
    (proyecto / "public").mkdir(parents=True)
    perfil = SimpleNamespace(nombre="Canal", nicho="ciencia", idioma="es", logo_para=lambda tema: None)
    palabras = [{"texto": "Sígueme", "ini": 1.0, "fin": 1.5}]
    claude.preparar(perfil, "Tema", "Sígueme.", proyecto, palabras, 3.2)
    datos = json.loads((proyecto / "src" / "datos.json").read_text(encoding="utf-8"))
    assert datos["duracion"] == 3.2 and datos["cierre_seguir"] == 1.0 and datos["ancho"] == 1080
    assert (proyecto / "METODO.md").is_file() and (proyecto / "ejemplos" / "LEEME.md").is_file()
    assert (proyecto / "node_modules" / "remotion").exists()
    (proyecto / "src" / "Subs.jsx").write_text("roto", encoding="utf-8")
    claude.restaurar_intocables(proyecto)
    assert (proyecto / "src" / "Subs.jsx").read_text(encoding="utf-8") != "roto"
    claude.quitar_enlace(proyecto)
    assert not (proyecto / "node_modules").exists()
    assert (render.MOTOR / "node_modules" / "remotion").exists()  # el motor sigue intacto


def test_segundos_de_revision():
    segundos = claude.segundos_revision(60.0)
    assert 25 <= len(segundos) <= 32 and segundos[0] == 0.6 and segundos[-1] < 60  # uno cada ~2 s


def test_ajustes_por_defecto(tmp_path, monkeypatch):
    monkeypatch.setattr(configurar, "CONFIG", tmp_path / "config.toml")
    assert claude.ajustes() == {"modelo": "", "revisiones": 2, "respaldo": True, "cli": "", "director": True}
    (tmp_path / "config.toml").write_text('[tirso]\nclaude_modelo = "opus"\nclaude_revisiones = 9\nclaude_respaldo = false\n')
    a = claude.ajustes()
    assert a["modelo"] == "opus" and a["revisiones"] == 3 and a["respaldo"] is False


def test_motor_claude_valido():
    assert "claude" in perfiles.MOTORES


def test_respaldo_con_estudio(tmp_path, monkeypatch):
    from tirso import estudio

    monkeypatch.setattr(configurar, "CONFIG", tmp_path / "config.toml")

    def falla(*a, **k):
        raise cli.ErrorClaude("límite del plan")

    monkeypatch.setattr(claude, "hacer_video", falla)
    monkeypatch.setattr(estudio, "hacer_video", lambda *a, **k: tmp_path / "render.mp4")
    monkeypatch.setattr(generar, "elegir_musica", lambda perfil, azar: None)
    assert generar.video_con_claude(SimpleNamespace(), "t", "g", tmp_path, "", None) == tmp_path / "render.mp4"
    (tmp_path / "config.toml").write_text("[tirso]\nclaude_respaldo = false\n")
    with pytest.raises(cli.ErrorClaude):
        generar.video_con_claude(SimpleNamespace(), "t", "g", tmp_path, "", None)


def test_api_claude(tmp_path, monkeypatch):
    pytest.importorskip("fastapi")
    from fastapi.testclient import TestClient

    from tirso.panel import servidor

    monkeypatch.setattr(configurar, "CONFIG", tmp_path / "config.toml")
    monkeypatch.setattr(cli, "estado", lambda configurado="": {"instalado": True, "sesion": True, "ok": True,
                                                                "version": "2.1.300", "ruta": "x", "cuenta": ""})
    cliente = TestClient(servidor.crear_app())
    datos = cliente.get("/api/claude").json()
    assert datos["sesion"] and datos["revisiones"] == 2
    datos = cliente.put("/api/claude", json={"modelo": "sonnet", "revisiones": 1, "respaldo": False}).json()
    assert datos["modelo"] == "sonnet" and datos["revisiones"] == 1 and datos["respaldo"] is False
    assert cliente.put("/api/claude", json={"modelo": "otro"}).status_code == 422
    assert cliente.get("/api/claude").json()["director"] is True
    assert cliente.put("/api/claude", json={"director": False}).json()["director"] is False
    remoto = TestClient(servidor.crear_app(), client=("192.168.1.20", 5000))
    assert remoto.post("/api/claude/instalar").status_code in (401, 403)


# --- Botón principal con voz IA (1.7.0) --------------------------------------

def test_espera_por_limite_de_groq():
    from tirso.viral import ia

    msg = "Error: Rate limit reached for model `openai/gpt-oss-120b` ... Please try again in 1.41s. Need more tokens?"
    assert 2.5 < ia.espera_por_limite(msg) < 3.5
    assert ia.espera_por_limite("Error: rate_limit_exceeded, try again in 1m2.5s") == 64.0
    assert ia.espera_por_limite("hola") is None


def test_texto_reintenta_tras_el_limite(monkeypatch):
    from tirso.viral import ia

    respuestas = iter(["Error: Rate limit reached ... try again in 0.01s", "listo"])
    monkeypatch.setattr(ia.time, "sleep", lambda s: None)
    ia.usar(lambda prompt: next(respuestas))
    try:
        assert ia.texto("hola") == "listo"
    finally:
        ia.usar(None)


def test_completar_con_voz_ia(tmp_path, monkeypatch):
    carpeta = tmp_path / "salida" / "2026-12-01_1727_tema"
    carpeta.mkdir(parents=True)
    (carpeta / "info.json").write_text(json.dumps({"tema": "Tema", "estado": generar.ESTADO_ESPERANDO_VOZ, "guion": "Hola."}))
    perfil = SimpleNamespace(nombre="Canal", carpeta_salida=tmp_path / "salida", voz_proveedor="elevenlabs")
    llamadas = []
    monkeypatch.setattr(generar, "terminar_video", lambda p, c, tema, guion, audio, azar: llamadas.append(audio))
    assert generar.completar_grabaciones([perfil]) == []  # sin grabación y sin voz IA: espera
    assert generar.completar_grabaciones([perfil], voz_ia=True) == [carpeta]
    assert llamadas == [""]  # voz IA


def test_api_canales_a_voz_ia(tmp_path, monkeypatch):
    pytest.importorskip("fastapi")
    from fastapi.testclient import TestClient

    from tirso.panel import servidor

    canales = tmp_path / "canales"
    shutil.copytree(perfiles.CARPETA_CANALES, canales)
    monkeypatch.setattr(perfiles, "CARPETA_CANALES", canales)
    monkeypatch.setattr(configurar, "CONFIG", tmp_path / "config.toml")
    (tmp_path / "config.toml").write_text('[tirso]\nelevenlabs_clave = "sk_x"\n')
    activo = perfiles.listar_perfiles()[0]
    import dataclasses
    perfiles.guardar_perfil(dataclasses.replace(activo, modo_voz="grabacion"))
    r = TestClient(servidor.crear_app()).post("/api/canales/voz-ia").json()
    assert activo.nombre in r["cambiados"] and r["elevenlabs"]
    nuevo = perfiles.buscar_perfil(activo.id)
    assert nuevo.modo_voz == "tts" and nuevo.voz_proveedor == "elevenlabs"
