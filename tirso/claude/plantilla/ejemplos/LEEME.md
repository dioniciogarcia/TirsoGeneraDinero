# Ejemplos de videos terminados

Son 5 videos reales hechos con este mismo método y aprobados por el dueño del canal. Úsalos para
copiar el **nivel de calidad** y las **técnicas**, no los temas. Cada carpeta tiene el `guion.txt`
(lo que dice la voz) y los `.jsx`. Todos importan `./util`, `./Capa`, `./Subs` y `./Paneles`, que
ya están en `src/`.

| Carpeta | Tema | Qué mirar |
|---|---|---|
| `procesador/` | Así funcionan los procesadores | Viaje continuo hacia adentro (laptop → chip → silicio → transistor) con `Capa`; contadores grandes; electrones en flujo; cinta de instrucciones + reloj. |
| `sal/` | Para qué sirve la sal en los postres | Personaje (galleta con cara y expresiones); moléculas con cara; un **medidor fijo** ("lo que siente tu cerebro") que conecta toda la historia; receptores con formas distintas. |
| `parodia/` | Parodia "¿Qué pasaría si…?" | Formato noticiero ("EN VIVO", barra de "ÚLTIMA HORA"); una calle larga que la cámara recorre (`camX`), cada edificio es un chiste; remate final. |
| `galletas/` | Galletas planas vs altas | Personaje de perfil que cambia de forma en vivo; una **carrera** (dos barras) como hilo; pantalla dividida para comparar; tarjetas de resumen al final. Usa `Piezas.jsx` de `sal/` (Cocina, Chispas…). |
| `tierra/` | ¿Qué pasaría si la Tierra dejara de girar? | **Referencia actual de calidad.** Hecho con el director: lee primero su `produccion.txt` y `produccion.json` y luego el código. Viaje espacio → ciudad (zoom continuo), calle en 3 capas de parallax, travelling que sigue objetos volando, ola gigante, pantalla dividida fuego/hielo, contador de velocidad como hilo. |

Nota: en los ejemplos el bloque `<style>@font-face…</style>` está escrito a mano; tú usa `<Fuentes />`
de `./Paneles`. Los ejemplos leen `palabras.json` desde `public/`; en tu proyecto los subtítulos ya
lo leen solos desde `src/palabras.json`.
