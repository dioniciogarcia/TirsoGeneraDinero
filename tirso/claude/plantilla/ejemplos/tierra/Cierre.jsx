import React from 'react';
import { Lienzo } from './Capa';
import { FONDO, T } from './Base';
import { Tierra } from './Tierra';
import { azar, clave, lim, miles, pop, prog } from './util';

// 13. Primera persona: tu celular mostrando este mismo video
export const Telefono = ({ t }) => {
  const sube = clave(t, [[52.4, 500], [53.1, 0]]);
  const vel = Math.round(clave(t, [[53.4, 0], [54.6, 1670]]));
  return (
    <Lienzo>
      <defs>
        <radialGradient id="cuarto" cx="0.5" cy="0.4" r="0.8"><stop offset="0" stopColor="#3a2c4f" /><stop offset="1" stopColor="#0d0a16" /></radialGradient>
      </defs>
      <rect x="-3000" y="-3000" width="7080" height="7920" fill="url(#cuarto)" />
      {[...Array(10)].map((_, i) => <circle key={i} cx={azar(i) * 1080} cy={500 + azar(i + 3) * 1300} r={40 + azar(i + 5) * 80} fill="#ffb86b" opacity="0.05" />)}
      <g transform={`translate(0 ${sube})`}>
        {/* mano */}
        <path d="M 250 1900 q -40 -260 40 -420 l 60 -60 q 40 -30 60 20 l -20 120 Z" fill="#d99a6c" />
        <path d="M 830 1900 q 40 -300 -20 -460 q -30 -40 -60 0 l 0 200 Z" fill="#d99a6c" />
        {/* celular */}
        <rect x="290" y="760" width="500" height="1000" rx="60" fill="#0b0d14" stroke="#3d4760" strokeWidth="10" />
        <rect x="314" y="790" width="452" height="940" rx="40" fill="#050810" />
        <g clipPath="url(#pantallaTel)">
          <defs><clipPath id="pantallaTel"><rect x="314" y="790" width="452" height="940" rx="40" /></clipPath></defs>
          {[...Array(40)].map((_, i) => <circle key={i} cx={320 + azar(i) * 440} cy={800 + azar(i + 9) * 920} r={1 + azar(i + 2) * 2} fill="#fff" opacity="0.6" />)}
          <Tierra cx={540} cy={1190} r={170} rot={(t - 52) * 90} id="t5" sombra={0.6} />
          {/* tú, un puntito en el ecuador */}
          <circle cx="540" cy="1190" r="12" fill="#ff8a3d" stroke="#fff" strokeWidth="4" />
          <T x="540" y="1160" fontSize="30" fill="#fff">tú</T>
          <g style={{ transform: `scale(${pop(t, 53.35, 0.4)})`, transformOrigin: '540px 1520px' }}>
            <rect x="350" y="1470" width="380" height="110" rx="24" fill="#0f1a33" stroke="#ff8a3d" strokeWidth="5" />
            <T x="540" y="1546" fontSize="60" fill="#ff8a3d">{`${miles(vel)} km/h`}</T>
          </g>
          <rect x="330" y="1690" width="420" height="8" rx="4" fill="#3d4760" />
          <rect x="330" y="1690" width={420 * prog(t, 52.4, 56)} height="8" rx="4" fill="#e9364f" />
        </g>
        <rect x="490" y="776" width="100" height="16" rx="8" fill="#1b2232" />
      </g>
    </Lienzo>
  );
};

// 14. El amigo que "nunca se mueve" (en el sofá)… a 1.670 km/h
export const Sofa = ({ t }) => {
  const corre = (t - 55.9) * 1400;
  return (
    <Lienzo>
      <defs>
        <linearGradient id="sala" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a3a6b" /><stop offset="1" stopColor="#2a2040" /></linearGradient>
      </defs>
      <rect x="-3000" y="-3000" width="7080" height="7920" fill="url(#sala)" />
      {/* ventana con la ciudad pasando a toda velocidad */}
      <rect x="140" y="640" width="800" height="440" rx="20" fill="#7ec8ff" stroke="#e8ecf3" strokeWidth="16" />
      <g clipPath="url(#vent)">
        <defs><clipPath id="vent"><rect x="148" y="648" width="784" height="424" rx="14" /></clipPath></defs>
        {[...Array(12)].map((_, i) => {
          const x = ((i * 160 - corre) % 1920 + 1920) % 1920 - 200;
          return <rect key={i} x={x} y={1080 - 140 - azar(i) * 220} width="120" height="400" fill="#5d7393" />;
        })}
        {[...Array(8)].map((_, i) => <line key={`l${i}`} x1={((i * 220 - corre * 1.6) % 1300 + 1300) % 1300 - 100} y1={700 + i * 45} x2={((i * 220 - corre * 1.6) % 1300 + 1300) % 1300 + 80} y2={700 + i * 45} stroke="#fff" strokeWidth="5" opacity="0.6" />)}
      </g>
      <line x1="540" y1="640" x2="540" y2="1080" stroke="#e8ecf3" strokeWidth="12" />
      {/* sofá */}
      <rect x="100" y="1240" width="880" height="260" rx="60" fill="#e9576b" />
      <rect x="140" y="1180" width="800" height="160" rx="50" fill="#f27a8b" />
      <rect x="60" y="1220" width="110" height="300" rx="50" fill="#d94a5e" /><rect x="910" y="1220" width="110" height="300" rx="50" fill="#d94a5e" />
      {/* amigo acostado */}
      <g transform="translate(540 1250)">
        <rect x="-300" y="-70" width="420" height="110" rx="55" fill="#4f9dff" />
        <rect x="100" y="-40" width="200" height="60" rx="30" fill="#2b3a67" />
        <circle cx="-320" cy="-90" r="56" fill="#c68a5e" />
        <path d="M -370 -110 q 40 -50 100 -10 q -30 -6 -50 -2 q -30 6 -50 12 Z" fill="#2b1a12" />
        <path d="M -340 -96 h 14 M -305 -96 h 14" stroke="#1b1410" strokeWidth="5" strokeLinecap="round" />
        <path d="M -335 -66 q 15 8 30 0" stroke="#1b1410" strokeWidth="4" fill="none" />
        <rect x="-150" y="-110" width="70" height="40" rx="8" fill="#1b2232" transform="rotate(-10 -115 -90)" />
        <T x="-220" y={-190 - ((t * 30) % 30)} fontSize="54" fill="#cfd8ea" opacity="0.8">z</T>
      </g>
      {/* líneas de velocidad detrás de todo */}
      {[...Array(10)].map((_, i) => {
        const p = ((t * 2 + azar(i)) % 1);
        return <line key={i} x1={1180 - p * 1500} y1={1120 + azar(i + 2) * 420} x2={1180 - p * 1500 + 160} y2={1120 + azar(i + 2) * 420} stroke="#fff" strokeWidth="6" opacity={0.5 * (1 - p)} strokeLinecap="round" />;
      })}
      <g style={{ transform: `scale(${pop(t, 57.4, 0.4)}) rotate(-6deg)`, transformOrigin: '540px 1610px' }}>
        <rect x="190" y="1560" width="700" height="110" rx="55" fill="#0f1a33" stroke="#ff8a3d" strokeWidth="5" />
        <T x="540" y="1634" fontSize="42" fill="#ff8a3d">«sin moverse»: 1.670 km/h</T>
      </g>
    </Lienzo>
  );
};
