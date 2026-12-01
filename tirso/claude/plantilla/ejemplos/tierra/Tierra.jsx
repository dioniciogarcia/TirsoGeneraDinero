import React from 'react';
import { azar, lim } from './util';

// Continentes aproximados: [longitud, latitud, rx, ry] (rx, ry para un planeta de radio 300).
const CONTINENTES = [
  [-100, 48, 62, 50], [-110, 30, 40, 30], [-95, 15, 22, 26], [-62, -12, 46, 58], [-66, -40, 24, 34], [-45, 70, 40, 18],
  [12, 50, 40, 24], [30, 58, 50, 22], [18, 8, 55, 62], [28, -22, 36, 34], [46, -18, 10, 22],
  [90, 52, 115, 44], [105, 28, 52, 36], [78, 20, 24, 30], [120, 5, 40, 14], [134, -25, 42, 26], [140, 40, 12, 24],
];
const NUBES = [...Array(14)].map((_, i) => [azar(i) * 360 - 180, (azar(i + 9) - 0.5) * 140, 30 + azar(i + 4) * 50, 8 + azar(i + 2) * 10]);

const proyectar = (lon, lat, rot, r) => {
  const l = ((lon - rot) * Math.PI) / 180;
  const f = (lat * Math.PI) / 180;
  return { x: r * Math.cos(f) * Math.sin(l), y: -r * Math.sin(f), z: Math.cos(f) * Math.cos(l) };
};

// rot: grados de giro. luz: dirección del sol (-1 izquierda … 1 derecha); sombra 0–1.
// achat: >1 aplana (bulto en el ecuador). polar: 0 normal, 1 océanos en los polos.
export const Tierra = ({ cx, cy, r, rot = 0, id = 't', sombra = 0.75, luz = -1, achat = 1, polar = 0, nubes = 1, brillo = 1 }) => {
  const s = r / 300;
  const rx = r * achat; const ry = r / achat;
  const tierra = polar > 0 ? '#7f9b4a' : '#46a35a';
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-mar`} cx="0.42" cy="0.38" r="0.75">
          <stop offset="0" stopColor="#3fa0ff" /><stop offset="0.7" stopColor="#1554b8" /><stop offset="1" stopColor="#0a2a6b" />
        </radialGradient>
        <radialGradient id={`${id}-atm`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.82" stopColor="#6cc4ff" stopOpacity="0" /><stop offset="0.9" stopColor="#6cc4ff" stopOpacity={0.55 * brillo} /><stop offset="1" stopColor="#6cc4ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-sombra`} x1={luz < 0 ? '0' : '1'} y1="0" x2={luz < 0 ? '1' : '0'} y2="0">
          <stop offset="0.35" stopColor="#000814" stopOpacity="0" /><stop offset="0.75" stopColor="#000814" stopOpacity={sombra * 0.75} /><stop offset="1" stopColor="#000814" stopOpacity={sombra} />
        </linearGradient>
        <clipPath id={`${id}-clip`}><ellipse cx={cx} cy={cy} rx={rx} ry={ry} /></clipPath>
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx * 1.16} ry={ry * 1.16} fill={`url(#${id}-atm)`} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}-mar)`} />
      <g clipPath={`url(#${id}-clip)`}>
        {polar > 0 ? (
          <g>
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={tierra} opacity={polar} />
            {[...Array(10)].map((_, i) => <ellipse key={i} cx={cx + (azar(i) - 0.5) * rx * 1.6} cy={cy + (azar(i + 3) - 0.5) * ry * 0.5} rx={60 * s} ry={20 * s} fill="#c9a45c" opacity={0.6 * polar} />)}
            <path d={`M ${cx - rx} ${cy - ry * (0.35 + 0.0)} ${[...Array(9)].map((_, i) => `Q ${cx - rx + (i + 0.5) * rx / 4.5} ${cy - ry * 0.35 + (i % 2 ? 14 : -14) * s} ${cx - rx + (i + 1) * rx / 4.5} ${cy - ry * 0.35}`).join(' ')} L ${cx + rx} ${cy - ry * 1.2} L ${cx - rx} ${cy - ry * 1.2} Z`}
              fill={`url(#${id}-mar)`} opacity={polar} />
            <path d={`M ${cx - rx} ${cy + ry * 0.38} ${[...Array(9)].map((_, i) => `Q ${cx - rx + (i + 0.5) * rx / 4.5} ${cy + ry * 0.38 + (i % 2 ? -14 : 14) * s} ${cx - rx + (i + 1) * rx / 4.5} ${cy + ry * 0.38}`).join(' ')} L ${cx + rx} ${cy + ry * 1.2} L ${cx - rx} ${cy + ry * 1.2} Z`}
              fill={`url(#${id}-mar)`} opacity={polar} />
          </g>
        ) : null}
        <g opacity={1 - polar}>
          {CONTINENTES.map(([lon, lat, a, b], i) => {
            const p = proyectar(lon, lat, rot, r);
            if (p.z < -0.15) return null;
            const k = Math.max(0.05, p.z);
            return <ellipse key={i} cx={cx + p.x * achat} cy={cy + p.y / achat} rx={a * 1.45 * s * k} ry={b * 1.4 * s} fill={tierra} stroke="#2f8a46" strokeWidth={3 * s} opacity={lim(p.z * 3 + 0.5)} />;
          })}
        </g>
        {nubes > 0 ? NUBES.map(([lon, lat, a, b], i) => {
          const p = proyectar(lon, lat, rot * 1.15 + 20, r);
          if (p.z < 0) return null;
          return <ellipse key={`n${i}`} cx={cx + p.x * achat} cy={cy + p.y / achat} rx={a * s * Math.max(0.1, p.z)} ry={b * s} fill="#ffffff" opacity={0.55 * nubes * lim(p.z * 3)} />;
        }) : null}
        <ellipse cx={cx - rx * 0.35} cy={cy - ry * 0.4} rx={rx * 0.45} ry={ry * 0.3} fill="#ffffff" opacity="0.08" />
        <rect x={cx - rx} y={cy - ry} width={rx * 2} height={ry * 2} fill={`url(#${id}-sombra)`} />
      </g>
    </g>
  );
};

export const Estrellas = ({ t, n = 120, vel = 6, semilla = 0 }) => (
  <g>
    {[...Array(n)].map((_, i) => {
      const x = (((azar(i + semilla) * 1600 - t * vel * (0.3 + azar(i + 5)) ) % 1600) + 1600) % 1600 - 260;
      return <circle key={i} cx={x} cy={azar(i + 50 + semilla) * 2100 - 90} r={0.8 + azar(i + 7) * 2.4} fill="#fff" opacity={0.25 + 0.6 * Math.abs(Math.sin(t * 1.5 + i))} />;
    })}
  </g>
);

export const Sol = ({ x, y, r = 120, t = 0 }) => (
  <g>
    <defs>
      <radialGradient id="solHalo"><stop offset="0" stopColor="#fff3c4" stopOpacity="0.9" /><stop offset="0.35" stopColor="#ffc85a" stopOpacity="0.45" /><stop offset="1" stopColor="#ff8a3d" stopOpacity="0" /></radialGradient>
    </defs>
    <circle cx={x} cy={y} r={r * 3.2} fill="url(#solHalo)" />
    {[...Array(12)].map((_, i) => (
      <rect key={i} x={x - 6} y={y - r * 1.8} width="12" height={r * 0.5} rx="6" fill="#ffd878" opacity="0.5"
        transform={`rotate(${i * 30 + t * 8} ${x} ${y})`} />
    ))}
    <circle cx={x} cy={y} r={r} fill="#fff1b8" />
  </g>
);
