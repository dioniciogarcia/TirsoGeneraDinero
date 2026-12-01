import React from 'react';
import { Lienzo } from './Capa';
import { FUENTE } from './Paneles';
import { Pepe, Persona, T } from './Gente';
import { azar, clave, lim, pop, prog, suave } from './util';

const CIELO = (
  <>
    <defs>
      <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f8fe8" /><stop offset="1" stopColor="#bfe6ff" /></linearGradient>
    </defs>
    <rect x="-3000" y="-3000" width="7080" height="7920" fill="url(#cielo)" />
  </>
);
const Nube = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#ffffff" opacity="0.9">
    <circle cx="0" cy="0" r="50" /><circle cx="55" cy="-20" r="60" /><circle cx="115" cy="0" r="48" /><rect x="0" y="0" width="115" height="48" />
  </g>
);

// ---------------------------------------------------------------------------
// Intro: Pepe camina sobre el planeta
// ---------------------------------------------------------------------------
const PARA = 7.41;
export const fasePepe = (t) => {
  // velocidad 9 rad/s hasta 6.4, frena a 0 en PARA
  if (t < 6.4) return t * 9;
  if (t < PARA) { const d = t - 6.4; const D = PARA - 6.4; return 6.4 * 9 + 9 * (d - (d * d) / (2 * D)); }
  return 6.4 * 9 + 9 * ((PARA - 6.4) / 2);
};
export const Planeta = ({ t }) => {
  const giro = (fasePepe(t) / 9) * 26;
  const mov = t < 6.4 ? 1 : t < PARA ? 1 - (t - 6.4) / (PARA - 6.4) : 0;
  const sombra = prog(t, 4.3, 6.2);
  const tiembla = t > 8.6 && t < 9.9 ? Math.sin(t * 70) * 10 * (1 - prog(t, 9.2, 9.9)) : 0;
  const sello = pop(t, 7.45, 0.35);
  const flash = t > 7.41 && t < 7.55 ? 1 - (t - 7.41) / 0.14 : 0;
  const cosas = [...Array(12)].map((_, i) => {
    const ang = i * 30 + giro;
    const tipo = i % 3;
    return (
      <g key={i} transform={`rotate(${-ang} 540 1720)`}>
        {tipo === 0 ? <g><rect x="510" y="1010" width="60" height="120" fill="#8a5a3a" /><circle cx="540" cy="980" r="70" fill="#2fa65a" /></g>
          : tipo === 1 ? <g><rect x="470" y="980" width="140" height="150" fill="#ffcf6b" /><path d="M 455 985 L 540 910 L 625 985 Z" fill="#e9576b" /><rect x="520" y="1060" width="40" height="70" fill="#8a5a3a" /></g>
            : <g><rect x="495" y="1040" width="90" height="90" rx="10" fill="#e8ecf3" /><rect x="510" y="1055" width="60" height="30" fill="#7fc8ff" /></g>}
      </g>
    );
  });
  return (
    <Lienzo>
      {CIELO}
      <Nube x={120} y={620} s={1.1} /><Nube x={760} y={760} />
      <g transform={`translate(${tiembla} 0)`}>
        <circle cx="540" cy="1720" r="600" fill="#5bc26a" />
        <circle cx="540" cy="1720" r="560" fill="#4aa85a" />
        {cosas}
        {/* Huellas */}
        {[...Array(8)].map((_, i) => (
          <g key={i} transform={`rotate(${-((i * 9 + giro * 1) % 360) - 8} 540 1720)`}>
            <ellipse cx={530 + (i % 2) * 22} cy="1128" rx="9" ry="5" fill="#2e7a3e" opacity="0.6" />
          </g>
        ))}
        {/* La sombra que se va de vacaciones */}
        {sombra > 0 && sombra < 1 ? (
          <g transform={`translate(${suave(sombra) * 700} 0)`}>
            <Pepe x={560} y={1125} s={0.95} fase={t * 9} mov={1} sombra={0} color="rgba(20,30,40,0.55)" />
            <rect x="640" y="900" width="80" height="62" rx="8" fill="rgba(20,30,40,0.7)" />
            <rect x="665" y="886" width="30" height="16" rx="6" fill="none" stroke="rgba(20,30,40,0.7)" strokeWidth="6" />
            <g transform="translate(560 690)">
              <rect x="-110" y="-44" width="220" height="64" rx="14" fill="#ffd23f" />
              <T x="0" y="2" fontSize="34" fill="#3a2a00">VACACIONES</T>
            </g>
          </g>
        ) : null}
        <Pepe x={540} y={1125} s={0.95} fase={fasePepe(t)} mov={mov} expr={t > PARA ? 'shock' : 'normal'} />
        {t < 6.4 ? [...Array(4)].map((_, i) => (
          <line key={i} x1={400 - ((t * 900 + i * 60) % 200)} y1={850 + i * 60} x2={460 - ((t * 900 + i * 60) % 200)} y2={850 + i * 60} stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity="0.7" />
        )) : null}
      </g>
      {sello > 0 ? (
        <g style={{ transform: `scale(${2.2 - 1.2 * lim(sello)}) rotate(-10deg)`, transformOrigin: '540px 640px' }} opacity={lim(sello)}>
          <rect x="300" y="570" width="480" height="140" rx="20" fill="none" stroke="#e9364f" strokeWidth="12" />
          <T x="540" y="672" fontSize="92" fill="#e9364f">0 PASOS</T>
        </g>
      ) : null}
      {flash > 0 ? <rect x="-100" y="-100" width="1300" height="2200" fill="#fff" opacity={flash} /> : null}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// La calle: cada edificio es una consecuencia. La cámara la recorre.
// ---------------------------------------------------------------------------
export const SEG = (i) => 540 + i * 1100;
const Edificio = ({ x, ancho = 700, alto = 700, color = '#e9edf4', techo = '#c9d0dc', children }) => (
  <g>
    <rect x={x - ancho / 2} y={1440 - alto} width={ancho} height={alto} fill={color} />
    <rect x={x - ancho / 2 - 20} y={1440 - alto - 30} width={ancho + 40} height="40" rx="8" fill={techo} />
    {children}
  </g>
);

const Grafica = ({ x, y, t, desde, sube = true, color, titulo }) => {
  const p = suave(prog(t, desde, desde + 1.0));
  const pts = [...Array(9)].map((_, i) => {
    const base = sube ? 220 - i * 6 + Math.sin(i * 2) * 20 : 60 + i * 6 + Math.sin(i * 2) * 20;
    const fin = sube ? 220 - (i / 8) ** 2.4 * 210 : 40 + (i / 8) ** 2.4 * 200;
    return [x - 260 + i * 65, y + base + (fin - base) * p];
  });
  const d = pts.map((q, i) => `${i ? 'L' : 'M'} ${q[0]} ${q[1]}`).join(' ');
  const ult = pts[8];
  return (
    <g>
      <rect x={x - 310} y={y - 90} width="620" height="360" rx="22" fill="#0f1a33" stroke="#26324f" strokeWidth="8" />
      <T x={x - 140} y={y - 30} fontSize="38" fill="#fff">{titulo}</T>
      <T x={x + 180} y={y - 28} fontSize="44" fill={color}>{`${sube ? '▲' : '▼'} ${Math.round(p * (sube ? 9999 : 87))}%`}</T>
      {[0, 1, 2].map((k) => <line key={k} x1={x - 280} y1={y + 30 + k * 75} x2={x + 280} y2={y + 30 + k * 75} stroke="#26324f" strokeWidth="3" />)}
      <path d={d} stroke={color} strokeWidth="10" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={ult[0]} cy={ult[1]} r="14" fill={color} />
    </g>
  );
};

const Dona = ({ x, y, r = 40, glaseado = '#ff8cc6', rot = 0 }) => (
  <g transform={`rotate(${rot} ${x} ${y})`}>
    <circle cx={x} cy={y} r={r} fill="#d99a52" />
    <circle cx={x} cy={y - 3} r={r * 0.86} fill={glaseado} />
    <circle cx={x} cy={y} r={r * 0.32} fill="#3f8fe8" opacity="0" />
    <circle cx={x} cy={y} r={r * 0.3} fill="#d99a52" />
    {[...Array(6)].map((_, i) => <rect key={i} x={x + Math.cos(i) * r * 0.55} y={y + Math.sin(i * 1.7) * r * 0.55} width="10" height="4" rx="2" fill={['#fff', '#ffd23f', '#4f86ff'][i % 3]} transform={`rotate(${i * 50} ${x} ${y})`} />)}
  </g>
);

const Telefono = ({ x, y, suena, t, i }) => {
  const vib = suena ? Math.sin(t * 60 + i) * 4 : 0;
  return (
    <g transform={`translate(${x + vib} ${y})`}>
      <rect x="-34" y="-10" width="68" height="34" rx="8" fill="#1b2232" />
      <path d="M -40 -8 q 40 -40 80 0 l -10 10 q -30 -20 -60 0 Z" fill="#e9364f" />
      {suena ? <path d="M -54 -34 q -10 -14 0 -28 M 54 -34 q 10 -14 0 -28" stroke="#ffd23f" strokeWidth="5" fill="none" strokeLinecap="round" /> : <T x="40" y="-30" fontSize="30" fill="#8e9ab3">z</T>}
    </g>
  );
};

const Carro = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -310 -10 L -305 -55 Q -295 -80 -210 -88 L -120 -140 Q 0 -170 130 -140 L 270 -80 Q 315 -68 318 -30 L 318 -10 Z" fill="#1f4fb8" />
    <path d="M -300 -40 Q -60 -30 40 -100 Q 80 -60 300 -50 L 312 -10 L -305 -10 Z" fill="#0d1f4a" />
    <path d="M -110 -128 Q 0 -155 110 -130 L 70 -92 L -150 -92 Z" fill="#7fc8ff" />
    <rect x="270" y="-72" width="40" height="14" rx="7" fill="#ffe680" />
    {[-190, 190].map((cx) => (
      <g key={cx}><circle cx={cx} cy="0" r="58" fill="#14181f" /><circle cx={cx} cy="0" r="32" fill="#b9c3d6" /><circle cx={cx} cy="0" r="10" fill="#14181f" /></g>
    ))}
  </g>
);

const Reloj = ({ x, y, t }) => {
  const nivel = clave(t, [[31.3, 0.12], [34.75, 1]]);
  const lleno = nivel >= 1;
  return (
    <g>
      <rect x={x - 20} y={y + 230} width="40" height="300" fill="#5b6782" />
      <rect x={x - 130} y={y - 330} width="260" height="120" rx="20" fill="#1b2232" />
      <rect x={x - 130} y={y + 210} width="260" height="120" rx="20" fill="#1b2232" />
      <rect x={x - 220} y={y - 250} width="440" height="480" rx="120" fill="#14181f" stroke="#5b6782" strokeWidth="14" />
      <rect x={x - 180} y={y - 210} width="360" height="400" rx="96" fill="#050810" />
      <rect x={x - 90} y={y - 80} width="160" height="90" rx="14" fill="none" stroke="#fff" strokeWidth="8" />
      <rect x={x + 70} y={y - 52} width="16" height="34" rx="4" fill="#fff" />
      <rect x={x - 80} y={y - 70} width={140 * nivel} height="70" rx="8" fill={lleno ? '#2fd27a' : nivel < 0.3 ? '#ff4b5c' : '#ffd23f'} />
      <T x={x} y={y + 100} fontSize="64" fill="#fff">{`${Math.round(nivel * 100)}%`}</T>
      <T x={x} y={y - 120} fontSize="30" fill="#8e9ab3">0 pasos</T>
      {lleno ? [...Array(10)].map((_, i) => {
        const p = prog(t, 34.8, 35.8);
        const a = (i / 10) * Math.PI * 2;
        return <circle key={i} cx={x + Math.cos(a) * 320 * p} cy={y - 40 + Math.sin(a) * 320 * p} r="14" fill={['#ffd23f', '#2fd27a', '#ff7eb6', '#4f9dff'][i % 4]} opacity={1 - p} />;
      }) : null}
    </g>
  );
};

export const Calle = ({ t, camX }) => {
  const dormidas = clave(t, [[37.9, 0], [38.3, 1]]);
  const carro = clave(t, [[26.4, 900], [27.1, 0]]);
  return (
    <Lienzo>
      {CIELO}
      <g transform={`translate(${540 - camX} 0)`}>
        {/* Fondo lejano */}
        {[...Array(30)].map((_, i) => (
          <rect key={i} x={-600 + i * 330 + camX * 0.35} y={760 + azar(i) * 200} width="300" height="900" fill="#9fc6ee" opacity="0.7" />
        ))}
        {[...Array(12)].map((_, i) => <Nube key={i} x={-400 + i * 800 + camX * 0.6} y={560 + azar(i + 3) * 160} s={0.8 + azar(i) * 0.5} />)}

        {/* 0. Donas */}
        <Edificio x={SEG(0)} ancho={760} alto={440} color="#ffe2ef" techo="#ff6f9f">
          <rect x={SEG(0) - 300} y="1110" width="600" height="110" rx="20" fill="#ff6f9f" />
          <T x={SEG(0)} y="1188" fontSize="70" fill="#fff">DONAS</T>
          <rect x={SEG(0) - 300} y="1250" width="380" height="190" rx="10" fill="#bfe6ff" />
          <rect x={SEG(0) + 130} y="1250" width="150" height="190" rx="10" fill="#c2577f" />
          {[0, 1, 2].map((i) => <Dona key={i} x={SEG(0) - 240 + i * 120} y={1390} r={44} glaseado={['#ff8cc6', '#7a4a2a', '#ffd23f'][i]} />)}
        </Edificio>
        <Grafica x={SEG(0)} y={720} t={t} desde={12.9} sube color="#2fd27a" titulo="DONAS" />
        {t > 12.9 ? [...Array(10)].map((_, i) => {
          const p = ((t - 12.9) * 0.6 + i / 10) % 1;
          return <Dona key={i} x={SEG(0) - 420 + i * 95} y={480 + p * 960} r={26} rot={p * 400} glaseado={['#ff8cc6', '#ffd23f', '#7a4a2a'][i % 3]} />;
        }) : null}

        {/* 1. Call center */}
        <Edificio x={SEG(1)} ancho={740} alto={820} color="#d7e1f2" techo="#4f86ff">
          <rect x={SEG(1) - 250} y="640" width="500" height="60" rx="16" fill="#4f86ff" />
          <T x={SEG(1)} y="686" fontSize="44" fill="#fff">CALL CENTER</T>
          {[...Array(3)].map((_, r) => [...Array(3)].map((__, c) => {
            const k = r * 3 + c;
            const suena = t < 15.5 - k * 0.04;
            return (
              <g key={k}>
                <rect x={SEG(1) - 300 + c * 210} y={720 + r * 230} width="180" height="190" rx="12" fill={suena ? '#fff6c8' : '#9fb3d4'} />
                <Telefono x={SEG(1) - 210 + c * 210} y={840 + r * 230} suena={suena} t={t} i={k} />
              </g>
            );
          }))}
        </Edificio>
        <g transform={`translate(${SEG(1)} 560)`}>
          <rect x="-230" y="-60" width="460" height="100" rx="50" fill="#0f1a33" />
          <T x="0" y="8" fontSize="46" fill={t < 15.6 ? '#ffd23f' : '#2fd27a'}>{`llamadas: ${Math.max(0, Math.round(clave(t, [[14.6, 12457], [15.7, 0]])))}`}</T>
        </g>

        {/* 2. Oficina de Carla */}
        <Edificio x={SEG(2)} ancho={800} alto={760} color="#fff3d6" techo="#ffb020">
          <rect x={SEG(2) - 360} y="760" width="720" height="560" rx="16" fill="#ffe6a6" />
          <rect x={SEG(2) - 300} y="1180" width="600" height="40" rx="8" fill="#8a5a3a" />
          <rect x={SEG(2) - 120} y="1060" width="220" height="130" rx="10" fill="#1b2232" />
          <Persona x={SEG(2) + 170} y={1190} s={1.05} piel="#d9a074" pelo="#4a2412" ropa="#ff7eb6" cara={t > 18.5 ? 'llora' : 'feliz'} t={t} />
          <g transform={`translate(${SEG(2) - 200} 860) rotate(-6)`}>
            <rect x="-110" y="-50" width="220" height="90" rx="10" fill="#fff" />
            <T x="0" y="8" fontSize="34" fill="#2fa65a">¡DÍA LIBRE!</T>
          </g>
          {t > 18.6 ? [...Array(8)].map((_, i) => {
            const p = ((t - 18.6) * 0.5 + i / 8) % 1;
            return <path key={i} d={`M ${SEG(2) - 300 + i * 85} ${1100 - p * 400} c -10 -14 -30 -4 -20 12 l 20 20 l 20 -20 c 10 -16 -10 -26 -20 -12 Z`} fill="#ff4b7a" opacity={1 - p} />;
          }) : null}
        </Edificio>

        {/* 3. Zapatería en crisis */}
        <Edificio x={SEG(3)} ancho={760} alto={530} color="#e6e1f5" techo="#8a6cff">
          <rect x={SEG(3) - 300} y="940" width="600" height="80" rx="18" fill="#8a6cff" />
          <T x={SEG(3)} y="1000" fontSize="52" fill="#fff">ZAPATERÍA</T>
          <rect x={SEG(3) - 300} y="1050" width="600" height="360" rx="10" fill="#bfe6ff" />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${SEG(3) - 200 + i * 200} 1300)`}>
              <path d="M -60 0 v -50 q 0 -20 20 -20 h 30 q 10 30 40 35 q 30 5 30 35 Z" fill="#fff" stroke="#c9d0dc" strokeWidth="4" />
              <circle cx="-30" cy="-36" r="4" fill="#1b1410" /><circle cx="-6" cy="-36" r="4" fill="#1b1410" />
              <path d="M -30 -16 q 12 -10 24 0" stroke="#1b1410" strokeWidth="4" fill="none" />
            </g>
          ))}
          {t > 21.9 ? (
            <g style={{ transform: `scale(${pop(t, 21.9, 0.4)}) rotate(-8deg)`, transformOrigin: `${SEG(3)}px 1160px` }}>
              <rect x={SEG(3) - 250} y="1100" width="500" height="120" rx="16" fill="#e9364f" />
              <T x={SEG(3)} y="1182" fontSize="64" fill="#fff">EN CRISIS</T>
            </g>
          ) : null}
        </Edificio>
        <Grafica x={SEG(3)} y={560} t={t} desde={21.6} sube={false} color="#ff4b5c" titulo="ZAPATOS" />

        {/* 4. Mamá y el Bugatti */}
        <Edificio x={SEG(4) - 180} ancho={560} alto={560} color="#ffe9d6" techo="#e9576b">
          <path d={`M ${SEG(4) - 480} 900 L ${SEG(4) - 180} 700 L ${SEG(4) + 120} 900 Z`} fill="#e9576b" />
          <rect x={SEG(4) - 240} y="1230" width="120" height="210" rx="10" fill="#8a5a3a" />
          <rect x={SEG(4) - 420} y="1010" width="130" height="120" rx="10" fill="#bfe6ff" />
        </Edificio>
        <Persona x={SEG(4) - 340} y={1440} s={1.05} piel="#d9a074" pelo="#7a4a2a" ropa="#b06bff" moño cara={t > 26.5 ? 'wow' : 'feliz'} />
        {t > 24.8 && t < 26.6 ? (
          <g transform={`translate(${SEG(4) + 180} ${1000})`}>
            <ellipse cx="0" cy="0" rx="110" ry="80" fill="#ff9ccc" />
            <circle cx="80" cy="-10" r="34" fill="#ff9ccc" /><rect x="-20" y="-84" width="40" height="10" rx="4" fill="#5a1f3a" />
            <T x="0" y="18" fontSize="40" fill="#5a1f3a">AHORRO</T>
            {[...Array(5)].map((_, i) => {
              const p = ((t - 24.8) * 1.3 + i / 5) % 1;
              return <circle key={i} cx={-160 + p * 160} cy={-200 + p * 120} r="22" fill="#ffd23f" stroke="#c99a00" strokeWidth="4" opacity={1 - p * 0.5} />;
            })}
          </g>
        ) : null}
        <g transform={`translate(${carro} 0)`}>
          <Carro x={SEG(4) + 220} y={1400} s={0.95} />
          {t > 27.0 ? [...Array(8)].map((_, i) => (
            <path key={i} d={`M ${SEG(4) + 220 + Math.cos(i * 0.8) * 360} ${1260 + Math.sin(i * 0.8) * 200} l 0 -22 l 7 15 l 15 7 l -15 7 l -7 15 l -7 -15 l -15 -7 l 15 -7 Z`}
              fill="#ffe680" opacity={0.5 + 0.5 * Math.sin(t * 6 + i)} />
          )) : null}
        </g>

        {/* 5. Mapa sin su explorador */}
        <g>
          <rect x={SEG(5) - 380} y="680" width="760" height="620" rx="30" fill="#eaf6e6" stroke="#9fb3d4" strokeWidth="10" />
          {[...Array(7)].map((_, i) => <line key={i} x1={SEG(5) - 380} y1={760 + i * 80} x2={SEG(5) + 380} y2={760 + i * 80 + 60} stroke="#cfd8ea" strokeWidth="14" />)}
          {[...Array(6)].map((_, i) => <line key={i} x1={SEG(5) - 320 + i * 130} y1="680" x2={SEG(5) - 380 + i * 130} y2="1300" stroke="#cfd8ea" strokeWidth="14" />)}
          <path d={`M ${SEG(5) - 330} 1240 C ${SEG(5) - 200} 900, ${SEG(5)} 1200, ${SEG(5) + 60} 900 S ${SEG(5) + 300} 760, ${SEG(5) + 320} 740`}
            stroke="#4f86ff" strokeWidth="10" strokeDasharray="20 18" fill="none" />
          <g transform={`translate(${SEG(5) + 60} ${940 + Math.sin(t * 4) * 6})`}>
            <path d="M 0 60 C -80 -20 -90 -60 -90 -100 a 90 90 0 0 1 180 0 c 0 40 -10 80 -90 160 Z" fill="#e9364f" />
            <circle cx="-30" cy="-110" r="10" fill="#fff" /><circle cx="30" cy="-110" r="10" fill="#fff" />
            <path d="M -30 -60 q 30 -24 60 0" stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round" />
            {[-1, 1].map((d) => <circle key={d} cx={d * 30} cy={-90 + ((t * 80) % 50)} r="7" fill="#6cc4ff" />)}
          </g>
          <g transform={`translate(${SEG(5)} 620)`}>
            <rect x="-250" y="-55" width="500" height="90" rx="45" fill="#0f1a33" />
            <T x="0" y="8" fontSize="40" fill="#fff">explorador #1: inactivo</T>
          </g>
        </g>

        {/* 6. Reloj inteligente */}
        <Reloj x={SEG(6)} y={930} t={t} />

        {/* Acera y calle (todo el largo) */}
        <rect x="-1000" y="1440" width="11000" height="130" fill="#d5dbe6" />
        {[...Array(70)].map((_, i) => {
          const x = -600 + i * 150;
          const cerca = Math.abs(x - SEG(7)) < 700;
          const z = cerca ? dormidas : 0;
          return (
            <g key={i}>
              <rect x={x} y="1450" width="140" height="110" rx="8" fill="#e3e8f0" stroke="#c4ccd9" strokeWidth="4" />
              {cerca ? (
                <g>
                  {z > 0.5 ? <path d={`M ${x + 40} 1495 q 12 10 24 0 M ${x + 78} 1495 q 12 10 24 0`} stroke="#5b6782" strokeWidth="5" fill="none" />
                    : <><circle cx={x + 52} cy="1495" r="7" fill="#5b6782" /><circle cx={x + 90} cy="1495" r="7" fill="#5b6782" /></>}
                  <path d={`M ${x + 55} 1525 q 16 ${z > 0.5 ? 0 : 10} 32 0`} stroke="#5b6782" strokeWidth="5" fill="none" />
                  {z > 0.5 ? <T x={x + 120 + Math.sin(t * 3 + i) * 6} y={1440 - ((t * 40 + i * 13) % 60)} fontSize="36" fill="#4f86ff" opacity="0.9">z</T> : null}
                </g>
              ) : null}
            </g>
          );
        })}
        <rect x="-1000" y="1570" width="11000" height="400" fill="#3a4256" />
        {[...Array(60)].map((_, i) => <rect key={i} x={-600 + i * 180} y="1690" width="100" height="16" rx="8" fill="#ffd23f" />)}
        {/* Letrero de las aceras */}
        <g transform={`translate(${SEG(7)} 1060)`}>
          <rect x="-12" y="40" width="24" height="340" fill="#5b6782" />
          <rect x="-300" y="-70" width="600" height="130" rx="20" fill="#2fa65a" />
          <T x="0" y="18" fontSize="48" fill="#fff">ACERAS EN DESCANSO</T>
        </g>
        <path d={`M ${SEG(7) - 520} 1150 L ${SEG(7) - 470} 1440 L ${SEG(7) - 570} 1440 Z`} fill="#ff8a3d" />
        <path d={`M ${SEG(7) + 470} 1150 L ${SEG(7) + 520} 1440 L ${SEG(7) + 420} 1440 Z`} fill="#ff8a3d" />
      </g>
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// Final: Pepe vuelve a caminar (y lo estamos vigilando)
// ---------------------------------------------------------------------------
export const Final = ({ t }) => {
  const vel = clave(t, [[39.6, 0], [40.6, 1]]);
  const avance = (t - 39.6) * 900 * vel;
  const km = clave(t, [[42.6, 0], [45.6, 3]]);
  const odo = pop(t, 42.6, 0.45);
  const cam = pop(t, 48.4, 0.5);
  const camAng = Math.atan2(1150 - 780, 540 - 930) * (180 / Math.PI);
  return (
    <Lienzo>
      {CIELO}
      {[...Array(14)].map((_, i) => {
        const x = ((i * 330 - avance * 0.35) % 4620 + 4620) % 4620 - 600;
        return <rect key={i} x={x} y={760 + azar(i) * 200} width="300" height="900" fill="#9fc6ee" opacity="0.7" />;
      })}
      {[...Array(10)].map((_, i) => {
        const x = ((i * 520 - avance) % 5200 + 5200) % 5200 - 600;
        const alto = 500 + azar(i + 4) * 300;
        return <g key={i}><rect x={x} y={1440 - alto} width="440" height={alto} fill={['#ffe2ef', '#d7e1f2', '#fff3d6', '#e6e1f5', '#ffe9d6'][i % 5]} />
          {[...Array(3)].map((_, k) => <rect key={k} x={x + 50 + k * 130} y={1440 - alto + 80} width="90" height="110" rx="8" fill="#bfe6ff" />)}</g>;
      })}
      <rect x="-200" y="1440" width="1480" height="130" fill="#d5dbe6" />
      {[...Array(12)].map((_, i) => {
        const x = ((i * 150 - avance) % 1800 + 1800) % 1800 - 300;
        return <rect key={i} x={x} y="1450" width="140" height="110" rx="8" fill="#e3e8f0" stroke="#c4ccd9" strokeWidth="4" />;
      })}
      <rect x="-200" y="1570" width="1480" height="400" fill="#3a4256" />
      {vel > 0.5 ? [...Array(6)].map((_, i) => (
        <line key={i} x1={((900 - ((t * 1800 + i * 170) % 1100)))} y1={700 + i * 110} x2={((1060 - ((t * 1800 + i * 170) % 1100)))} y2={700 + i * 110} stroke="#fff" strokeWidth="10" strokeLinecap="round" opacity="0.6" />
      )) : null}
      <Pepe x={540} y={1490} s={1.25} fase={(t - 39.6) * 13 * vel} mov={vel} />
      {odo > 0 ? (
        <g style={{ transform: `scale(${odo})`, transformOrigin: '540px 700px' }}>
          <rect x="250" y="610" width="580" height="180" rx="30" fill="#0f1a33" stroke="#2fd27a" strokeWidth="6" />
          <T x="540" y="740" fontSize="110" fill="#2fd27a">{`+${km.toFixed(1).replace('.', ',')} km`}</T>
        </g>
      ) : null}
      {cam > 0 ? (
        <g style={{ transform: `translateY(${(1 - lim(cam)) * -400}px)` }}>
          <rect x="1000" y="620" width="30" height="900" fill="#5b6782" /><rect x="930" y="770" width="90" height="20" fill="#5b6782" />
          <g transform={`translate(930 780) rotate(${camAng + Math.sin(t * 2) * 6})`}>
            <rect x="-30" y="-40" width="170" height="80" rx="14" fill="#e8ecf3" stroke="#8e9ab3" strokeWidth="5" />
            <circle cx="140" cy="0" r="30" fill="#14181f" /><circle cx="140" cy="0" r="12" fill="#4f9dff" />
            <circle cx="0" cy="-20" r="10" fill={Math.sin(t * 8) > 0 ? '#ff2b3b' : '#5a1f1f'} />
          </g>
          <g transform="translate(250 900)">
            <rect x="-170" y="-50" width="340" height="90" rx="20" fill="#e9364f" />
            <T x="0" y="12" fontSize="40" fill="#fff">● REC · PEPE</T>
          </g>
        </g>
      ) : null}
    </Lienzo>
  );
};

// Barra de noticias "ÚLTIMA HORA".
const TITULARES = 'PEPE LLEVA 0 PASOS HOY  •  EXPERTOS NO SABEN QUÉ HACER  •  SU SOMBRA SIGUE DE VACACIONES  •  LAS PALOMAS DEL PARQUE PREGUNTAN POR ÉL  •  TRÁFICO PEATONAL BAJA 80%  •  VENDEDORES DE TENIS PIDEN AYUDA  •  ';
export const Noticiero = ({ t }) => {
  const e = clave(t, [[10.6, 0], [11.0, 1], [39.3, 1], [39.6, 0]]);
  if (e <= 0) return null;
  const x = -((t - 10.6) * 220) % 3600;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1770, height: 96, opacity: e, transform: `translateY(${(1 - e) * 120}px)`, overflow: 'hidden', background: '#0f1a33' }}>
      <div style={{ position: 'absolute', left: x + 290, top: 0, whiteSpace: 'nowrap', fontFamily: FUENTE, fontWeight: 700, fontSize: 44, color: '#fff', lineHeight: '96px' }}>
        {TITULARES}{TITULARES}{TITULARES}
      </div>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 270, height: 96, background: '#e9364f', display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap',
        fontFamily: FUENTE, fontWeight: 700, fontSize: 32, color: '#fff' }}>ÚLTIMA HORA</div>
    </div>
  );
};

export const EnVivo = ({ t }) => (t < 0.2 || t > 52.8 ? null : (
  <div style={{ position: 'absolute', left: 50, top: 170, display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(15,26,51,0.85)', borderRadius: 14, padding: '10px 20px' }}>
    <div style={{ width: 20, height: 20, borderRadius: 10, background: Math.sin(t * 6) > -0.3 ? '#ff2b3b' : '#5a1f1f' }} />
    <div style={{ fontFamily: FUENTE, fontWeight: 700, fontSize: 32, color: '#fff' }}>EN VIVO</div>
  </div>
));
