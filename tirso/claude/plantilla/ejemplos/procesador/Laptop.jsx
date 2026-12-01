import React from 'react';
import { Lienzo } from './Capa';
import { azar, lim, mezcla } from './util';
import { FUENTE } from './Paneles';

// Habitación de noche con escritorio.
export const Cuarto = ({ t }) => (
  <Lienzo>
    <defs>
      <linearGradient id="pared" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1a2b55" /><stop offset="1" stopColor="#0c1631" />
      </linearGradient>
      <radialGradient id="lampara" cx="0.5" cy="0" r="1">
        <stop offset="0" stopColor="#ffd98a" stopOpacity="0.55" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="mesa" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6b4a37" /><stop offset="1" stopColor="#3a271e" />
      </linearGradient>
    </defs>
    <rect x="-3000" y="-3000" width="7080" height="7920" fill="url(#pared)" />
    {/* Ventana con luna */}
    <rect x="70" y="520" width="250" height="300" rx="14" fill="#081028" stroke="#2c4378" strokeWidth="10" />
    <line x1="195" y1="520" x2="195" y2="820" stroke="#2c4378" strokeWidth="8" />
    <line x1="70" y1="670" x2="320" y2="670" stroke="#2c4378" strokeWidth="8" />
    <circle cx="255" cy="590" r="34" fill="#f3f0d8" />
    <circle cx="242" cy="582" r="34" fill="#081028" />
    {[...Array(9)].map((_, i) => (
      <circle key={i} cx={90 + azar(i) * 220} cy={540 + azar(i + 20) * 260} r={2 + azar(i + 5) * 2.5}
        fill="#fff" opacity={0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i))} />
    ))}
    {/* Lámpara */}
    <path d="M 760 1330 L 1150 1330 L 1010 640 L 900 640 Z" fill="url(#lampara)" />
    <path d="M 900 560 L 1010 560 L 1050 650 L 860 650 Z" fill="#ffcf6b" />
    <rect x="948" y="650" width="14" height="680" fill="#20283d" />
    {/* Escritorio */}
    <rect x="-3000" y="1330" width="7080" height="3000" fill="url(#mesa)" />
    <rect x="-3000" y="1330" width="7080" height="10" fill="#8a6650" />
    {/* Taza */}
    <rect x="960" y="1250" width="80" height="90" rx="12" fill="#e9576b" />
    <path d="M 1040 1270 q 30 0 30 25 q 0 25 -30 25" stroke="#e9576b" strokeWidth="10" fill="none" />
    {[0, 1].map((i) => (
      <path key={i} d={`M ${985 + i * 28} 1235 q 12 -25 0 -50 q -12 -25 0 -50`} stroke="#ffffff" strokeOpacity={0.25 + 0.2 * Math.sin(t * 3 + i)}
        strokeWidth="6" fill="none" strokeLinecap="round" transform={`translate(0 ${-((t * 30 + i * 20) % 20)})`} />
    ))}
  </Lienzo>
);

// Portátil vista 3/4. `xray` 0–1 muestra el interior (placa, chip, ventilador).
// `calor` 0–1 colorea el chip; `aspas` = ángulo del ventilador.
export const Laptop = ({ t, xray = 0, calor = 0, aspas = 0, brillo = 0, pantalla = null }) => {
  const teclas = [];
  for (let r = 0; r < 4; r++) {
    const y0 = 1155 + r * 42;
    const f = (y0 - 1135) / 285;
    const xl = 250 - 100 * f + 26; const xr = 830 + 100 * f - 26;
    const w = (xr - xl) / 12;
    for (let c = 0; c < 12; c++) {
      teclas.push(<rect key={r * 12 + c} x={xl + c * w + 3} y={y0} width={w - 6} height={34} rx={6} fill="#eef1f6" stroke="#aeb7c8" strokeWidth={2} />);
    }
  }
  const colorChip = calor > 0 ? mezcla('#39d0ff', '#ff4b2b', calor) : '#39d0ff';
  const base = 'M 250 1135 L 830 1135 L 930 1420 L 150 1420 Z';
  return (
    <Lienzo>
      <defs>
        <clipPath id="pantallaClip"><rect x="262" y="752" width="556" height="366" rx="10" /></clipPath>
        <clipPath id="baseClip"><path d={base} /></clipPath>
        <radialGradient id="halo"><stop offset="0" stopColor={colorChip} stopOpacity="0.9" /><stop offset="1" stopColor={colorChip} stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="540" cy="1430" rx="440" ry="40" fill="#000" opacity="0.35" />
      {/* Pantalla */}
      <rect x="240" y="730" width="600" height="410" rx="26" fill="#1b2232" />
      <rect x="262" y="752" width="556" height="366" rx="10" fill="#0b1630" />
      <g clipPath="url(#pantallaClip)">{pantalla}</g>
      <rect x="262" y="752" width="556" height="366" rx="10" fill="none" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="3" />
      {/* Base normal */}
      <path d={base} fill="#d3d9e5" />
      <g opacity={1 - xray}>
        {teclas}
        <rect x="468" y="1330" width="144" height="76" rx="12" fill="#c4cbd9" stroke="#aeb7c8" strokeWidth="2" />
      </g>
      {/* Rayos X */}
      <g opacity={xray}>
        <path d={base} fill="#05203d" stroke="#4fd2ff" strokeWidth="4" />
        <g clipPath="url(#baseClip)">
          {[...Array(14)].map((_, i) => (
            <line key={i} x1={150 + i * 60} y1="1135" x2={150 + i * 60} y2="1420" stroke="#4fd2ff" strokeOpacity="0.08" strokeWidth="2" />
          ))}
          <path d="M 300 1160 L 780 1160 L 820 1300 L 260 1300 Z" fill="#0b4a3a" stroke="#2fd27a" strokeWidth="3" />
          {[...Array(10)].map((_, i) => {
            const y = 1180 + i * 12;
            return <path key={i} d={`M ${320 + i * 4} ${y} L ${470} ${y} L ${490} ${1235}`} stroke="#ffd23f" strokeOpacity="0.5" strokeWidth="2" fill="none" />;
          })}
          {[...Array(10)].map((_, i) => {
            const y = 1180 + i * 12;
            return <path key={i} d={`M ${760 - i * 4} ${y} L ${610} ${y} L ${590} ${1235}`} stroke="#ffd23f" strokeOpacity="0.5" strokeWidth="2" fill="none" />;
          })}
          {/* Memoria */}
          <rect x="330" y="1240" width="110" height="34" rx="4" fill="#123a66" stroke="#4fd2ff" strokeWidth="2" />
          <rect x="330" y="1180" width="110" height="34" rx="4" fill="#123a66" stroke="#4fd2ff" strokeWidth="2" />
          {/* Batería */}
          <rect x="230" y="1318" width="620" height="86" rx="10" fill="none" stroke="#4fd2ff" strokeOpacity="0.6" strokeWidth="3" strokeDasharray="12 8" />
          <text x="540" y="1372" textAnchor="middle" fontFamily={FUENTE} fontWeight="700" fontSize="28" fill="#4fd2ff" opacity="0.6">BATERÍA</text>
          {/* Ventilador */}
          <circle cx="725" cy="1232" r="58" fill="#081a30" stroke="#4fd2ff" strokeWidth="3" />
          <g transform={`rotate(${aspas} 725 1232)`}>
            {[...Array(7)].map((_, i) => (
              <path key={i} d="M 725 1232 q 10 -30 0 -52 q -22 14 0 52" fill="#4fd2ff" fillOpacity="0.75" transform={`rotate(${i * 51.4} 725 1232)`} />
            ))}
          </g>
          <circle cx="725" cy="1232" r="10" fill="#4fd2ff" />
        </g>
        {/* Chip */}
        <circle cx="540" cy="1235" r={90 + 18 * brillo} fill="url(#halo)" opacity={0.35 + 0.65 * brillo} />
        <rect x="502" y="1197" width="76" height="76" rx="8" fill="#0e1a2c" stroke={colorChip} strokeWidth="5" />
        <rect x="517" y="1212" width="46" height="46" rx="4" fill={colorChip} opacity={0.5 + 0.5 * brillo} />
      </g>
    </Lienzo>
  );
};
