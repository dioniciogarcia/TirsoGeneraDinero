"""TirsoGeneraDinero: capa en español sobre MoneyPrinterTurbo.

Agrega perfiles de canal, generación por lotes, modo "grabo mi voz",
paquetes listos para subir desde el celular y envío opcional por Telegram.
Todo vive en esta carpeta para que el fork se pueda actualizar con los
cambios del proyecto original sin conflictos.
"""

__version__ = "0.1.0"


def _sin_ventanas_negras() -> None:
    """En Windows, ningún programa de consola que abramos (schtasks, ffmpeg, node, git…) muestra una
    ventana negra. Solo se respeta cuando alguien pide una ventana a propósito (CREATE_NEW_CONSOLE),
    como la de iniciar sesión en Claude."""
    import os
    import subprocess

    if os.name != "nt" or getattr(subprocess.Popen, "_tirso_sin_ventana", False):
        return
    sin_ventana, consola_nueva, separado = 0x08000000, 0x00000010, 0x00000008
    original = subprocess.Popen.__init__

    def __init__(self, *args, **kwargs):
        banderas = kwargs.get("creationflags", 0) or 0
        if not banderas & (consola_nueva | separado):
            kwargs["creationflags"] = banderas | sin_ventana
        original(self, *args, **kwargs)

    subprocess.Popen.__init__ = __init__
    subprocess.Popen._tirso_sin_ventana = True


_sin_ventanas_negras()
