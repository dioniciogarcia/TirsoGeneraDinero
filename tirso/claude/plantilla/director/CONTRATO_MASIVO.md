# Contrato del modo masivo

Entregas **un solo archivo**: `produccion/produccion.json`. (En este modo no se escribe `produccion.txt`.)
Mira el ejemplo completo en `ejemplos/masivo/produccion.json`.

## Campos globales
- `schema_version`: "masivo-1"
- `video_id`, `topic`, `language`, `duration_target_s`
- `hook`: la primera frase del guion.
- `script`: el guion completo que dirá la voz. **Entre {min_palabras} y {max_palabras} palabras** (~{duracion} s).
  Frases cortas, gancho en la primera línea, un giro o dato sorpresa cada 8–10 s, cierre con
  "Envíaselo a…" y "Sígueme para más". Nada inventado: hechos, estimaciones e hipótesis de tus fuentes.
- `sources`: al menos 2: [{`claim`, `type`: hecho · estimacion · hipotesis, `title`, `url`}]
- `character`: colores del protagonista si sale `personaje`: {`piel`, `pelo`, `ropa`, `pantalon`} (hex).
- `shots`: la lista de planos (abajo).
- `thumbnail`: {`concepts` (3 ideas), `chosen` (0–2), `text` (2–4 palabras en mayúsculas), `shot_id` (el plano
  que se congela de fondo)}.
- `publishing_metadata`: {`titles` (5), `chosen_title`, `descriptions` {instagram, tiktok, youtube, facebook},
  `hashtags` {instagram (máximo 5: es el límite de Instagram), tiktok, youtube, facebook}, `pinned_comment`}
- `evaluation`: {`scores` {gancho 0–15, interes 0–10, narrativa 0–15, variedad_visual 0–15, direccion 0–15,
  retencion 0–10, sonido 0–5, precision 0–10, viabilidad 0–5}, `justification`, `total`}. Total ≥ 90.

## Cada plano (`shots[]`)
- `shot_id` ("S01"…), `start_time`, `end_time` (segundos; contiguos, sin huecos; ninguno dura más de 4 s;
  el último termina cerca de {duracion} s).
- `narration`: el pedazo exacto del `script` que se oye en ese plano. Juntando todas, sale el script completo y
  en orden.
- `escena` (del catálogo), `parametros` (objeto), `camara`, `efectos` (lista), `transicion`, `sonidos` (lista),
  `texto` (puede ir vacío), `texto_pos`.

Planos: entre {min_planos} y {max_planos}. Al menos 7 escenas distintas.
