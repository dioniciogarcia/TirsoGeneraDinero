// Piezas compartidas: fuente, dedo que toca y botón de seguir.
import React from 'react';
import { AbsoluteFill, staticFile } from 'remotion';
import { pop } from './util';

export const FUENTE = 'Fuente';

// Pon <Fuentes /> una vez dentro del video para cargar la tipografía.
export const Fuentes = () => (
  <style>{`@font-face { font-family: '${FUENTE}'; src: url('${staticFile('BeVietnamPro-Medium.ttf')}'); font-weight: 500 600; }
@font-face { font-family: '${FUENTE}'; src: url('${staticFile('BeVietnamPro-Bold.ttf')}'); font-weight: 700; }`}</style>
);

// Dedo que toca algo (x, y = punta).
export const Dedo = ({ x, y, presiona = 0 }) => (
  <svg width="260" height="330" viewBox="0 0 260 330" style={{ position: 'absolute', left: x - 70, top: y - 20, transform: `scale(${1 - presiona * 0.08})`, transformOrigin: '30% 10%' }}>
    <path d="M60 20 a26 26 0 0 1 52 0 v120 l40 -8 a30 30 0 0 1 34 18 l40 110 a60 60 0 0 1 -40 70 l-60 0 a70 70 0 0 1 -60 -40 l-50 -110 a24 24 0 0 1 40 -24 l4 6 z"
      fill="#f1c4a0" stroke="#c98f68" strokeWidth="5" />
    <path d="M70 18 a16 12 0 0 1 32 0" fill="#fbe3d0" />
  </svg>
);

// Botón "+ Seguir" que el dedo toca al final. desde = cuándo aparece, toque = cuándo lo toca.
export const BotonSeguir = ({ t, desde, toque }) => {
  const e = pop(t, desde, 0.45);
  if (e <= 0) return null;
  const listo = t >= toque;
  const dedoY = 1560 - Math.min(1, Math.max(0, (t - (toque - 0.45)) / 0.45)) * 90;
  return (
    <>
      <div style={{ position: 'absolute', left: 540, top: 1480, transform: `translate(-50%, -50%) scale(${e * (listo ? 1 + 0.08 * Math.max(0, 1 - (t - toque) * 4) : 1)})`,
        padding: '30px 80px', borderRadius: 60, background: listo ? '#2b3145' : '#ff3b5c', color: '#fff', fontFamily: FUENTE, fontWeight: 700, fontSize: 64,
        boxShadow: listo ? 'none' : '0 0 50px rgba(255,59,92,0.6)', whiteSpace: 'nowrap' }}>{listo ? 'Siguiendo ✓' : '+ Seguir'}</div>
      <Dedo x={600} y={dedoY} presiona={listo ? Math.max(0, 1 - (t - toque) * 3) : 0} />
    </>
  );
};

