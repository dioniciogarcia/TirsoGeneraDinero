import React from 'react';
import { Lienzo } from './Capa';
import { Chispas, FONDO, T } from './Base';
import { Estrellas, Sol, Tierra } from './Tierra';
import { azar, clave, lim, miles, pop, prog, suave } from './util';

// Giro acumulado de la Tierra (grados) con frenazo a los 2,6 s.
export const giroInicio = (t) => (t < 2.6 ? t * 70 : 2.6 * 70);

// ---------------------------------------------------------------------------
// 1. Espacio: la Tierra gira rápido… y se congela
// ---------------------------------------------------------------------------
export const Espacio = ({ t }) => {
  const r = clave(t, [[0, 330], [2.6, 360], [3.4, 380]]);
  const tiembla = t > 2.6 && t < 3.3 ? Math.sin(t * 90) * 18 * (1 - prog(t, 2.6, 3.3)) : 0;
  const flash = t > 2.6 && t < 2.85 ? 1 - prog(t, 2.6, 2.85) : 0;
  return (
    <Lienzo>
      {FONDO('#02040c')}
      <Estrellas t={t} n={160} vel={t < 2.6 ? 40 : 0} />
      <g transform={`translate(${tiembla} ${tiembla * 0.4})`}>
        <Tierra cx={540} cy={1160} r={r} rot={giroInicio(t)} id="t1" sombra={0.7} luz={-1} />
        {t < 2.6 ? [...Array(5)].map((_, i) => (
          <path key={i} d={`M ${540 - r * 1.3} ${1160 + (i - 2) * 110} a ${r * 1.3} ${r * 0.25} 0 0 0 ${r * 2.6} 0`} stroke="#6cc4ff" strokeWidth="4" fill="none"
            opacity={0.25} strokeDasharray="30 40" strokeDashoffset={-t * 400} />
        )) : null}
      </g>
      {flash > 0 ? <rect x="-100" y="-100" width="1300" height="2200" fill="#fff" opacity={flash * 0.8} /> : null}
      {t > 2.62 ? (
        <g style={{ transform: `scale(${2.2 - 1.2 * lim(pop(t, 2.62, 0.35))}) rotate(-8deg)`, transformOrigin: '540px 690px' }} opacity={lim(pop(t, 2.62, 0.3))}>
          <rect x="360" y="610" width="360" height="150" rx="26" fill="none" stroke="#e9364f" strokeWidth="12" />
          <T x="540" y="718" fontSize="96" fill="#e9364f">STOP</T>
        </g>
      ) : null}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// 8. La Tierra quieta (silencio)
// ---------------------------------------------------------------------------
export const Quieta = ({ t }) => (
  <Lienzo>
    {FONDO('#02040c')}
    <Estrellas t={t} n={140} vel={2} semilla={3} />
    <Tierra cx={540} cy={1160} r={clave(t, [[29.6, 300], [32.2, 360]])} rot={182} id="t2" sombra={0.85} luz={-1} nubes={0.6} brillo={0.7} />
    <T x="540" y="1640" fontSize="40" fill="#8fa7c9" opacity={prog(t, 30.2, 30.8)}>sin girar</T>
  </Lienzo>
);

// ---------------------------------------------------------------------------
// 9. Un día dura un año + sol ardiente / noche helada
// ---------------------------------------------------------------------------
export const DiaAnio = ({ t }) => {
  const orbita = prog(t, 32.4, 34.6);
  const ang = -Math.PI / 2 + orbita * Math.PI * 2;
  const ex = 540 + Math.cos(ang) * 330; const ey = 1150 + Math.sin(ang) * 210;
  const dias = Math.round(1 + orbita * 364);
  const calor = t > 34.75;
  const divide = clave(t, [[36.45, 1080], [36.95, 540]]);
  const hielo = t > 36.45;
  return (
    <Lienzo>
      {FONDO('#02040c')}
      {!calor ? (
        <g>
          <Estrellas t={t} n={120} vel={2} semilla={9} />
          <ellipse cx="540" cy="1150" rx="330" ry="210" fill="none" stroke="#3d4f7a" strokeWidth="4" strokeDasharray="14 14" />
          <Sol x={540} y={1150} r={90} t={t} />
          <Tierra cx={ex} cy={ey} r={70} rot={182} id="t3" luz={ex > 540 ? -1 : 1} sombra={0.8} nubes={0.4} />
          <g style={{ transform: `scale(${pop(t, 32.5, 0.4)})`, transformOrigin: '540px 760px' }}>
            <rect x="160" y="690" width="760" height="140" rx="30" fill="#0f1a33" stroke="#ffd23f" strokeWidth="5" />
            <T x="540" y="788" fontSize="72" fill="#ffd23f">{`1 día = ${dias} días`}</T>
          </g>
          <g transform="translate(540 1520)">
            <circle r="80" fill="#fff" /><circle r="68" fill="#0f1a33" />
            <line x1="0" y1="0" x2={Math.sin(orbita * Math.PI * 2) * 52} y2={-Math.cos(orbita * Math.PI * 2) * 52} stroke="#ffd23f" strokeWidth="10" strokeLinecap="round" />
            <circle r="8" fill="#ffd23f" />
          </g>
        </g>
      ) : (
        <g>
          <defs>
            <linearGradient id="desierto" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffb347" /><stop offset="1" stopColor="#ff6a3d" /></linearGradient>
            <linearGradient id="helado" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#050a1c" /><stop offset="1" stopColor="#1a2d55" /></linearGradient>
            <clipPath id="ladoDia"><rect x="-200" y="-200" width={divide + 200} height="2400" /></clipPath>
            <clipPath id="ladoNoche"><rect x={divide} y="-200" width="1400" height="2400" /></clipPath>
          </defs>
          <g clipPath="url(#ladoDia)">
            <rect x="-200" y="-200" width="1500" height="2400" fill="url(#desierto)" />
            <Sol x={hielo ? 270 : 540} y={820} r={150} t={t} />
            {[...Array(5)].map((_, i) => <path key={i} d={`M ${-100 + i * 260} 1240 q 130 -${60 + i * 10} 260 0`} fill="#e08a3c" />)}
            <rect x="-200" y="1240" width="1500" height="800" fill="#d9773a" />
            {[...Array(8)].map((_, i) => <path key={i} d={`M ${60 + i * 130} ${1320 + (i % 3) * 120} l 40 30 l -20 40 l 50 20`} stroke="#9e4f22" strokeWidth="6" fill="none" />)}
            {[...Array(6)].map((_, i) => <path key={i} d={`M ${100 + i * 170} ${1200 - ((t * 60 + i * 20) % 120)} q 15 -20 0 -40 q -15 -20 0 -40`} stroke="#fff3c4" strokeWidth="5" fill="none" opacity="0.4" />)}
            <g transform={`translate(${hielo ? 400 : 860} 1500)`}>
              <rect x="-26" y="-260" width="52" height="300" rx="26" fill="#fff" /><circle cy="50" r="46" fill="#fff" />
              <rect x="-14" y={-240 + (1 - prog(t, 34.8, 35.8)) * 200} width="28" height={250 - (1 - prog(t, 34.8, 35.8)) * 200} rx="14" fill="#e9364f" /><circle cy="50" r="34" fill="#e9364f" />
            </g>
            <g style={{ transform: `scale(${pop(t, 35.2, 0.4)})`, transformOrigin: `${hielo ? 270 : 540}px 620px` }}>
              <rect x={(hielo ? 270 : 540) - 210} y="575" width="420" height="96" rx="48" fill="#1b0f0a" opacity="0.85" />
              <T x={hielo ? 270 : 540} y="640" fontSize="44" fill="#ffd23f">6 meses de día</T>
            </g>
          </g>
          {hielo ? (
            <g clipPath="url(#ladoNoche)">
              <rect x="-200" y="-200" width="1500" height="2400" fill="url(#helado)" />
              {[...Array(40)].map((_, i) => <circle key={i} cx={540 + azar(i) * 560} cy={600 + azar(i + 4) * 600} r={1 + azar(i + 1) * 2} fill="#fff" opacity="0.7" />)}
              <path d="M 540 1260 q 140 -80 280 -20 q 120 -60 280 10 L 1100 2000 L 540 2000 Z" fill="#cfe6ff" />
              <rect x="540" y="1300" width="600" height="800" fill="#e8f4ff" />
              {[...Array(30)].map((_, i) => { const p = ((t * 0.35 + azar(i)) % 1); return <circle key={i} cx={560 + azar(i + 7) * 520 + Math.sin(t * 2 + i) * 20} cy={560 + p * 1300} r={4 + azar(i) * 5} fill="#fff" />; })}
              <g transform="translate(810 1500)">
                <rect x="-26" y="-260" width="52" height="300" rx="26" fill="#fff" /><circle cy="50" r="46" fill="#fff" />
                <rect x="-14" y="-10" width="28" height="40" rx="14" fill="#4f9dff" /><circle cy="50" r="34" fill="#4f9dff" />
              </g>
              <g style={{ transform: `scale(${pop(t, 36.6, 0.4)})`, transformOrigin: '810px 620px' }}>
                <rect x="600" y="575" width="420" height="96" rx="48" fill="#0f1a33" opacity="0.85" />
                <T x="810" y="640" fontSize="44" fill="#8fdcff">6 meses de noche</T>
              </g>
              <line x1={divide} y1="-200" x2={divide} y2="2200" stroke="#fff" strokeWidth="6" />
            </g>
          ) : null}
        </g>
      )}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// 10–12. El agua se va a los polos, el supercontinente y vuelta a la normalidad
// ---------------------------------------------------------------------------
export const Oceanos = ({ t }) => {
  const achat = clave(t, [[38.9, 1.0], [39.6, 1.22], [41.9, 1.22], [43.2, 1.0]]);
  const polar = clave(t, [[42.0, 0], [43.6, 1], [49.6, 1], [50.4, 0]]);
  const flechas = prog(t, 39.85, 40.2) * (1 - prog(t, 41.7, 42.0));
  const flujo = prog(t, 41.8, 43.4);
  const rot = t < 49.6 ? 182 + (t - 38.8) * 8 : 182 + 10.8 * 8 + (t - 49.6) * 70;
  const sano = pop(t, 51.0, 0.4);
  return (
    <Lienzo>
      {FONDO('#02040c')}
      <Estrellas t={t} n={140} vel={t > 49.6 ? 30 : 3} semilla={21} />
      <Tierra cx={540} cy={1160} r={340} rot={rot} id="t4" achat={achat} polar={polar} sombra={0.5} luz={-1} nubes={1 - polar} />
      {/* Fuerza del giro sosteniendo el agua en el ecuador */}
      {flechas > 0 ? [-1, 1].map((d) => (
        <g key={d} opacity={flechas}>
          <path d={`M ${540 + d * 440} 1160 h ${d * 110} m ${-d * 34} -34 l ${d * 34} 34 l ${-d * 34} 34`} stroke="#ffd23f" strokeWidth="14" fill="none" strokeLinecap="round" />
        </g>
      )) : null}
      {flechas > 0 ? (
        <g opacity={flechas}>
          <rect x="300" y="1590" width="480" height="84" rx="42" fill="#0f1a33" stroke="#ffd23f" strokeWidth="4" />
          <T x="540" y="1647" fontSize="40" fill="#ffd23f">el giro sostiene el agua</T>
        </g>
      ) : null}
      {/* Agua que corre a los polos */}
      {flujo > 0 && flujo < 1 ? [...Array(10)].map((_, i) => {
        const arriba = i % 2 === 0;
        const p = ((flujo * 2 + i * 0.1) % 1);
        const x = 380 + (i % 5) * 80;
        return <path key={i} d={`M ${x} ${1160 + (arriba ? -1 : 1) * (40 + p * 230)} l -16 ${arriba ? 26 : -26} M ${x} ${1160 + (arriba ? -1 : 1) * (40 + p * 230)} l 16 ${arriba ? 26 : -26}`}
          stroke="#8fdcff" strokeWidth="8" strokeLinecap="round" fill="none" opacity={1 - p} />;
      }) : null}
      {/* Etiquetas del mundo nuevo */}
      {[[44.0, 'OCÉANO NORTE', 760, '#4f9dff'], [44.5, 'OCÉANO SUR', 1560, '#4f9dff'], [47.1, 'SUPERCONTINENTE', 1160, '#ffb347']].map(([cuando, texto, y, c]) => (
        t > cuando && t < 49.6 ? (
          <g key={texto} style={{ transform: `scale(${pop(t, cuando, 0.35)})`, transformOrigin: `540px ${y}px` }}>
            <rect x={540 - (texto.length * 15 + 40)} y={y - 46} width={texto.length * 30 + 80} height="92" rx="46" fill="#0f1a33" stroke={c} strokeWidth="5" opacity="0.92" />
            <T x="540" y={y + 16} fontSize="46" fill={c}>{texto}</T>
          </g>
        ) : null
      ))}
      {t > 47.9 && t < 49.6 ? (
        <ellipse cx="540" cy="1160" rx={360} ry={90} fill="none" stroke="#ffb347" strokeWidth="8" strokeDasharray="20 16" strokeDashoffset={-t * 60} opacity={prog(t, 47.9, 48.3)} />
      ) : null}
      {sano > 0 ? (
        <g style={{ transform: `scale(${sano})`, transformOrigin: '540px 1640px' }}>
          <circle cx="540" cy="1640" r="70" fill="#2fd27a" />
          <path d="M 505 1640 l 25 26 l 45 -50" stroke="#fff" strokeWidth="16" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : null}
      {t > 51.0 && t < 52.4 ? <Chispas x={540} y={1160} t={t} desde={51.0} n={12} r={460} color="#8fdcff" /> : null}
    </Lienzo>
  );
};
