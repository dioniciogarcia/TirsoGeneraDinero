# Método TirsoGeneraDinero: videos 2.5D (y 3D cuando hace falta) dibujados con código

Vas a dibujar **un video vertical (1080×1920, 30 fps)** con Remotion (React + SVG). La voz ya está
grabada y cada palabra tiene su tiempo exacto. Tu trabajo es que cada cosa que dice la voz **se vea
pasar en pantalla en ese mismo instante**, con la calidad de los ejemplos de `ejemplos/`.

El público: Shorts, Reels y TikTok en español. Deciden en 1 segundo si siguen viendo. Cada 1,5 a 3
segundos tiene que pasar algo nuevo.

## Lo que ya tienes en la carpeta

- `src/datos.json`: `duracion` (segundos), `ancho`, `alto`, `tema`, `canal`, `idioma`, `logo`
  (archivo en `public/` o vacío) y `cierre_seguir` (segundo en que la voz dice "sígueme", o null).
- `src/palabras.json`: lista `[{texto, ini, fin}]` con el tiempo en segundos de cada palabra.
- `guion.txt`: lo que dice la voz.
- `public/voz.mp3` (la voz), efectos `whoosh.mp3`, `pop.mp3`, `ding.mp3`, `tic.mp3`, `clic.mp3`,
  `temblor.mp3`, `alerta.mp3`, y `grano.png` (textura).
- `src/util.js`: `clave(t, [[seg, valor], …])` (interpolación suave por segundos), `pop(t, desde)`
  (rebote de entrada 0→1), `prog(t, a, b)`, `lim`, `azar(n)` (aleatorio fijo), `bezier`, `mezcla(c1, c2, p)`
  (colores `#rrggbb`), `miles(n)`.
- `src/Capa.jsx`: `Capa` (un "nivel" del mundo con zoom de entrada/salida continuo) y `Lienzo`
  (SVG 1080×1920 con `overflow: visible`).
- `src/Base.jsx`: `FONDO(color)`, `T` (texto SVG), `Chispas`, `Etiqueta`, `Lluvia`.
- `src/Subs.jsx`: `<Subtitulos t={t} />`, los subtítulos ya hechos (no los cambies).
- `src/Paneles.jsx`: `FUENTE`, `<Fuentes />`, `Dedo`, `<BotonSeguir t desde toque />`.
- `src/claves.js`: las palabras que los subtítulos marcan con recuadro azul (tú lo llenas).
- `src/Cine.jsx`: herramientas 2.5D listas: `Camara` (pista de cámara con x, y, zoom y giro),
  `Parallax` (capas por profundidad con desenfoque y oscurecido), `Desenfoque`, `Rayos` (luz
  volumétrica), `Particulas` (polvo, chispas, nieve), `Niebla`, `Sombra`, `Vineta`, `Resplandor` y
  `temblor(t, desde)`.
- `src/Tres.jsx`: `Tres` (lienzo 3D real con @remotion/three) y `EscenaTres` (ejemplo: planeta con luz).
- `src/Miniatura.jsx`: la portada del video (la reemplazas tú; ver "Miniatura").
- `src/masivo/`: biblioteca de escenas 2.5D listas (`Escenas.jsx`: planetas, ciudad, naturaleza, océano,
  interiores, personaje, celular, datos, gráficos…; `Emoji.jsx` con `<Emoji e="🔋" …/>` y `<FuenteEmoji />`).
  Puedes importarlas y adaptarlas, pero tu video debe ser más rico y a la medida que el modo masivo.
- `public/`: además, `boom.mp3`, `viento.mp3` y `rugido.mp3`.
- `produccion/` (si existe): el plan del director. **Manda sobre todo lo demás** (ver abajo).
- `ejemplos/`: 5 videos terminados. **Lee `ejemplos/LEEME.md` y al menos uno completo antes de empezar.**
  `ejemplos/tierra/` es la referencia de calidad actual (tiene su `produccion.txt` y `produccion.json`).

## Si hay un plan del director (`produccion/produccion_sincronizada.json`)

Es el storyboard aprobado, plano por plano, **con los tiempos ya ajustados a la voz real**.
- Implementa **cada plano** en su `start_time`–`end_time`: escenario, acción, acción secundaria,
  composición, tipo y movimiento de cámara, luz, paleta, efectos, sonidos, texto en pantalla y
  transición. Si algo no se puede hacer igual, haz lo más parecido y dilo en tu respuesta final.
- Respeta la `character_bible` (mismo personaje, ropa y colores en todo el video) y las
  `scenario_assumptions` (las reglas del mundo no cambian a mitad del video).
- Los planos con `rendering_method: "three"` van con `Tres`; los `svg` con SVG y `Cine.jsx`.
- Al principio de `Video.jsx` deja un comentario con la lista `S01 → segundo → qué pasa`.

## Lo que tienes que entregar

1. `src/Video.jsx` con `export const Video = () => { … }`. Puedes repartir escenas en más archivos
   `src/*.jsx` nuevos.
2. `src/claves.js` con 10 a 25 palabras clave del guion (en minúsculas, tal como aparecen, sin signos).
3. **No edites** `Raiz.jsx`, `index.js`, `Subs.jsx`, `Capa.jsx`, `util.js`, `datos.json`,
   `palabras.json`, `Cine.jsx`, `Tres.jsx` ni nada de `public/` o `produccion/`. No instales paquetes
   ni uses internet: solo `remotion`, `react`, `@remotion/three` y `three`.
4. `src/Miniatura.jsx` con la portada: la escena del concepto elegido en `thumbnail` (o el momento más
   impactante), sin subtítulos, con el texto de la miniatura en letras enormes (3–4 palabras, con
   contorno) en la zona de arriba y el sujeto grande al centro. `Video` acepta `sinSubs`.
   Haz que `Video` reciba `({ sinSubs = false })` y no dibuje `<Subtitulos>` cuando sea true.

Estructura mínima de `Video.jsx` (copia de los ejemplos):

```jsx
export const Video = ({ sinSubs = false }) => {
  const t = useCurrentFrame() / 30;
  return (
    <AbsoluteFill style={{ background: '#…', overflow: 'hidden' }}>
      <Fuentes />
      <Capa t={t} sale={{ a, b, K, px, py }}>…nivel 1…</Capa>
      <Capa t={t} entra={{ a, b, K }} sale={…}>…nivel 2…</Capa>
      …elementos fijos (medidor, barra de noticias, BotonSeguir)…
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.42) 22%, rgba(0,0,0,0) 34%)' }} />
      <Img src={staticFile('grano.png')} style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, opacity: 0.05, mixBlendMode: 'overlay' }} />
      {sinSubs ? null : <Subtitulos t={t} />}
      <Audio src={staticFile('voz.mp3')} />
      {sonidos.map(([n, en, vol], i) => (
        <Sequence key={i} from={Math.round(en * 30)} durationInFrames={60}><Audio src={staticFile(`${n}.mp3`)} volume={vol} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
```

## Las reglas de estilo (lo que hace que un video se vea "pro")

1. **Un mundo continuo, no diapositivas.** La cámara viaja: entra a un objeto (zoom con `Capa`,
   `K` > 1), sale (`K` < 1) o recorre un escenario largo (`translate` con `camX`). Nada de pantallas
   con títulos y párrafos. Cortes secos: casi nunca.
2. **Explica con objetos, no con texto.** Si la voz dice "se derrite", algo se derrite. Si dice "3 mil
   millones", un contador corre hasta 3.000.000.000. En pantalla solo van etiquetas cortas (1 a 3
   palabras) y números grandes.
3. **Sincronía exacta.** Saca los tiempos de `palabras.json`. Cada acción empieza en el `ini` de la
   palabra que la nombra (o 0,1–0,2 s antes). Haz primero una lista de "golpes": segundo → qué pasa.
4. **Siempre hay movimiento.** Además de la acción principal: algo flota, parpadea, gira, humea o
   respira. `Capa` ya agrega un zoom lento; suma movimiento secundario.
5. **Personajes con cara.** Objetos y moléculas con ojos, boca y expresiones que reaccionan
   (feliz, sorpresa, asco, triste), parpadeo cada ~3 s. Es lo que más engancha.
6. **Un hilo visible.** Un elemento que se queda varios segundos y conecta la historia: un medidor,
   una carrera de barras, un contador, una barra de noticias, un termómetro. Los cambios del hilo
   cuentan la conclusión.
7. **Gancho en el primer segundo.** A los 0,3 s ya hay algo moviéndose o apareciendo. Nada de
   pantallas vacías ni títulos de entrada.
8. **Final:** muestra la acción de "envíaselo a…" con algo visual (avión de papel, tarjeta que sale
   volando) y luego `<BotonSeguir t={t} desde={cierre_seguir - 0.1} toque={cierre_seguir + 0.6} />`.
   Si `cierre_seguir` es null, ponlo 2 s antes del final.
9. **Estilo 2.5D (profundidad):** cada escenario tiene **al menos 3 capas** (fondo lejano, plano medio,
   primer plano) que se mueven a distinta velocidad con `Parallax` o `Camara`. Lo lejano va más
   pequeño, más claro o azulado y un poco desenfocado; el primer plano pasa cerca de la cámara y
   también desenfocado. Luz con dirección (un lado iluminado y el otro en sombra, `Rayos`,
   `Resplandor`), atmósfera (`Niebla`, `Particulas`) y sombras de contacto (`Sombra`). La cámara casi
   nunca está quieta: dolly in/out, travelling lateral, grúa, órbita falsa (capas que se cruzan),
   temblor en impactos. Cambios de plano por **match cut** (misma forma o posición) o por zoom
   continuo con `Capa`. Colores sólidos y saturados, formas redondeadas, brillos blancos al 20 %.
   Que todo se entienda en un teléfono: objetos grandes (el protagonista ocupa 30–50 % del ancho).
   **Algo visual nuevo cada 1–2 segundos.**
10. **Efectos de sonido** en cada acción: `whoosh` (movimientos de cámara y cosas que vuelan, vol 0,3–0,4),
    `pop` (algo aparece, 0,3–0,4), `ding` (resultado o dato clave, 0,3), `tic` (pasos, conteos, 0,2–0,3),
    `clic` (interruptores, golpes, 0,5–0,7), `temblor` (impacto, 0,4–0,6), `alerta` (problema, 0,25),
    `boom` (explosión o golpe grande, 0,5), `viento` (ráfagas, 0,3), `rugido` (agua, monstruo, 0,4).
    Unos 40–70 efectos en un video de 1 minuto. Sin música.
11. **Humor ligero** cuando cabe (una galleta que se queja, una sombra que se va de vacaciones), sin
    burlarse de grupos de personas.
12. **3D real** (`Tres`): solo cuando el plano lo pida (planetas, objetos que giran, volúmenes). Una
    escena 3D sencilla y bien iluminada vale más que una complicada. Mezcla SVG encima (etiquetas,
    flechas) para que se entienda.

## Zonas de la pantalla (vertical 1080×1920)

- **0–560 px de alto: zona de subtítulos.** Aquí no va nada importante (solo fondo o cielo). Los
  subtítulos ocupan de 300 a ~520.
- **600–1500: escena principal.** El protagonista vive aquí, centrado cerca de y = 1100–1200.
- **1500–1850: elementos fijos** (medidor, barras, botón de seguir, barra de noticias). El botón de
  seguir aparece en y ≈ 1480.
- Deja 40 px de margen a los lados.

## Reglas técnicas (para que compile y se vea bien)

- `const t = useCurrentFrame() / 30;` y todo se calcula con `t` en segundos. Usa `clave`, `pop`,
  `prog`. Nada de `Math.random()`: usa `azar(i)`.
- Dentro de cada `Capa`, el primer elemento es `FONDO(color)` para que no se vean bordes al hacer zoom.
- `Capa`: `sale={{ a, b, K, px, py }}` amplía el punto (px, py) hasta llenar la pantalla entre los
  segundos a y b; el siguiente nivel usa `entra={{ a, b, K }}` con los mismos a, b y K. `K` entre 4 y 12
  para entrar, entre 0,2 y 0,35 para salir hacia afuera. Transiciones de 0,6–0,9 s.
- Los `id` de `clipPath`, `linearGradient` y similares deben ser únicos en todo el video.
- No uses emojis (no hay fuente para ellos): dibuja los íconos con SVG.
- `filter: blur()` cuesta: úsalo en pocas capas grandes, no en cientos de elementos.
- Los `id` de `Rayos`, `Niebla`, `Vineta` y `Resplandor` deben ser únicos.
- No uses imágenes de internet ni fotos de personas reales. No dibujes logotipos de marcas reales
  ni personajes con derechos de autor. Las marcas pueden nombrarse en la voz; en pantalla usa versiones
  genéricas.
- Menos de ~3.000 elementos SVG en pantalla al mismo tiempo (el video debe renderizar rápido).
- Texto en SVG con `<T>` o `fontFamily={FUENTE}`; en HTML con `fontFamily: FUENTE`.
- Los números en pantalla con formato español: `miles(3000000000)` → `3.000.000.000`.

## Cómo trabajar

1. Lee `src/datos.json`, `guion.txt` y `src/palabras.json`. Anota los golpes con su segundo exacto.
2. Lee `ejemplos/LEEME.md` y el ejemplo más parecido al tema (completo).
3. Si hay plan del director, síguelo plano por plano. Si no, diseña el mundo: 4 a 8 niveles o zonas
   conectados, un personaje y un hilo visible.
4. Escribe el código. Después el programa compila el video, te dice si hay errores y te manda una
   hoja con fotogramas para que revises y corrijas.
5. Al terminar responde en una línea qué hiciste. No hace falta explicar el código.
