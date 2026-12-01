import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Capa, Lienzo } from './Capa';
import { Cuarto, Laptop } from './Laptop';
import { ChipPlaca, Contador, Rejilla, Silicio, Transistor } from './Micro';
import { Bits, Cinta, Cocina, Regla, Reloj } from './Logica';
import { BotonSeguir, FUENTE } from './Paneles';
import { Subtitulos } from './Subs';
import { azar, bezier, clave, lim, pop, prog } from './util';

// --- Pantalla del portátil al inicio: un interruptor que se acelera. ---
const FLIPS = [0.3, 0.9, 1.5, 2.28, 2.74, 3.3];
const estadoInterruptor = (t) => {
  if (t < 4.9) return { on: FLIPS.filter((f) => f <= t).length % 2 === 1, rapido: 0 };
  let fase = 0;
  for (let k = 4.9; k < t; k += 1 / 30) fase += (3 + 12 * lim((k - 4.9) / 1.3)) / 30;
  return { on: Math.floor(fase) % 2 === 0, rapido: lim((t - 5.3) / 0.8) };
};

const PantallaInterruptor = ({ t }) => {
  const { on, rapido } = estadoInterruptor(t);
  const cuenta = pop(t, 5.05, 0.4);
  const v = Math.pow(10, lim((t - 5.1) / 1.4) * Math.log10(3e9));
  const kx = on ? 600 : 480;
  return (
    <g>
      <rect x="262" y="752" width="556" height="366" fill={on ? '#0f2a2a' : '#0b1630'} />
      <rect x="420" y="845" width="240" height="120" rx="60" fill={on ? '#2fd27a' : '#3a4560'} />
      {rapido > 0 ? (
        <>
          <rect x="420" y="845" width="240" height="120" rx="60" fill="#2fd27a" opacity={0.5 * rapido} />
          <rect x="440" y="865" width="200" height="80" rx="40" fill="#fff" opacity={0.35 * rapido} />
        </>
      ) : null}
      <circle cx={kx} cy="905" r="46" fill="#fff" opacity={1 - rapido * 0.5} />
      {rapido > 0 ? <circle cx={kx === 600 ? 480 : 600} cy="905" r="46" fill="#fff" opacity={rapido * 0.5} /> : null}
      <text x="540" y="810" textAnchor="middle" fontFamily={FUENTE} fontWeight="700" fontSize="40" fill={on ? '#2fd27a' : '#8e9ab3'}>{on ? 'PRENDIDO' : 'APAGADO'}</text>
      {cuenta > 0 ? (
        <g style={{ transform: `scale(${cuenta})`, transformOrigin: '540px 1040px' }}>
          <text x="540" y="1050" textAnchor="middle" fontFamily={FUENTE} fontWeight="700" fontSize="58" fill="#fff">{Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}</text>
          <text x="540" y="1092" textAnchor="middle" fontFamily={FUENTE} fontWeight="600" fontSize="28" fill="#8fdcff">veces por segundo</text>
        </g>
      ) : null}
    </g>
  );
};

// --- Pantalla al final: "¿piensa?" → solo interruptores. ---
const PantallaPiensa = ({ t }) => {
  const cerebro = pop(t, 56.55, 0.45);
  const bits = lim((t - 57.35) / 0.4);
  return (
    <g>
      <rect x="262" y="752" width="556" height="366" fill="#0b1630" />
      {cerebro > 0 ? (
        <g opacity={1 - bits} style={{ transform: `scale(${cerebro})`, transformOrigin: '540px 935px' }}>
          <ellipse cx="500" cy="925" rx="85" ry="95" fill="#ff8fb1" />
          <ellipse cx="582" cy="925" rx="85" ry="95" fill="#ff8fb1" />
          <path d="M 541 840 V 1015 M 470 880 q 30 20 0 45 q -30 25 10 50 M 610 880 q -30 20 0 45 q 30 25 -10 50" stroke="#d65b85" strokeWidth="8" fill="none" strokeLinecap="round" />
          <text x="700" y="850" fontFamily={FUENTE} fontWeight="700" fontSize="90" fill="#ffd23f">?</text>
        </g>
      ) : null}
      {bits > 0 ? (
        <g opacity={bits}>
          {[...Array(8)].map((_, i) => [...Array(4)].map((__, j) => {
            const on = azar(i * 5 + j * 11 + Math.floor(t * 8)) > 0.5;
            return <text key={`${i}${j}`} x={330 + i * 60} y={850 + j * 62} textAnchor="middle" fontFamily={FUENTE} fontWeight="700" fontSize="48" fill={on ? '#2fd27a' : '#3a4560'}>{on ? '1' : '0'}</text>;
          }))}
          <text x="540" y="1100" textAnchor="middle" fontFamily={FUENTE} fontWeight="700" fontSize="34" fill="#fff">solo interruptores</text>
        </g>
      ) : null}
    </g>
  );
};

const Avion = ({ t }) => {
  const p = prog(t, 55.75, 56.9);
  if (p <= 0 || p >= 1) return null;
  const [x, y] = bezier(p, [-120, 1650], [300, 1500], [700, 700], [1200, 560]);
  const [x2, y2] = bezier(Math.max(0, p - 0.02), [-120, 1650], [300, 1500], [700, 700], [1200, 560]);
  const ang = (Math.atan2(y - y2, x - x2) * 180) / Math.PI;
  return (
    <Lienzo>
      <path d="M -120 1650 C 300 1500, 700 700, 1200 560" stroke="#fff" strokeWidth="6" strokeDasharray="18 16" fill="none" pathLength="1"
        strokeDashoffset="0" opacity="0.35" style={{ strokeDasharray: `${p} 1` }} />
      <g transform={`translate(${x} ${y}) rotate(${ang})`}>
        <path d="M 60 0 L -50 -40 L -20 0 L -50 40 Z" fill="#ffffff" />
        <path d="M 60 0 L -20 0 L -50 40 Z" fill="#c9d3e6" />
      </g>
    </Lienzo>
  );
};

const Viento = ({ t }) => (
  <Lienzo>
    {[...Array(6)].map((_, i) => {
      const p = ((t - 53.3) * 1.4 + i / 6) % 1;
      const frio = lim((t - 54.2) / 1.2);
      return <path key={i} d={`M ${800 + p * 260} ${1195 + i * 14} q 30 -14 60 0`} stroke={frio > 0.5 ? '#8fdcff' : '#ff8a3d'} strokeWidth="7"
        fill="none" strokeLinecap="round" opacity={(1 - p) * (1 - prog(t, 55.4, 55.9))} />;
    })}
  </Lienzo>
);

const Etiqueta = ({ t, desde, hasta, texto, x, y, color = '#39d0ff' }) => {
  const e = pop(t, desde, 0.4);
  if (e <= 0 || t > hasta) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${e})`, background: color, color: '#06101f',
      fontFamily: FUENTE, fontWeight: 700, fontSize: 44, padding: '14px 34px', borderRadius: 40, whiteSpace: 'nowrap', boxShadow: `0 0 40px ${color}88` }}>{texto}</div>
  );
};

export const Video = () => {
  const f = useCurrentFrame();
  const t = f / 30;

  // Cámara interna del primer portátil.
  const s1 = clave(t, [[0, 1.32], [4.5, 1.2], [7.0, 1.0], [7.7, 1.0], [8.7, 1.5]]);
  const o1 = clave(t, [[0, 935], [7.0, 1050], [7.7, 1050], [8.7, 1235]]);
  const s10 = clave(t, [[53.3, 1.5], [55.5, 1.45], [56.3, 1.0]]);

  const sonidos = [
    ...FLIPS.map((x) => ['clic', x, 0.45]),
    ...[...Array(12)].map((_, i) => ['tic', 4.95 + i * 0.11, 0.22]),
    ['pop', 5.05, 0.35],
    ...[7.7, 9.55, 12.0, 12.85, 15.6, 23.6, 27.85, 40.55, 44.1, 53.25].map((x) => ['whoosh', x, 0.38]),
    ['ding', 8.95, 0.3], ['pop', 10.0, 0.3], ['pop', 10.95, 0.4], ['pop', 13.65, 0.35], ['pop', 16.75, 0.4],
    ['clic', 18.83, 0.6], ['ding', 19.2, 0.3], ['clic', 21.43, 0.6], ['tic', 21.65, 0.35],
    ['ding', 25.36, 0.35], ['pop', 25.99, 0.35], ['pop', 26.71, 0.35],
    ['whoosh', 28.4, 0.3], ['tic', 31.55, 0.4], ['tic', 32.24, 0.4], ['clic', 32.87, 0.7], ['ding', 32.95, 0.35],
    ['whoosh', 34.2, 0.3],
    ...[...Array(4)].map((_, i) => ['tic', 35.8 + i * 0.6, 0.45]),
    ['whoosh', 37.7, 0.35], ['pop', 37.85, 0.35],
    ['whoosh', 41.7, 0.3], ['ding', 42.64, 0.4], ['pop', 41.8, 0.3],
    ['pop', 46.5, 0.3], ['pop', 46.75, 0.3], ['pop', 47.0, 0.3], ['pop', 49.3, 0.3], ['pop', 49.6, 0.3],
    ['alerta', 51.4, 0.3], ['temblor', 52.3, 0.35],
    ['whoosh', 55.75, 0.4], ['pop', 56.55, 0.35], ['pop', 57.35, 0.35], ['pop', 58.55, 0.4], ['clic', 59.3, 0.7],
  ];

  return (
    <AbsoluteFill style={{ background: '#0b1430', overflow: 'hidden' }}>
      <style>{`@font-face { font-family: '${FUENTE}'; src: url('${staticFile('BeVietnamPro-Medium.ttf')}'); font-weight: 500 600; }
@font-face { font-family: '${FUENTE}'; src: url('${staticFile('BeVietnamPro-Bold.ttf')}'); font-weight: 700; }`}</style>

      {/* 1. Portátil en el escritorio → rayos X → procesador */}
      <Capa t={t} sale={{ a: 9.55, b: 10.4, K: 7, px: 540, py: 1235, cx: 380, cy: 1150 }}>
        <AbsoluteFill style={{ transform: `scale(${s1})`, transformOrigin: `540px ${o1}px` }}>
          <Cuarto t={t} />
          <Laptop t={t} xray={clave(t, [[7.75, 0], [8.3, 1]])} brillo={clave(t, [[8.85, 0], [9.2, 1]]) * (0.8 + 0.2 * Math.sin(t * 10))}
            pantalla={<PantallaInterruptor t={t} />} />
        </AbsoluteFill>
        <Etiqueta t={t} desde={8.95} hasta={9.6} texto="PROCESADOR" x={540} y={1135} />
      </Capa>

      {/* 2. El chip junto a una uña */}
      <Capa t={t} entra={{ a: 9.55, b: 10.4, K: 7, ox: 380, oy: 1150 }} sale={{ a: 12.0, b: 12.85, K: 7, px: 380, py: 1150 }}>
        <ChipPlaca t={t} />
      </Capa>

      {/* 3. El silicio */}
      <Capa t={t} entra={{ a: 12.0, b: 12.85, K: 7 }} sale={{ a: 12.85, b: 13.6, K: 9, px: 215, py: 735 }}>
        <Silicio t={t} />
      </Capa>

      {/* 4. Miles de millones de transistores */}
      <Capa t={t} entra={{ a: 12.85, b: 13.6, K: 9 }} sale={{ a: 15.6, b: 16.45, K: 12, px: 540, py: 1150 }}>
        <Rejilla t={t} />
      </Capa>

      {/* 5. Un transistor: corriente = 1, sin corriente = 0 */}
      <Capa t={t} entra={{ a: 15.6, b: 16.45, K: 12 }} sale={{ a: 23.6, b: 24.3, K: 0.3, px: 540, py: 1150 }}>
        <Transistor t={t} />
      </Capa>

      {/* 6. Unos y ceros → letras, colores, este video */}
      <Capa t={t} entra={{ a: 23.6, b: 24.3, K: 0.3 }} sale={{ a: 27.85, b: 28.55, K: 4, px: 540, py: 1285 }}>
        <Bits t={t} />
      </Capa>

      {/* 7. Instrucciones en la cinta + el reloj */}
      <Capa t={t} entra={{ a: 27.85, b: 28.55, K: 4 }} sale={{ a: 40.55, b: 41.35, K: 6, px: 540, py: 940 }}>
        <Cinta t={t} />
        <Reloj t={t} />
        <Contador t={t} desde={37.85} hasta={40.3} valor={3e9} sub="pulsos por segundo (3 GHz)" y={940} sube={0.8} />
      </Capa>

      {/* 8. La luz en un pulso */}
      <Capa t={t} entra={{ a: 40.55, b: 41.35, K: 6 }} sale={{ a: 44.1, b: 44.9, K: 0.3, px: 540, py: 1150 }}>
        <Regla t={t} />
      </Capa>

      {/* 9. Núcleos = cocineros; luego el calor */}
      <Capa t={t} entra={{ a: 44.1, b: 44.9, K: 0.3 }} sale={{ a: 53.25, b: 54.1, K: 0.22, px: 540, py: 1150 }}>
        <Cocina t={t} />
      </Capa>

      {/* 10. De vuelta al portátil: ventilador, y el final */}
      <Capa t={t} entra={{ a: 53.25, b: 54.1, K: 0.22, ox: 540, oy: 1235 }}>
        <AbsoluteFill style={{ transform: `scale(${s10})`, transformOrigin: '540px 1235px' }}>
          <Cuarto t={t} />
          <Laptop t={t} xray={clave(t, [[55.5, 1], [56.1, 0]])} calor={clave(t, [[53.6, 1], [55.4, 0]])} brillo={0.8}
            aspas={(t - 53.25) * 1500} pantalla={<PantallaPiensa t={t} />} />
          <Viento t={t} />
        </AbsoluteFill>
        <Etiqueta t={t} desde={54.45} hasta={55.6} texto="VENTILADOR" x={760} y={1020} color="#8fdcff" />
      </Capa>

      {/* Capas fijas */}
      <Contador t={t} desde={13.65} hasta={15.7} valor={28e9} sub="transistores en un chip Apple M4" y={1640} sube={0.9} />
      <Avion t={t} />
      <BotonSeguir t={t} desde={58.55} toque={59.3} />

      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(3,6,16,0.75) 0%, rgba(3,6,16,0.45) 22%, rgba(3,6,16,0) 34%)' }} />
      <Img src={staticFile('grano.png')} style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, opacity: 0.05, mixBlendMode: 'overlay' }} />
      <Subtitulos t={t} />

      <Audio src={staticFile('voz.mp3')} />
      {sonidos.map(([n, en, vol], i) => (
        <Sequence key={i} from={Math.round(en * 30)} durationInFrames={60}>
          <Audio src={staticFile(`${n}.mp3`)} volume={vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
