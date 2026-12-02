# Catálogo del modo masivo (escenas 2.5D que el programa dibuja solo)

En el modo masivo **tú no dibujas**: eliges, para cada plano, una escena de este catálogo con sus
parámetros, una cámara, efectos, una transición, sonidos y un texto corto. El programa la anima con
profundidad (capas con parallax, luz, partículas, viñeta) y sincroniza todo con la voz.

Reglas para que el video se vea muy bien:
- Cambia de escena o de cámara en cada plano; no repitas la misma escena más de 2 planos seguidos.
- Usa **al menos 7 escenas distintas** en un video de un minuto.
- El plano 1 (gancho) debe ser impactante: `pregunta`, `alerta`, `objeto` con `explotar`/`caer`, o una
  escena con cámara `empuje` y transición `destello`.
- Los emojis son los "actores" y "objetos": elige el emoji exacto del tema (📱 🔋 🧠 ❤️ 🍪 🌋 🦈 💰 ⏰ …).
- `texto` es corto (2–5 palabras), complementa la voz (no la repite entera). Déjalo vacío en la mitad
  de los planos, más o menos. Los subtítulos ya van arriba.
- Números de verdad (de tus fuentes) en `dato`, `comparacion` y `grafico`.
- El último plano es `cierre` (llamado a seguir) y dura al menos 2 s.

## Escenas (`escena`) y sus `parametros`

| escena | para qué | parámetros (todos opcionales salvo los marcados *) |
|---|---|---|
| `pregunta` | gancho o pregunta grande en pantalla | `texto`* (≤ 12 palabras), `emoji`, `color` |
| `objeto` | un objeto protagonista con luz y sombra | `emoji`*, `accion`: flotar · girar · latir · caer · zoom · temblar · explotar · desaparecer, `color`, `tachado` (true = prohibido), `check` (true = ✅), `fragmento` (emoji de los pedazos al explotar) |
| `objetos` | varios objetos | `emojis`* (2–8), `disposicion`: orbita · fila · cuadricula · lluvia · explosion · enjambre, `centro` (emoji en medio), `color` |
| `dato` | número que sube con anillo | `valor`* (número), `prefijo`, `sufijo` (ej. " %", " km/h"), `etiqueta`, `emoji`, `color` |
| `comparacion` | A contra B con barras | `a`*: {`emoji`, `etiqueta`, `valor`, `texto_valor`}, `b`*: igual, `unidad` |
| `grafico` | barras o línea | `tipo`: barras · linea · subida · bajada, `valores`* (2–6 números), `etiquetas`, `titulo`, `color` |
| `lista` | pasos, consejos, causas | `titulo`, `items`* (2–5: {`emoji`, `texto` ≤ 22 letras}), `marca`: check · x · numero |
| `pantalla` | un celular grande | `tipo`: bateria · notificaciones · chat · app; bateria: `desde`, `hasta` (0–100), `cargando`, `calor` (true = se calienta), `enchufe`; chat/notificaciones: `mensajes` [{`emoji`, `texto` ≤ 13}]; app: `emoji`, `texto_pantalla` |
| `personaje` | el protagonista del video (tú, una persona) | `lugar`: sala · cocina · dormitorio · oficina · laboratorio · aula · hospital · ciudad · bosque · montana · desierto · playa · selva · nieve · volcan · pradera; `hora`: dia · atardecer · noche; `expresion`: feliz · sorpresa · miedo · pensando · triste · enojado · neutral; `accion`: hablar · señalar · saltar · correr · temblar · celebrar · pensar · dormir · sostener; `objeto` (emoji en la mano), `globo` (emoji en un globo de pensamiento), `mira` (-1 izquierda … 1 derecha) |
| `interior` | un lugar cerrado sin personaje | `lugar` (como arriba, solo interiores), `hora`, `objetos` (3 emojis de muebles/objetos) |
| `ciudad` | calle con edificios en 3 capas | `hora`: dia · atardecer · noche, `clima`: despejado · lluvia · tormenta · nieve, `accion`: normal · viento · terremoto · inundacion |
| `naturaleza` | paisajes | `bioma`: bosque · montana · desierto · playa · selva · nieve · volcan · pradera, `hora`, `viento` (true) |
| `oceano` | bajo el agua | `profundidad`: superficie · arrecife · abismo, `criaturas` (emojis), `objeto` (emoji grande en el centro) |
| `espacio` | planetas y estrellas | `tipo`: tierra · marte · luna · sol · gaseoso · hielo · lava, `estado`: normal · congelado · fuego · hielo, `anillos`, `luna` (true), `tam` (150–450), `marcador` (texto de un pin), `color` (nebulosa) |
| `micro` | lo muy pequeño | `tipo`: celulas · atomos · virus · bacterias · adn · neuronas, `color` |
| `cuerpo` | cuerpo humano con un órgano | `organo`: cerebro · corazon · pulmones · estomago · ojos · huesos · musculos · piel · dientes · higado, `alerta` (true = brillo rojo), `color` |
| `linea_tiempo` | historia o pasos en el tiempo | `eventos`* (2–5: {`emoji`, `etiqueta` ≤ 14}), `color` |
| `alerta` | peligro, mito falso, advertencia | `texto_alerta`, `emoji` |
| `cierre` | llamado a seguir (último plano) | `emoji`, `color` |

Colores: escribe hex (`#ff8a3d`).

## Cámara (`camara`)
`fijo` · `dolly_in` (acercarse) · `dolly_out` (alejarse) · `paneo_der` · `paneo_izq` · `grua_arriba` ·
`grua_abajo` · `orbita` (rodear) · `empuje` (acercamiento rápido y dramático) · `temblor` (impacto).

## Efectos (`efectos`, lista de 0 a 3)
`particulas` · `polvo` · `chispas` · `brasas` · `nieve` · `lluvia` · `burbujas` · `confeti` · `rayos` (luz
volumétrica) · `niebla` · `humo` · `brillo` · `destello` (flash blanco al empezar) · `temblor`.

## Transición de entrada (`transicion`)
`corte` · `zoom` · `barrido` (latigazo lateral) · `giro` · `fundido` · `destello`. Usa `zoom`/`barrido` en los
cambios de idea, `destello` en impactos y `corte` en ritmo rápido.

## Sonidos (`sonidos`, lista de 0 a 2)
`whoosh` · `pop` · `ding` · `boom` · `clic` · `tic` · `temblor` · `alerta` · `viento` · `rugido`.
(Las transiciones `zoom`, `barrido` y `giro` ya traen su whoosh.)

## Texto (`texto`, `texto_pos`)
`texto`: 2–5 palabras. `texto_pos`: abajo (normal) · centro · arriba.
