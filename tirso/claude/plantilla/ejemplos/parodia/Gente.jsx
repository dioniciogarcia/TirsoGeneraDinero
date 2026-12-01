import React from 'react';
import { FUENTE } from './Paneles';

export const T = (props) => <text fontFamily={FUENTE} fontWeight="700" textAnchor="middle" {...props} />;

// Pepe de lado, caminando. fase = ciclo de paso (radianes); mov 0–1 cuánto mueve piernas.
export const Pepe = ({ x, y, s = 1, fase = 0, mov = 1, sombra = 1, color = null, expr = 'normal' }) => {
  const a = Math.sin(fase) * 32 * mov;
  const piel = color || '#c68a5e';
  const sil = !!color;
  const rebote = Math.abs(Math.cos(fase)) * 8 * mov;
  const pierna = (ang, adelante) => (
    <g transform={`rotate(${ang} 0 -150)`}>
      <rect x="-16" y="-150" width="32" height="140" rx="14" fill={sil ? color : '#2b3a67'} />
      <path d="M -24 -14 h 62 q 14 0 14 14 v 10 h -82 Z" fill={sil ? color : adelante ? '#ffffff' : '#e8ecf3'} stroke={sil ? 'none' : '#c9d0dc'} strokeWidth="4" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y - rebote}) scale(${s})`}>
      {sombra ? <ellipse cx="0" cy={rebote / s} rx="80" ry="14" fill="#000" opacity="0.22" /> : null}
      {pierna(-a, false)}
      {/* brazo de atrás */}
      <g transform={`rotate(${a * 0.9} 0 -290)`}><rect x="-13" y="-290" width="26" height="120" rx="13" fill={sil ? color : '#1f9e6b'} /></g>
      {pierna(a, true)}
      {/* torso: sudadera */}
      <rect x="-52" y="-320" width="104" height="180" rx="40" fill={sil ? color : '#2fc785'} />
      {!sil ? <rect x="-42" y="-205" width="84" height="40" rx="14" fill="#25a56e" /> : null}
      {/* cabeza */}
      <circle cx="6" cy="-370" r="58" fill={piel} />
      {!sil ? (
        <>
          <path d="M -54 -392 q 60 -80 120 -10 l 46 8 q 6 10 -6 14 l -160 4 Z" fill="#e9364f" />
          <rect x="-56" y="-398" width="122" height="20" rx="10" fill="#c2213a" />
          <circle cx="34" cy="-366" r="8" fill="#1b1410" />
          <circle cx="37" cy="-369" r="3" fill="#fff" />
          {expr === 'shock' ? <ellipse cx="38" cy="-332" rx="10" ry="13" fill="#5a1f1f" /> : <path d="M 22 -334 q 14 10 28 0" stroke="#1b1410" strokeWidth="5" fill="none" strokeLinecap="round" />}
          <ellipse cx="-30" cy="-366" rx="12" ry="16" fill="#b07549" />
        </>
      ) : null}
      {/* brazo de adelante */}
      <g transform={`rotate(${-a * 0.9} 0 -290)`}>
        <rect x="-13" y="-290" width="26" height="120" rx="13" fill={sil ? color : '#2fc785'} />
        <circle cx="0" cy="-168" r="16" fill={piel} />
      </g>
    </g>
  );
};

// Persona de frente genérica.
export const Persona = ({ x, y, s = 1, piel = '#e0a87a', pelo = '#2b1a12', ropa = '#4f86ff', moño = false, cara = 'feliz', t = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-60" y="-210" width="120" height="210" rx="46" fill={ropa} />
    <circle cx="0" cy="-270" r="62" fill={piel} />
    <path d="M -64 -280 q 0 -70 64 -70 q 64 0 64 70 q -20 -40 -64 -40 q -44 0 -64 40 Z" fill={pelo} />
    {moño ? <circle cx="0" cy="-345" r="30" fill={pelo} /> : null}
    {cara === 'llora' ? (
      <>
        <path d="M -34 -280 q 12 -12 24 0 M 10 -280 q 12 -12 24 0" stroke="#1b1410" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M -30 -242 q 30 34 60 0 Z" fill="#5a1f1f" />
        {[-1, 1].map((d) => [...Array(6)].map((_, i) => {
          const p = ((t * 1.6 + i / 6) % 1);
          return <circle key={`${d}${i}`} cx={d * (22 + p * 170)} cy={-272 - 90 * p + 260 * p * p} r={9 - p * 3} fill="#6cc4ff" />;
        }))}
      </>
    ) : cara === 'wow' ? (
      <>
        <circle cx="-22" cy="-278" r="9" fill="#1b1410" /><circle cx="22" cy="-278" r="9" fill="#1b1410" />
        <ellipse cx="0" cy="-238" rx="16" ry="20" fill="#5a1f1f" />
      </>
    ) : (
      <>
        <circle cx="-22" cy="-278" r="8" fill="#1b1410" /><circle cx="22" cy="-278" r="8" fill="#1b1410" />
        <path d="M -24 -244 q 24 22 48 0" stroke="#1b1410" strokeWidth="6" fill="none" strokeLinecap="round" />
      </>
    )}
  </g>
);
