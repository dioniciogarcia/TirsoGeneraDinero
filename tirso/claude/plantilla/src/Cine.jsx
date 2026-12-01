// Herramientas de "cine" 2.5D: profundidad, cámara, luz volumétrica, partículas y niebla.
// Úsalas dentro de un <Lienzo> (SVG 1080×1920). Todas dependen de `t` (segundos) y son deterministas.
import React from 'react';
import { azar, clave } from './util';

// Cámara virtual: mueve, acerca y gira todo lo que tenga dentro.
// pista = { x: [[seg, px], …], y: [[seg, px], …], zoom: [[seg, 1.2], …], giro: [[seg, grados], …] }
// (cx, cy) es el punto que queda fijo al hacer zoom.
export const Camara = ({ t, pista = {}, cx = 540, cy = 1150, children }) => {
  const x = pista.x ? clave(t, pista.x) : 0;
  const y = pista.y ? clave(t, pista.y) : 0;
  const z = pista.zoom ? clave(t, pista.zoom) : 1;
  const g = pista.giro ? clave(t, pista.giro) : 0;
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${g}) scale(${z}) translate(${-cx - x} ${-cy - y})`}>{children}</g>
  );
};

// Parallax: cada capa se mueve según su profundidad (0 = cielo lejano, 1 = plano medio, 1.6 = primer plano).
// camX/camY/zoom vienen de tu propia pista (por ejemplo clave(t, …)).
// capas = [{ prof: 0.2, desenfoque: 3, oscurecer: 0.25, contenido: <g>…</g> }, …]  (de atrás hacia adelante)
export const Parallax = ({ camX = 0, camY = 0, zoom = 1, cx = 540, cy = 1150, capas = [] }) => (
  <g>
    {capas.map((c, i) => {
      const p = c.prof ?? 1;
      const z = 1 + (zoom - 1) * p;
      return (
        <g key={i} transform={`translate(${cx} ${cy}) scale(${z}) translate(${-cx - camX * p} ${-cy - camY * p})`}
          style={c.desenfoque ? { filter: `blur(${c.desenfoque}px)` } : undefined}>
          {c.contenido}
          {c.oscurecer ? <rect x="-3000" y="-3000" width="7080" height="7920" fill={c.tinte || '#0a1430'} opacity={c.oscurecer} /> : null}
        </g>
      );
    })}
  </g>
);

// Desenfoque de profundidad (lo que está muy cerca o muy lejos se ve suave).
export const Desenfoque = ({ px = 4, children }) => <g style={{ filter: `blur(${px}px)` }}>{children}</g>;

// Rayos de luz volumétrica que salen de (x, y) hacia abajo con un ángulo. id debe ser único.
export const Rayos = ({ id, t, x = 900, y = -100, angulo = 25, n = 6, largo = 2600, ancho = 120,
  color = '#fff3c4', opacidad = 0.22 }) => (
  <g style={{ mixBlendMode: 'screen' }}>
    <defs>
      <linearGradient id={`rayo-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={color} stopOpacity="1" />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </linearGradient>
    </defs>
    {Array.from({ length: n }, (_, i) => {
      const a = angulo + (i - (n - 1) / 2) * 7 + Math.sin(t * 0.7 + i * 1.9) * 1.5;
      const w = ancho * (0.6 + azar(i + 3) * 0.9);
      const o = opacidad * (0.55 + 0.45 * Math.sin(t * 1.3 + i * 2.3) ** 2);
      return (
        <polygon key={i} transform={`rotate(${a} ${x} ${y})`} fill={`url(#rayo-${id})`} opacity={o}
          points={`${x - 6},${y} ${x + 6},${y} ${x + w},${y + largo} ${x - w},${y + largo}`} />
      );
    })}
  </g>
);

// Partículas que flotan (polvo, chispas, nieve, burbujas). Van y vuelven solas, sin cortes.
export const Particulas = ({ t, n = 40, x0 = 0, x1 = 1080, y0 = 560, y1 = 1900, color = '#ffffff',
  tam = 6, velX = 10, velY = -40, opacidad = 0.6, semilla = 1, brillo = false }) => (
  <g style={brillo ? { mixBlendMode: 'screen' } : undefined}>
    {Array.from({ length: n }, (_, i) => {
      const k = semilla * 100 + i;
      const w = x1 - x0;
      const h = y1 - y0;
      const px = x0 + (((azar(k) * w + t * velX * (0.5 + azar(k + 1))) % w) + w) % w + Math.sin(t * 1.2 + k) * 8;
      const py = y0 + (((azar(k + 2) * h + t * velY * (0.5 + azar(k + 3))) % h) + h) % h;
      const r = tam * (0.4 + azar(k + 4));
      const o = opacidad * (0.4 + 0.6 * Math.abs(Math.sin(t * 2 + k)));
      return <circle key={i} cx={px} cy={py} r={r} fill={color} opacity={o} />;
    })}
  </g>
);

// Banda de niebla/bruma a la altura y (da profundidad entre capas). id único.
export const Niebla = ({ id, y = 1300, alto = 500, color = '#c9d6ff', opacidad = 0.35, t = 0 }) => (
  <g>
    <defs>
      <linearGradient id={`niebla-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={color} stopOpacity="0" />
        <stop offset="0.5" stopColor={color} stopOpacity={opacidad} />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect x={-400 + Math.sin(t * 0.3) * 60} y={y - alto / 2} width="1880" height={alto} fill={`url(#niebla-${id})`} />
  </g>
);

// Sombra de contacto suave bajo un objeto.
export const Sombra = ({ x, y, ancho = 300, alto = 40, opacidad = 0.3 }) => (
  <ellipse cx={x} cy={y} rx={ancho / 2} ry={alto / 2} fill="#000" opacity={opacidad} style={{ filter: 'blur(6px)' }} />
);

// Viñeta: oscurece los bordes para dirigir la mirada al centro.
export const Vineta = ({ id = 'v', fuerza = 0.55 }) => (
  <g>
    <defs>
      <radialGradient id={`vineta-${id}`} cx="50%" cy="58%" r="70%">
        <stop offset="0.55" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity={fuerza} />
      </radialGradient>
    </defs>
    <rect x="0" y="0" width="1080" height="1920" fill={`url(#vineta-${id})`} />
  </g>
);

// Resplandor (bloom) alrededor de algo brillante: sol, pantalla, explosión.
export const Resplandor = ({ id, x, y, r = 300, color = '#ffd27a', opacidad = 0.6 }) => (
  <g style={{ mixBlendMode: 'screen' }}>
    <defs>
      <radialGradient id={`resplandor-${id}`}>
        <stop offset="0" stopColor={color} stopOpacity={opacidad} />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx={x} cy={y} r={r} fill={`url(#resplandor-${id})`} />
  </g>
);

// Temblor de cámara: devuelve [dx, dy] para un impacto que empieza en `desde`.
export const temblor = (t, desde, fuerza = 18, dur = 0.6) => {
  const x = (t - desde) / dur;
  if (x < 0 || x > 1) return [0, 0];
  const caida = (1 - x) ** 2;
  return [Math.sin(t * 90) * fuerza * caida, Math.cos(t * 77) * fuerza * caida];
};
