import React from 'react';
import { Lienzo } from './Capa';
import { FUENTE } from './Paneles';
import { azar, lim, mezcla } from './util';

export const FONDO = (c) => <rect x="-3000" y="-3000" width="7080" height="7920" fill={c} />;
export const T = (props) => <text fontFamily={FUENTE} fontWeight="700" textAnchor="middle" {...props} />;

// Cocina: pared cálida, azulejos y encimera de mármol.
export const Cocina = ({ t }) => (
  <Lienzo>
    <defs>
      <linearGradient id="paredC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a2c1c" /><stop offset="1" stopColor="#2a180f" /></linearGradient>
      <linearGradient id="marmol" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#efe8dc" /><stop offset="1" stopColor="#cfc4b2" /></linearGradient>
      <radialGradient id="luzC" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stopColor="#ffcf8a" stopOpacity="0.28" /><stop offset="1" stopColor="#ffcf8a" stopOpacity="0" /></radialGradient>
    </defs>
    <rect x="-3000" y="-3000" width="7080" height="7920" fill="url(#paredC)" />
    {[...Array(14)].map((_, i) => [...Array(9)].map((__, j) => (
      <rect key={`${i}-${j}`} x={-60 + i * 90} y={560 + j * 90} width="84" height="84" rx="8" fill="#ffffff" opacity={0.035 + 0.02 * ((i + j) % 2)} />
    )))}
    <rect x="-400" y="0" width="1880" height="1920" fill="url(#luzC)" />
    <rect x="-3000" y="1400" width="7080" height="3000" fill="url(#marmol)" />
    <path d="M -100 1520 q 300 60 520 10 t 700 70 M 100 1700 q 200 -40 420 20 t 600 -30" stroke="#b9ad99" strokeWidth="4" fill="none" opacity="0.6" />
    <rect x="-3000" y="1400" width="7080" height="12" fill="#fff" opacity="0.7" />
  </Lienzo>
);

// Galleta con cara. expr: 'feliz' | 'no' | 'asco' | 'wow'. salada: 0→1 la convierte en galleta salada (cracker).
const CHISPAS = [[-90, -60, 26], [60, -80, 30], [-20, 30, 24], [110, 40, 22], [-120, 70, 20], [30, 130, 26], [-60, 150, 18], [140, -10, 16], [-150, -10, 18], [0, -150, 20]];
export const Galleta = ({ t, x = 540, y = 1180, r = 230, expr = 'feliz', salada = 0, giro = 0, montana = 0 }) => {
  const parpadeo = (t % 3.1) < 0.12 ? 0.15 : 1;
  const ojoY = y - 30;
  const boca = {
    feliz: `M ${x - 55} ${y + 40} q 55 60 110 0`,
    wow: `M ${x - 35} ${y + 45} a 35 40 0 1 0 70 0 a 35 40 0 1 0 -70 0`,
    no: `M ${x - 50} ${y + 60} q 50 -20 100 0`,
    asco: `M ${x - 60} ${y + 60} q 20 -25 40 0 q 20 25 40 0 q 20 -25 40 0`,
  }[expr];
  return (
    <g transform={`rotate(${giro} ${x} ${y + r})`}>
      <ellipse cx={x} cy={y + r - 6} rx={r * 0.9} ry="26" fill="#000" opacity="0.25" />
      <g opacity={1 - salada}>
        <circle cx={x} cy={y} r={r} fill="#c98a45" />
        <circle cx={x} cy={y - 8} r={r - 16} fill="#e0a85e" />
        {[...Array(18)].map((_, i) => (
          <circle key={i} cx={x + Math.cos(i * 2.3) * r * 0.75 * azar(i)} cy={y + Math.sin(i * 2.3) * r * 0.75 * azar(i)} r="5" fill="#b8793a" opacity="0.6" />
        ))}
        {CHISPAS.map(([dx, dy, rr], i) => (
          <path key={i} d={`M ${x + dx - rr} ${y + dy} q ${rr * 0.2} ${-rr * 1.1} ${rr} ${-rr * 0.9} q ${rr * 0.9} ${rr * 0.2} ${rr * 0.8} ${rr * 1.1} q ${-rr * 0.6} ${rr * 0.8} ${-rr * 1.6} ${rr * 0.3} Z`} fill="#4a2414" />
        ))}
      </g>
      {salada > 0 ? (
        <g opacity={salada}>
          <rect x={x - r} y={y - r} width={r * 2} height={r * 2} rx="28" fill="#e8c27e" stroke="#c99a4e" strokeWidth="10" />
          {[...Array(5)].map((_, i) => [...Array(5)].map((__, j) => (
            <circle key={`${i}${j}`} cx={x - r + 70 + i * ((r * 2 - 140) / 4)} cy={y - r + 70 + j * ((r * 2 - 140) / 4)} r="8" fill="#b8863f" />
          )))}
          {[...Array(30)].map((_, i) => <rect key={i} x={x - r + 20 + azar(i) * (r * 2 - 40)} y={y - r + 20 + azar(i + 9) * (r * 2 - 40)} width="9" height="9" fill="#fff" transform={`rotate(${i * 37} ${x} ${y})`} />)}
        </g>
      ) : null}
      {montana > 0 ? (
        <g>
          <path d={`M ${x - 200 * montana} ${y - r + 30} Q ${x} ${y - r - 260 * montana} ${x + 200 * montana} ${y - r + 30} Z`} fill="#ffffff" />
          {[...Array(20)].map((_, i) => <rect key={i} x={x - 160 * montana + azar(i) * 320 * montana} y={y - r - 160 * montana * azar(i + 3)} width="10" height="10" fill="#dfe6f0" />)}
        </g>
      ) : null}
      {/* Cara */}
      <ellipse cx={x - 65} cy={ojoY} rx="30" ry={34 * parpadeo} fill="#fff" />
      <ellipse cx={x + 65} cy={ojoY} rx="30" ry={34 * parpadeo} fill="#fff" />
      {parpadeo > 0.5 ? <><circle cx={x - 58} cy={ojoY + 6} r="15" fill="#1b1410" /><circle cx={x + 72} cy={ojoY + 6} r="15" fill="#1b1410" />
        <circle cx={x - 52} cy={ojoY} r="5" fill="#fff" /><circle cx={x + 78} cy={ojoY} r="5" fill="#fff" /></> : null}
      {expr === 'asco' ? <path d={`M ${x - 100} ${ojoY - 55} l 60 15 M ${x + 100} ${ojoY - 55} l -60 15`} stroke="#1b1410" strokeWidth="10" strokeLinecap="round" /> : null}
      <path d={boca} stroke="#1b1410" strokeWidth="10" fill={expr === 'wow' ? '#5a1f1f' : 'none'} strokeLinecap="round" strokeLinejoin="round" />
      {expr === 'asco' ? <path d={`M ${x + 10} ${y + 62} q 15 45 35 5`} fill="#ff7e9a" stroke="#1b1410" strokeWidth="6" /> : null}
      <circle cx={x - 120} cy={y + 30} r="22" fill="#ff7e6b" opacity="0.35" /><circle cx={x + 120} cy={y + 30} r="22" fill="#ff7e6b" opacity="0.35" />
    </g>
  );
};

// Salero. ang en grados (180 = boca abajo).
export const Salero = ({ x, y, ang = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${s})`}>
    <path d="M -70 -80 L 70 -80 L 85 130 Q 85 150 65 150 L -65 150 Q -85 150 -85 130 Z" fill="#dff1ff" fillOpacity="0.5" stroke="#ffffff" strokeWidth="6" />
    <path d="M -76 20 L 78 20 L 85 130 Q 85 150 65 150 L -65 150 Q -85 150 -85 130 Z" fill="#ffffff" opacity="0.95" />
    <path d="M -74 -80 Q -74 -150 0 -150 Q 74 -150 74 -80 Z" fill="#b9c3d6" stroke="#8e9ab3" strokeWidth="5" />
    {[-30, 0, 30, -15, 15].map((dx, i) => <circle key={i} cx={dx} cy={i < 3 ? -120 : -100} r="6" fill="#3d4760" />)}
    <T x="0" y="95" fontSize="54" fill="#8e9ab3">S</T>
  </g>
);

// --- Moléculas con cara ---
export const Azucar = ({ x, y, s = 1, triste = 0 }) => {
  const c = mezcla('#ff8cc6', '#8f7f8a', triste);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r="54" fill={c} opacity="0.25" />
      <circle r="38" fill={c} />
      <ellipse cx="-12" cy="-16" rx="10" ry="7" fill="#fff" opacity="0.7" />
      <circle cx="-12" cy="-2" r="5" fill="#2a0f1f" /><circle cx="12" cy="-2" r="5" fill="#2a0f1f" />
      <path d={triste > 0.5 ? 'M -12 20 q 12 -10 24 0' : 'M -12 12 q 12 14 24 0'} stroke="#2a0f1f" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  );
};

export const Amargo = ({ x, y, s = 1, op = 1, rot = 0 }) => {
  let d = '';
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2; const r = i % 2 ? 30 : 46;
    d += `${i ? 'L' : 'M'} ${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)} `;
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
      <path d={`${d}Z`} fill="#2fbf63" stroke="#16803c" strokeWidth="4" transform={`rotate(${rot})`} />
      <path d="M -20 -14 l 14 6 M 20 -14 l -14 6" stroke="#0d3a1c" strokeWidth="5" strokeLinecap="round" />
      <circle cx="-11" cy="-1" r="5" fill="#0d3a1c" /><circle cx="11" cy="-1" r="5" fill="#0d3a1c" />
      <path d="M -12 18 q 12 -10 24 0" stroke="#0d3a1c" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  );
};

export const Ion = ({ x, y, tipo = 'na', s = 1, op = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
    <circle r={tipo === 'na' ? 44 : 40} fill={tipo === 'na' ? '#4f9dff' : '#b9c3d6'} opacity="0.25" />
    <circle r={tipo === 'na' ? 28 : 32} fill={tipo === 'na' ? '#4f9dff' : '#8e9ab3'} />
    <T x="0" y="12" fontSize="38" fill="#fff">{tipo === 'na' ? '+' : '−'}</T>
  </g>
);

// Receptor en la membrana. tipo: 'd' | 's' | 'a'.
export const COLOR_REC = { d: '#ff7eb6', s: '#4f9dff', a: '#3fcf6e' };
export const NOMBRE_REC = { d: 'DULCE', s: 'SALADO', a: 'AMARGO' };
export const Receptor = ({ x, tipo, brillo = 0, tapado = 0, aparece = 1, t }) => {
  const c = COLOR_REC[tipo];
  const muesca = {
    d: `M ${x - 32} 1200 a 32 32 0 0 0 64 0 Z`,
    s: `M ${x - 26} 1200 h 52 v 40 h -52 Z`,
    a: `M ${x - 34} 1200 L ${x} 1244 L ${x + 34} 1200 Z`,
  }[tipo];
  return (
    <g style={{ transform: `scale(${aparece})`, transformOrigin: `${x}px 1300px` }}>
      {brillo > 0 ? <rect x={x - 80} y="1185" width="160" height="140" rx="40" fill={c} opacity={brillo * (0.35 + 0.15 * Math.sin(t * 14))} /> : null}
      <rect x={x - 62} y="1200" width="124" height="110" rx="26" fill={c} stroke={brillo > 0.5 ? '#fff' : mezcla(c, '#000000', 0.3)} strokeWidth="5" />
      <path d={muesca} fill="#24101f" />
      {tapado > 0 ? (
        <g opacity={tapado}>
          <circle cx={x + 50} cy="1210" r="20" fill="#ff4b5c" />
          <path d={`M ${x + 41} 1201 l 18 18 M ${x + 59} 1201 l -18 18`} stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
};

// Ítems con amargura escondida.
export const Cacao = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(-20)`}>
    <ellipse rx="70" ry="44" fill="#8a4b22" />
    {[-40, -15, 10, 35].map((dx) => <path key={dx} d={`M ${dx} -40 q 8 40 0 80`} stroke="#5c2e12" strokeWidth="6" fill="none" />)}
    <ellipse cx="-20" cy="-16" rx="20" ry="8" fill="#fff" opacity="0.2" />
  </g>
);
export const Cafe = ({ x, y, s = 1, t }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -55 -40 h 110 l -10 80 q -2 18 -20 18 h -50 q -18 0 -20 -18 Z" fill="#f4efe9" />
    <path d="M 52 -20 q 34 0 30 26 q -4 22 -36 20" stroke="#f4efe9" strokeWidth="10" fill="none" />
    <ellipse cx="0" cy="-40" rx="55" ry="12" fill="#3b1d0e" />
    {[0, 1].map((i) => <path key={i} d={`M ${-14 + i * 28} -60 q 12 -18 0 -36 q -12 -18 0 -36`} stroke="#fff" strokeOpacity="0.5" strokeWidth="6" fill="none"
      transform={`translate(0 ${-((t * 30 + i * 15) % 20)})`} strokeLinecap="round" />)}
  </g>
);
export const Limon = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(15)`}>
    <path d="M -80 10 q 80 -90 160 0 q -10 14 -24 6 q -56 -56 -112 0 q -14 8 -24 -6 Z" fill="#ffd23f" stroke="#e0a800" strokeWidth="5" />
    <path d="M -56 2 q 56 -50 112 0" stroke="#fff6c0" strokeWidth="10" fill="none" />
    {[...Array(6)].map((_, i) => <circle key={i} cx={-50 + i * 20} cy={-14 - Math.sin((i / 5) * Math.PI) * 26} r="3" fill="#e0a800" />)}
  </g>
);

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
