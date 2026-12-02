# Claude Director 2.0 — progreso de la implementación (versión 1.8.0)

Instrucciones de origen: `plantilla/director/INSTRUCCIONES_MAESTRAS.md` (copia literal del archivo del dueño).
Punto de restauración antes de los cambios: rama `restauracion-antes-director-2` (commit 55aebd5).

## Flujo actual (motor Claude con el director activado)

1. **Director** (`director.py → dirigir`): Claude Code corre en la carpeta del video con Read, Write,
   Edit, Glob, Grep, WebSearch y WebFetch (sin terminal). Lee las instrucciones maestras, el contrato con
   los números de este video, los datos del canal, el registro de los últimos videos, las referencias
   marcadas y el ejemplo aprobado `ejemplos/tierra/`. Escribe `produccion/produccion.txt` (25 secciones)
   y `produccion/produccion.json`.
2. **Validación** (`director.validar`): campos del contrato, palabras del guion (85–112 % del objetivo de
   la duración), entre 0,45 y 0,8 planos por segundo, planos contiguos de 4 s como máximo, todos los
   campos con contenido concreto, narración = guion completo y en orden, ≥ 2 fuentes con URL, 9 puntajes
   dentro de su máximo y total ≥ 90, 5 títulos, 4 descripciones, 3 conceptos de miniatura, texto de
   producción completo. Si falla, se reanuda la misma sesión con la lista (hasta 3 intentos); si sigue
   fallando, se continúa sin director (guion de la IA de textos).
3. **Voz** con el `script` del director (ElevenLabs, voz gratis o grabada). Si la voz ya estaba grabada,
   el director debe usar ese guion palabra por palabra.
4. **Sincronización** (`director.sincronizar`): se busca la primera palabra de cada plano en la voz real
   y se interpolan los tiempos → `produccion/produccion_sincronizada.json`.
5. **Animación** (`__init__._dibujar`): Claude implementa cada plano con Remotion. Herramientas nuevas:
   `src/Cine.jsx` (2.5D) y `src/Tres.jsx` (3D real con @remotion/three, probado con `--gl=swangle`).
6. **QA del video real**: fotograma cada ~2 s + otro 0,4 s después para medir movimiento
   (`tramos_quietos`); Claude revisa hojas de 12 fotogramas y los tramos quietos (0–3 rondas).
7. **Entregables** (`director.entregables`): video a −14 LUFS, `miniatura.png` (composición
   `Miniatura`), `publicacion.txt`, `calidad.json`, `reproducibilidad.json`, `produccion/`,
   `investigacion.json` (títulos y fuentes para `PARA_SUBIR.txt`). Registro en
   `<datos>/claude/registro.jsonl`.

## Probado

- Pruebas automáticas: `test/test_tirso_director.py` (contrato, validación, sincronización, director con
  un Claude falso que primero falla y luego corrige, entregables, referencias, tramos quietos, paquete sin
  Groq) y `test/test_tirso_claude.py`.
- Compilación real de `Cine.jsx`, `Tres.jsx` (esfera 3D con luz) y la composición `Miniatura`.
- `python -m tirso.claude.prueba` (CI de Windows) ahora también dibuja la miniatura.
- Arreglo de duración del guion viral (`viral/guion_viral.py → recortar`).

## Pendiente de validar con la cuenta de Claude del dueño

- Las 3 producciones de prueba (hipotética, científica, histórica) con Claude real:
  `python -m tirso.claude.director --tema "…" --segundos 60 --salida prueba1` (solo escribe el prompt,
  no dibuja ni gasta ElevenLabs). En la nube de desarrollo no hay sesión de Claude Code.
- Un video completo de prueba con el director (botón «Generar 1 video de prueba»).
- No hay música: el motor no tiene una biblioteca de música con licencia; el director lo indica en
  `audio_config`.

## Marcar un video como referencia

`python -m tirso.claude.director --referencia "<carpeta del video>"` copia su producción a
`<datos>/claude/referencias/`. El director recibe las 3 referencias más recientes.

## Modo masivo (versión 1.9.0)

Objetivo del dueño: subir muchos videos al día con estilo 2.5D. Claude solo dirige; el programa anima.

- `director.dirigir(..., modo="masivo")`: Claude lee `director/CATALOGO.md` y `director/CONTRATO_MASIVO.md`,
  investiga (1–3 búsquedas) y escribe solo `produccion/produccion.json` con escenas del catálogo.
  Validación propia: escenas, cámaras, efectos, transiciones y sonidos existentes, parámetros obligatorios,
  ≥ 7 escenas distintas, sin 3 escenas iguales seguidas, último plano «cierre».
- `masivo.hacer_video`: voz → sincronización → `director.plan_masivo` → `src/plan.json` →
  `src/masivo/VideoMasivo.jsx` dibuja (sin Claude) → −14 LUFS → miniatura (`MiniaturaMasiva`) → paquete.
- Biblioteca: `src/masivo/Escenas.jsx` (19 escenas), `Fondos.jsx`, `Personaje.jsx`, `Emoji.jsx`
  (Noto Color Emoji, OFL, en `public/emoji/`).
- `masivo.Cadena`: dirige el tema siguiente en otro hilo mientras se dibuja el actual.
- Ejemplo de referencia y de pruebas: `ejemplos/masivo/produccion.json` (celular cargando de noche).
- Pruebas: `test/test_tirso_masivo.py` (incluye que el catálogo coincida con el código de las escenas).

Pendiente: probar con la sesión real de Claude del dueño. Si su plan se queda corto para muchos videos,
la siguiente mejora es dirigir varios temas en una sola sesión de Claude.
