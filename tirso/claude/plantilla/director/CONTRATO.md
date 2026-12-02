# Contrato de producción (schema_version 1.0)

El director entrega **dos archivos** en `produccion/`:

1. `produccion.txt`: el prompt cinematográfico completo, legible por una persona (las 25 secciones de abajo).
2. `produccion.json`: lo mismo en JSON válido, con exactamente estos campos. El programa lo valida y lo usa para la voz, la sincronización, el animador y la publicación.

## Secciones obligatorias de `produccion.txt` (en este orden)
1. Título y concepto
2. Objetivo
3. Investigación y fuentes
4. Condiciones del escenario
5. Guion completo
6. Dirección artística
7. Estilo
8. Personajes
9. Escenarios
10. Storyboard plano por plano
11. Fotografía
12. Movimiento
13. Progresión emocional
14. Voz
15. Subtítulos
16. Sonido
17. Transiciones
18. Retención
19. Final
20. Especificaciones técnicas
21. Miniatura
22. Títulos, descripciones y hashtags
23. Control de calidad
24. Ejecución autónoma
25. Entregables

Usa `ejemplos/tierra/produccion.txt` como referencia de nivel de detalle (es un video aprobado). El tuyo debe ser **más detallado** que ese en el storyboard: cada plano con todos sus campos.

## `produccion.json`

```json
{
  "schema_version": "1.0",
  "video_id": "slug-del-tema",
  "topic": "¿Qué pasaría si…?",
  "language": "es",
  "duration_target_s": 60,
  "hook_candidates": ["5 ganchos", "…"],
  "hook": "el gancho elegido (la primera frase del guion)",
  "script": "Texto EXACTO que dirá la voz, de principio a fin. Sin acotaciones ni emojis.",
  "sources": [{"claim": "dato", "type": "hecho|estimacion|hipotesis", "title": "fuente", "url": "https://…"}],
  "scenario_assumptions": ["condiciones del escenario que se mantienen en todo el video"],
  "style_profile": {"style": "2.5D|3D|2D|mixto", "why": "por qué este estilo para este tema",
                    "render_method": "svg|three|mixto", "palette": ["#hex", "…"], "lighting": "…", "references": "…"},
  "character_bible": [{"name": "…", "look": "…", "clothes": "…", "colors": ["#hex"], "proportions": "…",
                       "personality": "…", "expressions": ["…"], "motion": "…"}],
  "assets": [{"id": "…", "type": "personaje|escenario|objeto|efecto|sonido", "description": "…", "method": "svg|three|sonido incluido"}],
  "audio_config": {"voice": "masculina documental, latino neutro", "emotion_arc": ["misterio", "…"],
                   "music": "evolución de la música (o 'sin música')", "sfx_plan": "…", "silences": ["segundo y motivo"], "loudness_lufs": -14},
  "technical_config": {"width": 1080, "height": 1920, "fps": 30, "format": "mp4/h264/aac"},
  "shots": [
    {"shot_id": "S01", "scene_id": "A", "start_time": 0.0, "end_time": 1.8,
     "narration": "fragmento EXACTO del guion que suena en este plano (vacío si no hay voz)",
     "environment": "…", "characters": ["…"], "action": "…", "secondary_action": "…",
     "composition": "…", "camera_type": "primer plano|plano medio|general|aéreo|POV|macro|cenital|espacial",
     "camera_movement": "dolly in|travelling|órbita|grúa|paneo|fijo con vibración|…",
     "character_motion": "…", "environment_motion": "…", "lighting": "…", "palette": ["#hex"],
     "animation_style": "2.5D|3D|2D", "visual_effects": ["…"], "sound_effects": ["…"],
     "subtitles": "palabras a resaltar", "on_screen_text": "texto corto en pantalla (o vacío)",
     "transition": "cómo se pasa al siguiente plano", "emotional_goal": "…",
     "required_assets": ["ids de assets"], "rendering_method": "svg|three|mixto"}
  ],
  "thumbnail": {"concepts": ["3 conceptos"], "chosen": 0, "text": "POCAS PALABRAS", "description": "qué se ve"},
  "publishing_metadata": {
    "titles": ["5 títulos"], "chosen_title": 0,
    "descriptions": {"instagram": "…", "tiktok": "…", "youtube": "…", "facebook": "…"},
    "hashtags": {"instagram": ["#… (máximo 5)"], "tiktok": ["#…"], "youtube": ["#…"], "facebook": ["#…"]},
    "pinned_comment": "…"
  },
  "evaluation": {
    "scores": {"gancho": 0, "interes": 0, "narrativa": 0, "variedad_visual": 0, "direccion": 0,
               "retencion": 0, "sonido": 0, "precision": 0, "viabilidad": 0},
    "justification": {"gancho": "…", "…": "…"},
    "total": 0
  },
  "deliverables": ["video.mp4", "miniatura.png", "guion", "produccion.txt", "produccion.json", "fuentes", "publicación", "reporte de calidad"]
}
```

## Reglas que el programa comprueba (si fallan, te devuelve la lista para corregir)
- JSON válido con todos los campos de arriba.
- `script`: entre **{min_palabras} y {max_palabras} palabras** (duración objetivo {duracion} s con esta voz). Es lo que más importa: un guion largo hace un video largo.
- `shots`: al menos **{min_planos}** planos y como máximo {max_planos}. El primero empieza en 0. Cada uno empieza donde termina el anterior (sin huecos ni solapamientos). El último termina cerca de {duracion} s. Ningún plano dura más de 4 s.
- Cada plano tiene **todos** sus campos con contenido concreto (nada de "…" ni "igual que el anterior").
- Juntos, los `narration` de los planos reproducen el `script` completo y en orden.
- `publishing_metadata`: 5 títulos y descripción para las 4 redes. `thumbnail`: 3 conceptos.
- `produccion.txt`: las 25 secciones completas (no un resumen).
- `sources`: al menos 2, con URL real, para los datos que se afirman como hechos.
- `evaluation`: puntajes máximos gancho 15, interés 10, narrativa 15, variedad visual 15, dirección 15, retención 10, sonido 5, precisión 10, viabilidad 5. **Total ≥ 90**; si no, corrige y vuelve a evaluar con honestidad.
- `rendering_method` solo puede ser lo que este equipo puede hacer: `svg` (2D/2.5D con Remotion) o `three` (3D real con @remotion/three: luces, materiales, cámara). Blender no está disponible.
