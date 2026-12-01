"""Ventana propia del panel en Windows (WebView2, el motor de Edge incluido en Windows).

El servidor del panel corre en un hilo y la ventana en el hilo principal.
Al cerrar la ventana se cierra todo el programa. Si WebView2 no está
disponible, se abre el navegador como antes.
"""

from __future__ import annotations

import ctypes
import os
import threading
import time
import webbrowser
from pathlib import Path

TITULO = "TirsoGeneraDinero"
ID_APP = "Tirso.TirsoGeneraDinero"
TAMANO_MINIMO = (960, 660)

VENTANA = None  # la usa el servidor para traerla al frente o avisar


def archivo_icono() -> Path | None:
    """Ícono de la ventana: el incluido en el paquete o uno generado al vuelo."""
    from tirso import perfiles

    incluido = perfiles.RAIZ_PROYECTO / "tirso" / "icono.ico"
    if incluido.is_file():
        return incluido
    generado = (perfiles.CARPETA_DATOS or perfiles.RAIZ_PROYECTO) / "icono.ico"
    if not generado.is_file():
        try:
            from tirso.empaquetar import icono

            generado.parent.mkdir(parents=True, exist_ok=True)
            icono(str(generado))
        except Exception:
            return None
    return generado


def _preferencias_ventana() -> dict:
    from tirso.panel import servidor

    return servidor.leer_preferencias().get("ventana", {})


def _guardar_geometria(ventana) -> None:
    from tirso.panel import servidor

    try:
        if ventana.width >= TAMANO_MINIMO[0] and ventana.height >= TAMANO_MINIMO[1]:
            servidor.guardar_preferencias({"ventana": {"ancho": ventana.width, "alto": ventana.height,
                                                       "x": ventana.x, "y": ventana.y}})
    except Exception:
        pass


def _preguntar_si_cierra() -> bool:
    """Si hay un trabajo en curso, pregunta antes de cerrar (cuadro nativo de Windows)."""
    from tirso.panel import servidor

    if not servidor.TRABAJOS.ocupado():
        return True
    texto = ("Todavía se están generando videos. Si cierras ahora, se cancelan.\n\n¿Cerrar de todos modos?\n\n"
             "Videos are still being generated. Closing now cancels them. Close anyway?")
    respuesta = ctypes.windll.user32.MessageBoxW(None, texto, TITULO, 0x04 | 0x30 | 0x40000)  # SÍ/NO, aviso, arriba
    return respuesta == 6  # IDYES


def traer_al_frente() -> bool:
    if VENTANA is None:
        return False
    try:
        VENTANA.restore()
        VENTANA.show()
        VENTANA.on_top = True
        time.sleep(0.2)
        VENTANA.on_top = False
        return True
    except Exception:
        return False


def llamar_atencion() -> bool:
    """Hace parpadear el botón de la barra de tareas (por ejemplo, al terminar un trabajo)."""
    if VENTANA is None or os.name != "nt":
        return False

    class FLASHWINFO(ctypes.Structure):
        _fields_ = [("cbSize", ctypes.c_uint), ("hwnd", ctypes.c_void_p), ("dwFlags", ctypes.c_uint),
                    ("uCount", ctypes.c_uint), ("dwTimeout", ctypes.c_uint)]

    hwnd = ctypes.windll.user32.FindWindowW(None, TITULO)
    if not hwnd:
        return False
    info = FLASHWINFO(ctypes.sizeof(FLASHWINFO), hwnd, 0x03 | 0x0C, 5, 0)  # FLASHW_ALL | FLASHW_TIMERNOFG
    ctypes.windll.user32.FlashWindowEx(ctypes.byref(info))
    return True


def abrir(app, host: str, puerto: int, datos: Path) -> int:
    import uvicorn

    global VENTANA
    servidor_http = uvicorn.Server(uvicorn.Config(app, host=host, port=puerto, log_level="warning"))
    hilo = threading.Thread(target=servidor_http.run, daemon=True)
    hilo.start()
    for _ in range(200):
        if servidor_http.started:
            break
        time.sleep(0.05)
    if not servidor_http.started:
        # El puerto está ocupado por otro panel: no abrimos una ventana que mostraría el otro.
        print(f"No se pudo usar el puerto {puerto}; se cancela la ventana.")
        return 1
    url = f"http://127.0.0.1:{puerto}/"

    try:
        import webview

        if os.name == "nt":
            ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(ID_APP)
        pref = _preferencias_ventana()
        VENTANA = webview.create_window(
            TITULO, url, width=int(pref.get("ancho", 1360)), height=int(pref.get("alto", 880)),
            x=pref.get("x"), y=pref.get("y"), min_size=TAMANO_MINIMO, background_color="#0E1116",
            text_select=True,
        )
        VENTANA.events.closing += lambda: False if not _preguntar_si_cierra() else _guardar_geometria(VENTANA)
        webview.settings["ALLOW_DOWNLOADS"] = True
        webview.settings["OPEN_EXTERNAL_LINKS_IN_BROWSER"] = True
        icono = archivo_icono()
        webview.start(gui="edgechromium" if os.name == "nt" else None, private_mode=False,
                      storage_path=str(datos / "ventana"), icon=str(icono) if icono else None)
    except Exception as exc:  # sin WebView2: el navegador de siempre
        print(f"No se pudo abrir la ventana ({exc}); se usa el navegador.")
        VENTANA = None
        webbrowser.open(url)
        while hilo.is_alive():
            hilo.join(1)
        return 0

    from tirso.panel import servidor

    servidor.TRABAJOS.cancelar()
    servidor_http.should_exit = True
    hilo.join(5)
    return 0
