import React from 'react';
import { Lienzo } from './Capa';
import { FUENTE } from './Paneles';
import { azar, clave, lim, miles, pop, prog, suave } from './util';

const FONDO = (c) => <rect x="-3000" y="-3000" width="7080" height="7920" fill={c} />;
const T = (props) => <text fontFamily={FUENTE} fontWeight="700" textAnchor="middle" {...props} />;

// ---------------------------------------------------------------------------
// Nivel 6: unos y ceros que forman letras, colores y este video.
// ---------------------------------------------------------------------------
const fila = (semilla, n = 60) => [...Array(n)].map((_, i) => (azar(semilla + i * 3.7) > 0.5 ? '1' : '0'));

export const Bits = ({ t }) => {
  const letra = pop(t, 25.36, 0.45);
  const color = pop(t, 25.99, 0.45);
  const video = pop(t, 26.71, 0.5);
  const salLetra = 1 - prog(t, 25.95, 26.3);
  const salColor = 1 - prog(t, 26.65, 26.95);
  const filas = [[880, 0.9, 1], [960, 1.3, 2], [1040, 0.7, 3], [1680, 1.1, 4], [1760, 0.8, 5]];
  const pixeles = [];
  if (video > 0) {
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 18; j++) {
        const px = (i + 0.5) / 12; const py = (j + 0.5) / 18;
        const tri = px > 0.36 && px < 0.68 && Math.abs(py - 0.5) < ((0.68 - px) / 0.32) * 0.15;
        const delay = (i + j) * 0.012;
        const a = lim((t - 26.71 - delay) / 0.2);
        const h = 200 + 140 * py + 40 * Math.sin(i * 0.7);
        pixeles.push(<rect key={`${i}-${j}`} x={350 + i * 31.6} y={1000 + j * 31.6} width="29" height="29" rx="4"
          fill={tri ? '#ffffff' : `hsl(${h}, 80%, ${45 + 15 * azar(i * 19 + j)}%)`} opacity={a} />);
      }
    }
  }
  return (
    <Lienzo>
      {FONDO('#081226')}
      {filas.map(([y, v, s], k) => (
        <g key={k} opacity={video > 0 ? 0.25 : 0.55}>
          {fila(s * 100).map((d, i) => {
            const x = ((i * 46 - (t - 23) * v * 260) % 2760 + 2760) % 2760 - 300;
            return <T key={i} x={x} y={y} fontSize="52" fill="#39d0ff">{d}</T>;
          })}
        </g>
      ))}
      {/* Letra */}
      {letra > 0 && salLetra > 0 ? (
        <g opacity={salLetra}>
          <rect x="200" y="1105" width="680" height="110" rx="20" fill="#0f2a55" stroke="#4f86ff" strokeWidth="5" />
          <T x="540" y="1185" fontSize="70" fill="#fff" letterSpacing="14">01000001</T>
          <path d="M 540 1240 v 70" stroke="#fff" strokeWidth="8" markerEnd="" />
          <path d="M 515 1290 l 25 30 l 25 -30" stroke="#fff" strokeWidth="8" fill="none" />
          <T x="540" y="1560" fontSize="260" fill="#fff" style={{ transform: `scale(${letra})`, transformOrigin: '540px 1470px' }}>A</T>
        </g>
      ) : null}
      {/* Color */}
      {color > 0 && salColor > 0 ? (
        <g opacity={salColor} style={{ transform: `scale(${lim(color)})`, transformOrigin: '540px 1300px' }}>
          {[['11111111', '#ff4b5c'], ['01101010', '#2fd27a'], ['00111101', '#4f86ff']].map(([b, c], i) => (
            <g key={b}>
              <rect x="90" y={1120 + i * 120} width="470" height="96" rx="18" fill="#0f1a33" stroke={c} strokeWidth="5" />
              <T x="325" y={1188 + i * 120} fontSize="56" fill={c} letterSpacing="8">{b}</T>
            </g>
          ))}
          <path d="M 590 1300 h 90 m -26 -26 l 26 26 l -26 26" stroke="#fff" strokeWidth="8" fill="none" />
          <rect x="720" y="1160" width="270" height="270" rx="24" fill="#ff6a3d" />
          <rect x="720" y="1160" width="270" height="270" rx="24" fill="none" stroke="#fff" strokeWidth="6" />
        </g>
      ) : null}
      {/* Este video */}
      {video > 0 ? (
        <g style={{ transform: `scale(${lim(video)})`, transformOrigin: '540px 1285px' }}>
          <rect x="320" y="960" width="440" height="650" rx="54" fill="#0b0d14" stroke="#2b3145" strokeWidth="12" />
          {pixeles}
        </g>
      ) : null}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// Nivel 7: cinta de instrucciones + reloj que marca el ritmo.
// ---------------------------------------------------------------------------
const ESTACIONES = [[230, 'BUSCA', 31.55], [540, 'DESCIFRA', 32.24], [850, 'EJECUTA', 32.87]];

const Lupa = ({ x, y, activo, t }) => (
  <g transform={`translate(${x + (activo ? Math.sin(t * 14) * 18 : 0)} ${y})`}>
    <circle cx="0" cy="-10" r="42" fill="#bfe8ff" fillOpacity="0.25" stroke="#fff" strokeWidth="10" />
    <path d="M 30 22 l 34 34" stroke="#fff" strokeWidth="16" strokeLinecap="round" />
  </g>
);
const Engrane = ({ x, y, ang, r = 46, color = '#fff' }) => {
  const dientes = 8; let d = '';
  for (let i = 0; i < dientes * 2; i++) {
    const a = (i / (dientes * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : r + 14;
    const a2 = ((i + 1) / (dientes * 2)) * Math.PI * 2;
    d += `${i ? 'L' : 'M'} ${Math.cos(a) * rr} ${Math.sin(a) * rr} L ${Math.cos(a2) * rr} ${Math.sin(a2) * rr} `;
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang})`}>
      <path d={`${d}Z`} fill={color} /><circle r={r * 0.4} fill="#26324f" />
    </g>
  );
};
const Prensa = ({ x, baja }) => (
  <g>
    <rect x={x - 14} y="1080" width="28" height={80 + baja * 110} fill="#c9d3e6" />
    <rect x={x - 70} y={1150 + baja * 110} width="140" height="40" rx="8" fill="#fff" />
  </g>
);

const Tarjeta = ({ x, texto, color = '#1b2232', fondo = '#fff', alfa = 1, estela = 0 }) => (
  <g opacity={alfa}>
    {estela > 0 ? <rect x={x - 85 - estela} y="1262" width={170 + estela} height="104" rx="16" fill={fondo} opacity="0.25" /> : null}
    <rect x={x - 85} y="1262" width="170" height="104" rx="16" fill={fondo} stroke="#9aa7c0" strokeWidth="4" />
    <T x={x} y="1332" fontSize={texto.length > 6 ? 36 : 50} fill={color}>{texto}</T>
  </g>
);

export const Cinta = ({ t }) => {
  // Tarjeta principal "2 + 3"
  const x = clave(t, [[28.4, -140], [29.9, 230], [31.95, 230], [32.2, 540], [32.6, 540], [32.85, 850], [33.3, 850], [33.9, 1260]]);
  const texto = t < 32.3 ? '2 + 3' : t < 32.95 ? 'SUMA 2,3' : '= 5';
  const rapido = t > 33.9;
  const vel = clave(t, [[33.9, 700], [34.6, 1300], [35.6, 450], [37.4, 450], [38.3, 3200], [40.4, 3200], [40.9, 0]]);
  // posición acumulada (integración simple por fotogramas)
  let avance = 0;
  for (let k = 33.9; k < t; k += 1 / 30) avance += clave(k, [[33.9, 700], [34.6, 1300], [35.6, 450], [37.4, 450], [38.3, 3200], [40.4, 3200], [40.9, 0]]) / 30;
  const cinta = (rapido ? avance : 0) + lim(x + 140, 0, 1400);
  const zoomOut = clave(t, [[35.3, 0], [36.2, 1]]);
  const activa = (i) => {
    if (!rapido) return Math.abs(x - ESTACIONES[i][0]) < 10 && t > ESTACIONES[i][2] - 0.1;
    return Math.sin(t * (vel / 40) + i * 2) > 0.3;
  };
  return (
    <Lienzo>
      {FONDO('#0b1430')}
      <g style={{ transform: `translate(0px, ${zoomOut * 330}px) scale(${1 - zoomOut * 0.24})`, transformOrigin: '540px 1300px' }}>
        {/* Máquinas */}
        {ESTACIONES.map(([ex, nombre, cuando], i) => {
          const on = activa(i);
          const visto = t > cuando;
          return (
            <g key={nombre}>
              <rect x={ex - 120} y="960" width="240" height="210" rx="24" fill="#26324f" stroke={on ? '#39d0ff' : '#3d4f7a'} strokeWidth="6" />
              <circle cx={ex} cy="945" r="16" fill={on ? '#2fd27a' : '#3d4f7a'} />
              {i === 0 ? <Lupa x={ex} y={1065} activo={on} t={t} /> : null}
              {i === 1 ? <><Engrane x={ex - 30} y={1060} ang={on ? t * 400 : t * 20} /><Engrane x={ex + 50} y={1100} r={26} ang={on ? -t * 600 : -t * 30} color="#8fdcff" /></> : null}
              {i === 2 ? <Prensa x={ex} baja={on ? (rapido ? 0.5 + 0.5 * Math.sin(t * 30) : clave(t, [[32.85, 0], [32.95, 1], [33.25, 0]])) : 0} /> : null}
              <g style={{ transform: `scale(${visto ? pop(t, cuando, 0.35) : 1})`, transformOrigin: `${ex}px 880px` }}>
                <rect x={ex - 120} y="850" width="240" height="64" rx="32" fill={visto ? '#4f86ff' : '#1a2544'} />
                <T x={ex} y="895" fontSize="36" fill={visto ? '#fff' : '#5b6782'}>{nombre}</T>
              </g>
            </g>
          );
        })}
        {/* Haz de la lupa */}
        {!rapido && t > 31.55 && t < 32.0 ? <path d={`M 200 1110 L 260 1110 L ${230 + Math.sin(t * 14) * 60 + 70} 1262 L ${230 + Math.sin(t * 14) * 60 - 70} 1262 Z`} fill="#bfe8ff" opacity="0.35" /> : null}
        {/* Cinta */}
        <rect x="-400" y="1370" width="1880" height="60" fill="#1a2238" />
        {[...Array(30)].map((_, i) => {
          const dx = ((i * 80 + cinta) % 2400) - 600;
          return <rect key={i} x={dx} y="1374" width="40" height="8" rx="4" fill="#3d4f7a" />;
        })}
        {[...Array(12)].map((_, i) => (
          <g key={i} transform={`rotate(${cinta * 0.9} ${-60 + i * 120} 1440)`}>
            <circle cx={-60 + i * 120} cy="1440" r="34" fill="#26324f" stroke="#3d4f7a" strokeWidth="5" />
            <line x1={-60 + i * 120 - 24} y1="1440" x2={-60 + i * 120 + 24} y2="1440" stroke="#5b6782" strokeWidth="6" />
          </g>
        ))}
        {/* Tarjetas */}
        {!rapido ? <Tarjeta x={x} texto={texto} fondo={texto === '= 5' ? '#2fd27a' : '#fff'} /> : null}
        {rapido ? [...Array(6)].map((_, i) => {
          const cx = ((i * 340 + avance) % 2040) - 300;
          const k = Math.floor((i * 340 + avance) / 2040) + i;
          const ops = ['2 + 3', '7 × 4', 'SALTA', 'GUARDA', '9 − 1', 'LEE'];
          const listo = cx > 850;
          return <Tarjeta key={i} x={cx} texto={listo ? '✓' : ops[k % 6]} fondo={listo ? '#2fd27a' : '#fff'} estela={vel > 2000 ? 160 : 0} />;
        }) : null}
      </g>
    </Lienzo>
  );
};

// Onda cuadrada del reloj (capa encima de la cinta).
export const Reloj = ({ t }) => {
  const e = clave(t, [[35.5, 0], [36.2, 1]]);
  if (e <= 0) return null;
  let P = clave(t, [[37.6, 170], [38.6, 14]]);
  let off;
  if (t >= 40.43) {
    P = clave(t, [[40.43, 14], [40.95, 760]]);
    off = 540 - P / 4;
  } else {
    off = -(t - 35.5) * (P / 0.6) * (t > 37.6 ? 1 : 1);
    off = -((t - 35.5) * 283);
  }
  const y0 = 940; const A = 105;
  let d = '';
  const x0 = 230; const x1 = 1040;
  for (let x = x0; x <= x1; x += Math.max(1, Math.min(6, P / 8))) {
    const fase = ((((x - off) % P) + P) % P) / P;
    const yy = fase < 0.5 ? y0 - A : y0 + A;
    d += `${x === x0 ? 'M' : 'L'} ${x.toFixed(1)} ${yy} `;
  }
  const solo = t >= 40.43;
  const ang = ((t - 35.5) / 0.6) * 360;
  return (
    <Lienzo style={{ opacity: e, transform: `translateY(${(1 - e) * -80}px)` }}>
      <rect x="40" y="760" width="1000" height="360" rx="40" fill="#0e1a38" stroke="#26324f" strokeWidth="5" />
      <circle cx="135" cy="940" r="70" fill="#fff" />
      <circle cx="135" cy="940" r="58" fill="#0e1a38" />
      <line x1="135" y1="940" x2={135 + Math.sin((ang * Math.PI) / 180) * 44} y2={940 - Math.cos((ang * Math.PI) / 180) * 44} stroke="#ffd23f" strokeWidth="10" strokeLinecap="round" />
      <circle cx="135" cy="940" r="9" fill="#ffd23f" />
      <path d={d} stroke={solo ? '#4f86ff' : P < 40 ? '#8fdcff' : '#39d0ff'} strokeWidth={P < 40 ? 3 : 8} fill="none" strokeLinejoin="round" opacity={solo ? 0.5 : 1} />
      {solo ? (
        <path d={`M ${540 - P / 4} ${y0 + A} L ${540 - P / 4} ${y0 - A} L ${540 + P / 4} ${y0 - A} L ${540 + P / 4} ${y0 + A}`}
          stroke="#ffd23f" strokeWidth="10" fill="none" strokeLinejoin="round" />
      ) : null}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// Nivel 8: la luz recorre apenas 10 cm durante un pulso.
// ---------------------------------------------------------------------------
export const Regla = ({ t }) => {
  const p = suave(prog(t, 41.7, 42.85));
  const lx = 90 + 900 * p;
  const llega = pop(t, 42.64, 0.45);
  const dato = pop(t, 41.8, 0.4);
  return (
    <Lienzo>
      {FONDO('#060b18')}
      {[...Array(50)].map((_, i) => <circle key={i} cx={azar(i) * 1080} cy={azar(i + 9) * 1920} r={1 + azar(i + 3) * 2.5} fill="#fff" opacity={0.15 + azar(i + 4) * 0.4} />)}
      {/* Un pulso */}
      <path d="M 90 1080 L 90 960 L 990 960 L 990 1080" stroke="#ffd23f" strokeWidth="10" fill="none" strokeLinejoin="round" />
      <T x="540" y="935" fontSize="42" fill="#ffd23f">1 pulso</T>
      {/* Regla */}
      <rect x="60" y="1180" width="960" height="160" rx="14" fill="#f2c94c" stroke="#a9851f" strokeWidth="5" />
      {[...Array(101)].map((_, i) => (
        <line key={i} x1={90 + i * 9} y1="1180" x2={90 + i * 9} y2={1180 + (i % 10 === 0 ? 62 : i % 5 === 0 ? 42 : 26)} stroke="#5a420c" strokeWidth={i % 10 === 0 ? 4 : 2} />
      ))}
      {[...Array(11)].map((_, i) => <T key={i} x={90 + i * 90} y="1300" fontSize="34" fill="#5a420c">{i}</T>)}
      <T x="985" y="1332" fontSize="22" fill="#5a420c">cm</T>
      {/* Luz */}
      {t > 41.6 ? (
        <g>
          <defs>
            <linearGradient id="estela" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff6c8" stopOpacity="0" /><stop offset="1" stopColor="#fff6c8" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <rect x="90" y="1135" width={Math.max(1, lx - 90)} height="18" rx="9" fill="url(#estela)" />
          <circle cx={lx} cy="1144" r={50 + 10 * Math.sin(t * 20)} fill="#fff6c8" opacity="0.35" />
          <circle cx={lx} cy="1144" r="22" fill="#fff" />
        </g>
      ) : null}
      {dato > 0 ? (
        <g style={{ transform: `scale(${dato})`, transformOrigin: '540px 1450px' }}>
          <rect x="190" y="1405" width="700" height="90" rx="45" fill="#14213f" stroke="#39d0ff" strokeWidth="4" />
          <T x="540" y="1465" fontSize="40" fill="#cfefff">luz: 300.000 km por segundo</T>
        </g>
      ) : null}
      {llega > 0 ? (
        <g style={{ transform: `scale(${llega})`, transformOrigin: '540px 1630px' }}>
          <T x="540" y="1680" fontSize="150" fill="#fff">10 cm</T>
        </g>
      ) : null}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// Nivel 9: los núcleos como cocineros. Luego, el calor.
// ---------------------------------------------------------------------------
const ICONOS = [
  (x, y) => <g><circle cx={x - 8} cy={y + 12} r="10" fill="#1b2232" /><path d={`M ${x + 2} ${y + 12} V ${y - 18} l 16 6`} stroke="#1b2232" strokeWidth="6" fill="none" /></g>,
  (x, y) => <g fill="none" stroke="#1b2232" strokeWidth="5"><circle cx={x} cy={y} r="20" /><ellipse cx={x} cy={y} rx="9" ry="20" /><line x1={x - 20} y1={y} x2={x + 20} y2={y} /></g>,
  (x, y) => <path d={`M ${x - 10} ${y - 16} L ${x + 16} ${y} L ${x - 10} ${y + 16} Z`} fill="#e9576b" />,
  (x, y) => <path d={`M ${x - 20} ${y - 14} h 40 v 24 h -26 l -10 10 v -10 h -4 Z`} fill="#4f86ff" />,
  (x, y) => <g><rect x={x - 22} y={y - 12} width="44" height="26" rx="10" fill="#2fd27a" /><circle cx={x + 10} cy={y + 1} r="4" fill="#fff" /><rect x={x - 16} y={y - 1} width="12" height="4" fill="#fff" /></g>,
  (x, y) => <g><rect x={x - 20} y={y - 16} width="40" height="32" rx="4" fill="none" stroke="#1b2232" strokeWidth="5" /><path d={`M ${x - 16} ${y + 12} l 12 -14 l 8 8 l 6 -6 l 8 12 Z`} fill="#2fd27a" /></g>,
  (x, y) => <g><rect x={x - 20} y={y - 14} width="40" height="28" rx="3" fill="none" stroke="#1b2232" strokeWidth="5" /><path d={`M ${x - 20} ${y - 14} l 20 16 l 20 -16`} stroke="#1b2232" strokeWidth="5" fill="none" /></g>,
  (x, y) => <path d={`M ${x} ${y + 18} l -18 -18 a 10 10 0 0 1 18 -12 a 10 10 0 0 1 18 12 Z`} fill="#e9576b" />,
];

const Cocinero = ({ x, y, t, i, sudor }) => {
  const a = t * 6 + i;
  const mx = x + 160 + Math.cos(a) * 16; const my = y + 158 + Math.sin(a) * 6;
  return (
    <g>
      <rect x={x + 22} y={y + 150} width="96" height="80" rx="30" fill="#ffffff" stroke="#c9d3e6" strokeWidth="4" />
      <line x1={x + 100} y1={y + 168} x2={mx} y2={my} stroke="#f0c19c" strokeWidth="14" strokeLinecap="round" />
      <line x1={mx} y1={my} x2={mx + 10} y2={my - 40} stroke="#8a6650" strokeWidth="7" strokeLinecap="round" />
      <circle cx={x + 70} cy={y + 120} r="34" fill="#f0c19c" />
      <circle cx={x + 60} cy={y + 116} r="4" fill="#1b2232" /><circle cx={x + 82} cy={y + 116} r="4" fill="#1b2232" />
      <path d={`M ${x + 60} ${y + 132} q 10 8 22 0`} stroke="#1b2232" strokeWidth="4" fill="none" />
      <rect x={x + 42} y={y + 62} width="56" height="30" fill="#fff" stroke="#c9d3e6" strokeWidth="3" />
      {[0, 1, 2].map((k) => <circle key={k} cx={x + 48 + k * 22} cy={y + 58} r="20" fill="#fff" stroke="#c9d3e6" strokeWidth="3" />)}
      {sudor > 0 ? <path d={`M ${x + 108} ${y + 100 + ((t * 60 + i * 10) % 30)} q 6 10 0 14 q -6 -4 0 -14`} fill="#8fdcff" opacity={sudor} /> : null}
    </g>
  );
};

export const Cocina = ({ t }) => {
  const s = clave(t, [[46.0, 2.05], [46.95, 1]]);
  const fx = clave(t, [[46.0, 310], [46.95, 540]]);
  const fy = clave(t, [[46.0, 770], [46.95, 1130]]);
  const calor = clave(t, [[51.3, 0], [52.5, 1]]);
  const tiles = [];
  for (let k = 0; k < 8; k++) {
    const x = 90 + (k % 2) * 460; const y = 650 + Math.floor(k / 2) * 255;
    const aparece = k === 0 ? 1 : pop(t, 46.45 + k * 0.08, 0.4);
    const pedido = pop(t, 49.3 + k * 0.09, 0.4);
    tiles.push(
      <g key={k}>
        <rect x={x} y={y} width="440" height="235" rx="18" fill="#dfe5ef" />
        <g opacity="0.5">{[...Array(11)].map((_, c) => [...Array(6)].map((__, r) => ((c + r) % 2 ? <rect key={`${c}${r}`} x={x + c * 40} y={y + r * 40} width="40" height="40" fill="#c9d1e0" /> : null)))}</g>
        <rect x={x} y={y} width="440" height="235" rx="18" fill="#ff4b2b" opacity={calor * (0.35 + 0.15 * Math.sin(t * 8 + k))} />
        <rect x={x} y={y} width="440" height="235" rx="18" fill="none" stroke="#26324f" strokeWidth="6" />
        {/* Estufa y olla */}
        <rect x={x + 250} y={y + 150} width="150" height="70" rx="10" fill="#26324f" />
        <ellipse cx={x + 325} cy={y + 165} rx="64" ry="24" fill="#9aa7c0" />
        <ellipse cx={x + 325} cy={y + 160} rx="54" ry="16" fill={calor > 0.5 ? '#ff8a3d' : '#e9b24a'} />
        {aparece > 0 ? [0, 1, 2].map((m) => (
          <path key={m} d={`M ${x + 300 + m * 24} ${y + 140 - ((t * 40 + m * 15) % 45)} q 10 -12 0 -24`} stroke="#fff" strokeWidth="5" fill="none" opacity={0.6} strokeLinecap="round" />
        )) : null}
        <g style={{ transform: `scale(${aparece})`, transformOrigin: `${x + 70}px ${y + 200}px` }}>
          <Cocinero x={x} y={y - 20} t={t} i={k} sudor={calor} />
        </g>
        {/* Pedido */}
        {pedido > 0 ? (
          <g style={{ transform: `translateY(${(1 - lim(pedido)) * -120}px) rotate(${(k % 2 ? 6 : -6)}deg)`, transformOrigin: `${x + 365}px ${y + 50}px` }}>
            <rect x={x + 320} y={y + 14} width="90" height="90" rx="8" fill="#fffbe6" stroke="#c9b36b" strokeWidth="3" />
            {ICONOS[k](x + 365, y + 60)}
          </g>
        ) : null}
        <T x={x + 52} y={y + 226} fontSize="22" fill="#5b6782">{`N${k + 1}`}</T>
      </g>,
    );
  }
  return (
    <Lienzo>
      {FONDO(calor > 0 ? `rgb(${Math.round(11 + calor * 40)},${Math.round(20 - calor * 6)},${Math.round(48 - calor * 25)})` : '#0b1430')}
      <g style={{ transform: `translate(${540 - fx}px, ${1130 - fy}px) scale(${s})`, transformOrigin: `${fx}px ${fy}px` }}>
        <rect x="60" y="620" width="960" height="1050" rx="36" fill="#1d2028" stroke={calor > 0.3 ? '#ff6a3d' : '#39d0ff'} strokeWidth="8" />
        {tiles}
        {/* Ondas de calor */}
        {calor > 0 ? [...Array(7)].map((_, i) => {
          const p = ((t - 51.3) * 0.9 + i / 7) % 1;
          return <path key={i} d={`M ${140 + i * 130} ${600 - p * 140} q 20 -25 0 -50 q -20 -25 0 -50`} stroke="#ff8a3d" strokeWidth="10" fill="none" strokeLinecap="round" opacity={calor * (1 - p)} />;
        }) : null}
      </g>
      {/* Termómetro */}
      {calor > 0 ? (
        <g opacity={lim(calor * 2)}>
          <rect x="140" y="1720" width="800" height="56" rx="28" fill="#14213f" stroke="#fff" strokeWidth="4" />
          <defs><linearGradient id="termo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#39d0ff" /><stop offset="0.6" stopColor="#ffd23f" /><stop offset="1" stopColor="#ff4b2b" /></linearGradient></defs>
          <rect x="148" y="1728" width={784 * (0.2 + 0.8 * calor)} height="40" rx="20" fill="url(#termo)" />
          <T x="540" y="1850" fontSize="56" fill="#fff">{`${Math.round(40 + 55 * calor)} °C`}</T>
        </g>
      ) : null}
    </Lienzo>
  );
};
