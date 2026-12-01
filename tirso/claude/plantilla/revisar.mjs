// Compila el proyecto y saca fotogramas sueltos para revisarlos.
// Uso: node revisar.mjs <carpeta_salida> <segundos separados por coma> [escala]
// Imprime JSON: {"ok": true, "fotos": [...]} o {"ok": false, "error": "..."}
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const requerir = createRequire(path.join(process.cwd(), 'package.json'));
const { bundle } = requerir('@remotion/bundler');
const { renderStill, selectComposition } = requerir('@remotion/renderer');

const [salida, lista, escala = '0.3'] = process.argv.slice(2);
const segundos = (lista || '').split(',').map(Number).filter((x) => Number.isFinite(x));
const navegador = process.env.TIRSO_CHROME || undefined;

const terminar = (datos) => {
  process.stdout.write(`${JSON.stringify(datos)}\n`);
};

try {
  fs.mkdirSync(salida, { recursive: true });
  const servido = await bundle({ entryPoint: path.resolve('src/index.js'), publicDir: path.resolve('public') });
  const comp = await selectComposition({ serveUrl: servido, id: 'Video', inputProps: {}, browserExecutable: navegador,
    chromiumOptions: { gl: 'swangle' } });
  const fotos = [];
  for (const s of segundos) {
    const frame = Math.min(comp.durationInFrames - 1, Math.max(0, Math.round(s * 30)));
    const archivo = path.join(salida, `f${String(frame).padStart(5, '0')}.png`);
    await renderStill({ composition: comp, serveUrl: servido, output: archivo, frame, scale: Number(escala),
      browserExecutable: navegador, chromiumOptions: { gl: 'swangle' } });
    fotos.push({ segundo: s, archivo });
  }
  terminar({ ok: true, fotos });
} catch (err) {
  terminar({ ok: false, error: String((err && err.stack) || err).slice(0, 4000) });
  process.exitCode = 1;
}
