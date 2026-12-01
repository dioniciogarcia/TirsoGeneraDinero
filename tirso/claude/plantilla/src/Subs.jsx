import React from 'react';
import { interpolate } from 'remotion';
import { FUENTE } from './Paneles';
import { pop } from './util';
import palabras from './palabras.json';
import { CLAVES } from './claves';

const limpia = (w) => w.toLowerCase().replace(/[¿?¡!.,:;]/g, '');

const bloques = (() => {
  const salida = [];
  let actual = [];
  let largo = 0;
  palabras.forEach((p, i) => {
    if (actual.length && (largo + p.texto.length > 34 || actual.length >= 6)) {
      salida.push(actual);
      actual = [];
      largo = 0;
    }
    actual.push(i);
    largo += p.texto.length + 1;
    if (/[.?!:]$/.test(p.texto)) {
      salida.push(actual);
      actual = [];
      largo = 0;
    }
  });
  if (actual.length) salida.push(actual);
  return salida;
})();

export const Subtitulos = ({ t }) => {
  let b = 0;
  bloques.forEach((bl, i) => { if (palabras[bl[0]].ini - 0.08 <= t) b = i; });
  const bloque = bloques[b];
  const ultimo = palabras[bloque[bloque.length - 1]];
  if (t > ultimo.fin + 0.6 && b === bloques.length - 1) return null;
  // Dos líneas como máximo, cortadas por largo.
  const lineas = [[]];
  let largo = 0;
  bloque.forEach((k) => {
    const w = palabras[k].texto;
    if (largo + w.length > 20 && lineas[lineas.length - 1].length) { lineas.push([]); largo = 0; }
    lineas[lineas.length - 1].push(k);
    largo += w.length + 1;
  });
  const entra = interpolate(t, [palabras[bloque[0]].ini - 0.1, palabras[bloque[0]].ini + 0.05], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', top: 300, width: 1080, textAlign: 'center', opacity: entra }}>
      {lineas.map((linea, li) => (
        <div key={li} style={{ display: 'flex', justifyContent: 'center', columnGap: 16, marginBottom: 6 }}>
          {linea.map((k) => {
            const p = palabras[k];
            const dicha = p.ini <= t;
            const marcada = dicha && CLAVES.has(limpia(p.texto));
            return (
              <span key={k} style={{
                position: 'relative', fontFamily: FUENTE, fontSize: 62, lineHeight: 1.25, fontWeight: dicha ? 700 : 600,
                color: dicha ? '#ffffff' : 'rgba(255,255,255,0.42)', textShadow: '0 2px 18px rgba(0,0,0,0.55)', padding: '0 4px',
              }}>
                {p.texto}
                {marcada ? (
                  <span style={{ position: 'absolute', inset: '4px -6px 2px -6px', border: '3px solid #4f86ff', borderRadius: 3,
                    transform: `scale(${Math.min(1, pop(t, p.ini, 0.25))})` }}>
                    {[[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, c], z) => (
                      <span key={z} style={{ position: 'absolute', width: 12, height: 12, background: '#fff', border: '2px solid #4f86ff', borderRadius: 2,
                        top: a ? undefined : -8, bottom: a ? -8 : undefined, left: c ? undefined : -8, right: c ? -8 : undefined }} />
                    ))}
                  </span>
                ) : null}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

