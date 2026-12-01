// Piezas pequeñas reutilizables. Puedes importarlas desde tus escenas.
import React from 'react';
import { Lienzo } from './Capa';
import { FUENTE } from './Paneles';
import { azar, lim, pop } from './util';

export { Lienzo };

// Fondo enorme: úsalo como primer elemento de cada nivel para que al hacer zoom nunca se vean bordes.
export const FONDO = (color) => <rect x="-3000" y="-3000" width="7080" height="7920" fill={color} />;

// Texto SVG centrado con la fuente del video.
export const T = (props) => <text fontFamily={FUENTE} fontWeight="700" textAnchor="middle" {...props} />;

// Destellos que salen de un punto (dura 0,7 s desde `desde`).
export const Chispas = ({ x, y, t, desde, n = 8, r = 160, color = '#ffe680' }) => {
  const p = lim((t - desde) / 0.7);
  if (p <= 0 || p >= 1) return null;
  return (
    <g>
      {[...Array(n)].map((_, i) => {
        const a = (i / n) * Math.PI * 2 + 0.3;
        const d = r * (0.4 + 0.6 * p);
        return <path key={i} d={`M ${x + Math.cos(a) * d} ${y + Math.sin(a) * d} l 0 -18 l 6 12 l 14 6 l -14 6 l -6 12 l -6 -12 l -14 -6 l 14 -6 Z`} fill={color} opacity={1 - p} />;
      })}
    </g>
  );
};

// Píldora con texto corto que entra rebotando.
export const Etiqueta = ({ t, desde, x, y, texto, color = '#ffd23f', tinta = '#1b0f0a', tam = 44, ancho = 400 }) => {
  const e = pop(t, desde, 0.35);
  if (e <= 0) return null;
  return (
    <g style={{ transform: `scale(${e})`, transformOrigin: `${x}px ${y}px` }}>
      <rect x={x - ancho / 2} y={y - tam} width={ancho} height={tam * 2} rx={tam} fill={color} />
      <T x={x} y={y + tam * 0.36} fontSize={tam} fill={tinta}>{texto}</T>
    </g>
  );
};

// Partículas que caen (granos, confeti…) entre `desde` y `hasta`.
export const Lluvia = ({ t, desde, hasta, x0, x1, y0, y1, n = 24, dur = 0.5, color = '#fff', tam = 11 }) => {
  if (t < desde || t > hasta + dur) return null;
  return (
    <g>
      {[...Array(n)].map((_, i) => {
        const inicio = desde + (i / n) * (hasta - desde);
        const p = (t - inicio) / dur;
        if (p < 0 || p > 1) return null;
        const x = x0 + azar(i) * (x1 - x0);
        const y = y0 + (y1 - y0) * p * p;
        return <rect key={i} x={x} y={y} width={tam} height={tam} fill={color} transform={`rotate(${i * 40 + t * 200} ${x + tam / 2} ${y + tam / 2})`} />;
      })}
    </g>
  );
};
