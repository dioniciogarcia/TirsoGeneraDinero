// Personaje caricatura (cabeza grande) con expresiones y acciones. (x, y) = pies.
import React from 'react';
import { Emoji } from './Emoji';

export const PERSONAJE = { piel: '#e8b48c', pelo: '#2b1d14', ropa: '#ff8a3d', pantalon: '#2b3a67', zapatos: '#f4f4f4' };

const BOCAS = {
  feliz: 'M -34 34 Q 0 70 34 34',
  sorpresa: null,
  miedo: 'M -30 50 Q 0 30 30 50',
  triste: 'M -28 54 Q 0 30 28 54',
  enojado: 'M -28 50 L 28 50',
  pensando: 'M -20 46 Q 10 40 30 48',
  neutral: 'M -24 44 L 24 44',
};

export const Personaje = ({ t, x = 540, y = 1600, s = 1, expresion = 'feliz', accion = 'hablar', colores = {}, objeto = '',
  mira = 0 }) => {
  const c = { ...PERSONAJE, ...colores };
  let dy = 0; let rot = 0; let dx = 0; let piernas = 0; let brazoD = -20; let brazoI = 20;
  if (accion === 'saltar') dy = -Math.abs(Math.sin(t * 5)) * 120;
  if (accion === 'correr') { piernas = Math.sin(t * 16) * 32; dy = -Math.abs(Math.sin(t * 16)) * 14; rot = 8; brazoD = -50 * Math.sin(t * 16); brazoI = 50 * Math.sin(t * 16); }
  if (accion === 'temblar') dx = Math.sin(t * 60) * 6;
  if (accion === 'señalar' || accion === 'senalar') brazoD = -110;
  if (accion === 'celebrar') { brazoD = -150 + Math.sin(t * 10) * 10; brazoI = 150 - Math.sin(t * 10) * 10; dy = -Math.abs(Math.sin(t * 6)) * 50; }
  if (accion === 'pensar') brazoD = -140;
  if (accion === 'sostener' || objeto) brazoD = Math.min(brazoD, -70);
  const respira = Math.sin(t * 2.4) * 4;
  const parpadeo = (t * 1.0 + 0.3) % 3.2 < 0.12;
  const habla = accion === 'hablar' ? 0.4 + 0.6 * Math.abs(Math.sin(t * 13)) : 0;
  const ojoY = expresion === 'sorpresa' || expresion === 'miedo' ? 1.25 : 1;
  const dormido = accion === 'dormir';
  return (
    <g transform={`translate(${x + dx} ${y + dy}) scale(${s}) rotate(${rot})`}>
      <ellipse cx="0" cy="6" rx="120" ry="22" fill="#000" opacity="0.22" style={{ filter: 'blur(4px)' }} />
      {/* piernas */}
      <g>
        <rect x="-50" y="-210" width="42" height="200" rx="20" fill={c.pantalon} transform={`rotate(${piernas} -29 -210)`} />
        <rect x="8" y="-210" width="42" height="200" rx="20" fill={c.pantalon} transform={`rotate(${-piernas} 29 -210)`} />
        <ellipse cx={-34 - piernas * 0.9} cy="-6" rx="40" ry="18" fill={c.zapatos} />
        <ellipse cx={34 + piernas * 0.9} cy="-6" rx="40" ry="18" fill={c.zapatos} />
      </g>
      {/* cuerpo */}
      <g transform={`translate(0 ${respira * 0.4})`}>
        <rect x="-82" y="-430" width="164" height="240" rx="70" fill={c.ropa} />
        <rect x="-82" y="-430" width="40" height="240" rx="20" fill="#fff" opacity="0.12" />
        {/* brazos */}
        <g transform={`rotate(${brazoI} -76 -400)`}>
          <rect x="-104" y="-410" width="40" height="180" rx="20" fill={c.ropa} />
          <circle cx="-84" cy="-226" r="26" fill={c.piel} />
        </g>
        <g transform={`rotate(${brazoD} 76 -400)`}>
          <rect x="64" y="-410" width="40" height="180" rx="20" fill={c.ropa} />
          <circle cx="84" cy="-226" r="26" fill={c.piel} />
          {objeto ? <Emoji e={objeto} x={96} y={-196} tam={110} rot={-brazoD} sombra={false} /> : null}
        </g>
      </g>
      {/* cabeza */}
      <g transform={`translate(0 ${respira}) rotate(${mira * 8} 0 -560)`}>
        <rect x="-26" y="-470" width="52" height="60" fill={c.piel} />
        <circle cx="0" cy="-590" r="150" fill={c.piel} />
        <path d="M -150 -600 Q -150 -760 0 -755 Q 150 -760 150 -600 Q 120 -690 40 -700 Q -40 -650 -150 -600 Z" fill={c.pelo} />
        <circle cx="-150" cy="-580" r="26" fill={c.piel} />
        <circle cx="150" cy="-580" r="26" fill={c.piel} />
        {/* ojos */}
        {dormido || parpadeo ? (
          <g stroke="#1b1b1b" strokeWidth="9" strokeLinecap="round" fill="none">
            <path d="M -78 -590 Q -55 -575 -32 -590" />
            <path d="M 32 -590 Q 55 -575 78 -590" />
          </g>
        ) : (
          <g>
            <ellipse cx="-55" cy="-595" rx="30" ry={34 * ojoY} fill="#fff" />
            <ellipse cx="55" cy="-595" rx="30" ry={34 * ojoY} fill="#fff" />
            <circle cx={-55 + mira * 8} cy="-590" r="17" fill="#1b1b1b" />
            <circle cx={55 + mira * 8} cy="-590" r="17" fill="#1b1b1b" />
            <circle cx={-50 + mira * 8} cy="-596" r="6" fill="#fff" />
            <circle cx={60 + mira * 8} cy="-596" r="6" fill="#fff" />
          </g>
        )}
        {/* cejas */}
        <g stroke={c.pelo} strokeWidth="10" strokeLinecap="round">
          <path d={expresion === 'enojado' ? 'M -84 -650 L -30 -632' : expresion === 'triste' || expresion === 'miedo' ? 'M -84 -632 L -30 -650' : 'M -84 -645 Q -55 -660 -28 -645'} />
          <path d={expresion === 'enojado' ? 'M 84 -650 L 30 -632' : expresion === 'triste' || expresion === 'miedo' ? 'M 84 -632 L 30 -650' : 'M 84 -645 Q 55 -660 28 -645'} />
        </g>
        {/* mejillas */}
        <circle cx="-95" cy="-545" r="22" fill="#ff6b6b" opacity="0.25" />
        <circle cx="95" cy="-545" r="22" fill="#ff6b6b" opacity="0.25" />
        {/* boca */}
        <g transform="translate(0 -560)">
          {expresion === 'sorpresa' || habla > 0 ? (
            <ellipse cx="0" cy="44" rx={expresion === 'sorpresa' ? 22 : 26} ry={expresion === 'sorpresa' ? 30 : 6 + habla * 20} fill="#5a1f22" />
          ) : (
            <path d={BOCAS[expresion] || BOCAS.feliz} stroke="#5a1f22" strokeWidth="9" strokeLinecap="round" fill="none" />
          )}
        </g>
        {expresion === 'miedo' ? <Emoji e="💦" x={150} y={-700} tam={80} sombra={false} /> : null}
        {accion === 'pensar' ? <Emoji e="💭" x={170} y={-790} tam={120} sombra={false} /> : null}
        {dormido ? <Emoji e="💤" x={160} y={-760 - (t % 1.5) * 30} tam={90} opacidad={1 - (t % 1.5) / 1.5} sombra={false} /> : null}
      </g>
    </g>
  );
};
