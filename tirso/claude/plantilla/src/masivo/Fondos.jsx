// Piezas de escenario 2.5D: cielo, sol, nubes, montañas, edificios, árboles, suelo.
// Todas son deterministas (dependen solo de sus parámetros y de t).
import React from 'react';
import { azar } from '../util';

export const HORAS = {
  dia: { arriba: '#5fb2ff', abajo: '#d6efff', luz: '#fff4c2', sombra: '#2b4a7a', ventana: '#bfe3ff', astro: '#fff2a8' },
  atardecer: { arriba: '#4b2f7a', abajo: '#ff9d5c', luz: '#ffcf8a', sombra: '#3a2550', ventana: '#ffd98a', astro: '#ffb35c' },
  noche: { arriba: '#050b22', abajo: '#1e2f63', luz: '#9fb8ff', sombra: '#070c1f', ventana: '#ffd36b', astro: '#f4f1d0' },
  tormenta: { arriba: '#1d2333', abajo: '#56627a', luz: '#c8d2e6', sombra: '#141925', ventana: '#ffd36b', astro: '#c8d2e6' },
};
export const hora = (h) => HORAS[h] || HORAS.dia;

export const Cielo = ({ id, arriba, abajo, y0 = -1200, y1 = 2400 }) => (
  <g>
    <defs>
      <linearGradient id={`cielo-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={arriba} />
        <stop offset="1" stopColor={abajo} />
      </linearGradient>
    </defs>
    <rect x="-1500" y={y0} width="4080" height={y1 - y0} fill={`url(#cielo-${id})`} />
    <rect x="-1500" y={y1} width="4080" height="3000" fill={abajo} />
    <rect x="-1500" y={y0 - 3000} width="4080" height="3000" fill={arriba} />
  </g>
);

export const Estrellas = ({ t, n = 90, semilla = 1, y1 = 1300, brillo = 1 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const k = semilla * 1000 + i;
      const r = 1.5 + azar(k) * 3.2;
      return <circle key={i} cx={-300 + azar(k + 1) * 1680} cy={-300 + azar(k + 2) * (y1 + 300)} r={r} fill="#fff"
        opacity={brillo * (0.35 + 0.65 * Math.abs(Math.sin(t * (0.8 + azar(k + 3) * 2) + k)))} />;
    })}
  </g>
);

export const Astro = ({ id, x, y, r = 110, color = '#fff2a8', halo = 3.2 }) => (
  <g>
    <defs>
      <radialGradient id={`astro-${id}`}>
        <stop offset="0" stopColor={color} stopOpacity="0.85" />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx={x} cy={y} r={r * halo} fill={`url(#astro-${id})`} />
    <circle cx={x} cy={y} r={r} fill={color} />
  </g>
);

export const Nube = ({ x, y, s = 1, color = '#fff', opacidad = 0.9 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacidad}>
    <ellipse cx="0" cy="30" rx="170" ry="48" fill={color} />
    <circle cx="-70" cy="10" r="62" fill={color} />
    <circle cx="10" cy="-20" r="84" fill={color} />
    <circle cx="90" cy="14" r="58" fill={color} />
  </g>
);

export const Nubes = ({ t, n = 5, y0 = 120, y1 = 700, color = '#fff', opacidad = 0.85, vel = 14, semilla = 3 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const k = semilla * 50 + i;
      const x = ((azar(k) * 1900 + t * vel * (0.6 + azar(k + 1))) % 1900) - 400;
      return <Nube key={i} x={x} y={y0 + azar(k + 2) * (y1 - y0)} s={0.6 + azar(k + 3) * 0.9} color={color} opacidad={opacidad} />;
    })}
  </g>
);

// Cordillera: picos suaves desde x=-600 a 1680 con base en `base`.
export const Montanas = ({ base = 1300, alto = 420, color = '#3d5a8a', semilla = 1, picos = 7, nieve = false }) => {
  const pts = [];
  const paso = 2280 / picos;
  for (let i = 0; i <= picos; i++) {
    const x = -600 + i * paso;
    const h = alto * (0.45 + azar(semilla * 20 + i) * 0.55);
    pts.push([x, base - h], [x + paso / 2, base - h * (0.25 + azar(semilla * 20 + i + 50) * 0.3)]);
  }
  const d = `M -600 ${base + 2000} L ${pts.map((p) => p.join(' ')).join(' L ')} L 1680 ${base + 2000} Z`;
  return (
    <g>
      <path d={d} fill={color} strokeLinejoin="round" />
      {nieve ? pts.filter((_, i) => i % 2 === 0).map(([x, y], i) => (
        <path key={i} d={`M ${x - 46} ${y + 60} L ${x} ${y} L ${x + 46} ${y + 60} L ${x + 18} ${y + 48} L ${x} ${y + 66} L ${x - 20} ${y + 50} Z`} fill="#f4f8ff" />
      )) : null}
    </g>
  );
};

// Colinas redondeadas.
export const Colinas = ({ base = 1400, alto = 160, color = '#4e9a52', semilla = 2 }) => {
  let d = `M -600 ${base + 2000} L -600 ${base}`;
  for (let i = 0; i < 8; i++) {
    const x = -600 + i * 300;
    const h = alto * (0.5 + azar(semilla * 30 + i) * 0.7);
    d += ` Q ${x + 150} ${base - h * 2} ${x + 300} ${base}`;
  }
  d += ` L 1680 ${base + 2000} Z`;
  return <path d={d} fill={color} />;
};

export const Arbol = ({ x, y, s = 1, copa = '#3f9a4a', tronco = '#7a4d2b', tipo = 'redondo', viento = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) skewX(${viento})`}>
    <rect x="-14" y="-120" width="28" height="120" rx="8" fill={tronco} />
    {tipo === 'pino' ? (
      <g>
        <path d="M 0 -330 L 90 -160 L -90 -160 Z" fill={copa} />
        <path d="M 0 -260 L 110 -90 L -110 -90 Z" fill={copa} />
      </g>
    ) : tipo === 'palmera' ? (
      <g>
        <rect x="-10" y="-300" width="20" height="300" rx="8" fill={tronco} />
        {[-60, -20, 20, 60, 100, -100].map((a, i) => (
          <ellipse key={i} cx="0" cy="-300" rx="110" ry="22" fill={copa} transform={`rotate(${a} 0 -300) translate(80 0)`} />
        ))}
      </g>
    ) : (
      <g>
        <circle cx="0" cy="-170" r="92" fill={copa} />
        <circle cx="-58" cy="-130" r="62" fill={copa} />
        <circle cx="58" cy="-128" r="64" fill={copa} />
        <circle cx="-30" cy="-205" r="38" fill="#ffffff" opacity="0.12" />
      </g>
    )}
  </g>
);

export const Bosque = ({ base = 1450, n = 9, s = 1, copa, tipo = 'redondo', semilla = 4, viento = 0, x0 = -500, x1 = 1580 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const k = semilla * 40 + i;
      const x = x0 + (i + azar(k) * 0.6) * ((x1 - x0) / n);
      return <Arbol key={i} x={x} y={base + azar(k + 1) * 30} s={s * (0.75 + azar(k + 2) * 0.5)} copa={copa} tipo={tipo} viento={viento} />;
    })}
  </g>
);

// Fila de edificios. ventanas encendidas según `noche` (0–1).
export const Edificios = ({ base = 1350, n = 8, alto = 600, ancho = 190, color = '#5d7393', ventana = '#bfe3ff', noche = 0,
  semilla = 5, x0 = -500, x1 = 1580, dano = 0 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const k = semilla * 70 + i;
      const w = ancho * (0.7 + azar(k) * 0.6);
      const h = alto * (0.45 + azar(k + 1) * 0.75);
      const x = x0 + i * ((x1 - x0) / n);
      const filas = Math.floor(h / 70);
      const cols = Math.max(2, Math.floor(w / 55));
      const inclina = dano * (azar(k + 9) - 0.5) * 14;
      return (
        <g key={i} transform={`rotate(${inclina} ${x + w / 2} ${base})`}>
          <rect x={x} y={base - h} width={w} height={h + 400} fill={color} />
          <rect x={x} y={base - h} width={w * 0.18} height={h + 400} fill="#000" opacity="0.12" />
          {Array.from({ length: filas * cols }, (_, j) => {
            const fx = j % cols;
            const fy = Math.floor(j / cols);
            const on = noche > 0 ? azar(k * 31 + j) < 0.55 : true;
            return <rect key={j} x={x + 16 + fx * ((w - 32) / cols)} y={base - h + 26 + fy * 70} width={(w - 32) / cols - 14} height="40" rx="4"
              fill={ventana} opacity={noche > 0 ? (on ? 0.9 : 0.12) : 0.55} />;
          })}
        </g>
      );
    })}
  </g>
);

export const Suelo = ({ y = 1500, color = '#3d4a5c', borde = '#55657c' }) => (
  <g>
    <rect x="-1500" y={y} width="4080" height="3000" fill={color} />
    <rect x="-1500" y={y} width="4080" height="16" fill={borde} />
  </g>
);

export const Agua = ({ t, y = 1450, color = '#2a7fd4', espuma = '#bfe6ff', ola = 22, vel = 1.6 }) => {
  let d = `M -1500 ${y}`;
  for (let x = -1500; x <= 2580; x += 60) d += ` L ${x} ${y + Math.sin(x / 90 + t * vel * 2) * ola}`;
  d += ' L 2580 4000 L -1500 4000 Z';
  return (
    <g>
      <path d={d} fill={color} />
      <path d={d} fill="none" stroke={espuma} strokeWidth="8" opacity="0.7" />
    </g>
  );
};
