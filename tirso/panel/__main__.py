"""Inicia el panel: python -m tirso.panel [--celular] [--puerto 8600]"""

from __future__ import annotations

import argparse
import secrets
import socket
import threading
import webbrowser


def ip_local() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Panel de TirsoGeneraDinero")
    parser.add_argument("--celular", action="store_true",
                        help="permitir abrirlo desde el celular en el mismo Wi-Fi (con PIN)")
    parser.add_argument("--puerto", type=int, default=8600)
    parser.add_argument("--sin-navegador", action="store_true")
    args = parser.parse_args(argv)

    import uvicorn

    from tirso.panel.servidor import crear_app

    host = "0.0.0.0" if args.celular else "127.0.0.1"
    pin = f"{secrets.randbelow(10**6):06d}" if args.celular else ""
    url = f"http://127.0.0.1:{args.puerto}"

    print("=" * 56)
    print("  TirsoGeneraDinero — Panel")
    print(f"  En esta PC:      {url}")
    if args.celular:
        print(f"  En el celular:   http://{ip_local()}:{args.puerto}")
        print(f"  PIN:             {pin}")
        print("  (el celular debe estar en el mismo Wi-Fi)")
    print("  Para cerrar el panel, cierra esta ventana.")
    print("=" * 56)

    if not args.sin_navegador:
        threading.Timer(1.5, lambda: webbrowser.open(url)).start()
    uvicorn.run(crear_app(pin=pin), host=host, port=args.puerto, log_level="warning")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
