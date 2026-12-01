import React from 'react';
import { Lienzo } from './Capa';
import { FUENTE } from './Paneles';
import { Chispas, Cocina, FONDO, T } from './Piezas';
import { Carrera, Perfil, Truco } from './Horno';
import { azar, clave, lim, pop, prog, suave } from './util';

const Etq = ({ t, desde, x, y, texto, c = '#ffd23f' }) => {
  const e = pop(t, desde, 0.35);
  if (e <= 0) return null;
  return (
    <g style={{ transform: `scale(${e})`, transformOrigin: `${x}px ${y}px` }}>
      <rect x={x - 200} y={y - 42} width="400" height="84" rx="42" fill={c} />
      <T x={x} y={y + 16} fontSize="44" fill="#1b0f0a">{texto}</T>
    </g>
  );
};

// Mantequilla con cara. derrite 0–1.
const Mantequilla = ({ x, y, derrite = 0, t }) => {
  const h = 150 * (1 - derrite * 0.8); const w = 230 + derrite * 200;
  return (
    <g>
      {derrite > 0 ? <ellipse cx={x} cy={y} rx={w * 0.62} ry={16 + derrite * 18} fill="#ffe680" opacity="0.9" /> : null}
      <path d={`M ${x - w / 2} ${y} L ${x - w / 2 + derrite * 30} ${y - h} Q ${x} ${y - h - 20 * (1 - derrite)} ${x + w / 2 - derrite * 30} ${y - h} L ${x + w / 2} ${y} Z`} fill="#fff1a8" stroke="#e0c040" strokeWidth="5" />
      {derrite > 0.2 ? [...Array(3)].map((_, i) => <ellipse key={i} cx={x - w / 2 + 40 + i * (w / 3)} cy={y - h + 30 + ((t * 30 + i * 20) % 40)} rx="10" ry="16" fill="#ffe680" />) : null}
      <circle cx={x - 30} cy={y - h * 0.55} r="9" fill="#1b1410" /><circle cx={x + 30} cy={y - h * 0.55} r="9" fill="#1b1410" />
      <path d={derrite > 0.3 ? `M ${x - 22} ${y - h * 0.3 + 8} q 22 -14 44 0` : `M ${x - 22} ${y - h * 0.3} q 22 18 44 0`} stroke="#1b1410" strokeWidth="6" fill="none" strokeLinecap="round" />
      {derrite > 0.3 ? <path d={`M ${x + 50} ${y - h * 0.7} q 8 14 0 22 q -8 -6 0 -22`} fill="#8fdcff" /> : null}
    </g>
  );
};

// ---------------------------------------------------------------------------
// 3. Truco 1: la mantequilla
// ---------------------------------------------------------------------------
export const TrucoMantequilla = ({ t }) => {
  const pan = pop(t, 21.3, 0.45);
  const izq = t > 22.6; const der = t > 25.6;
  const derr = clave(t, [[22.7, 0], [23.5, 1]]);
  const corre = clave(t, [[23.85, 0], [24.9, 1]]);
  const bate = pop(t, 25.65, 0.4);
  const burbujas = prog(t, 26.8, 27.9);
  const infla = clave(t, [[28.1, 0], [28.9, 1]]);
  return (
    <Lienzo>
      <Cocina t={t} />
      <Truco t={t} desde={20.35} n={1} hasta={22.6} />
      {!izq && pan > 0 ? <g style={{ transform: `scale(${pan})`, transformOrigin: '540px 1300px' }}><Mantequilla x={540} y={1300} t={t} /></g> : null}
      {izq ? (
        <g>
          <line x1="540" y1="700" x2="540" y2="1420" stroke="#fff" strokeWidth="4" strokeDasharray="14 12" opacity="0.35" />
          <Etq t={t} desde={22.7} x={270} y={790} texto="DERRETIDA" />
          {corre <= 0 ? <Mantequilla x={270} y={1300} derrite={derr} t={t} /> : (
            <g>
              <Perfil x={270} y={1380} w={200 + corre * 270} h={190 - corre * 120} t={t} id="m1" expr="wow" />
              {[0, 1, 2].map((i) => <line key={i} x1={40 + ((t * 600 + i * 80) % 120)} y1={1260 + i * 40} x2={100 + ((t * 600 + i * 80) % 120)} y2={1260 + i * 40} stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity="0.7" />)}
              {[...Array(4)].map((_, i) => <circle key={`h${i}`} cx={200 + i * 45} cy={1350} r="6" fill="#7a4a22" opacity="0.4" />)}
            </g>
          )}
        </g>
      ) : null}
      {der ? (
        <g>
          <Etq t={t} desde={25.65} x={810} y={790} texto="BATIDA" c="#8fdcff" />
          {infla <= 0 ? (
            <g style={{ transform: `scale(${bate})`, transformOrigin: '810px 1300px' }}>
              <path d="M 680 1180 Q 680 1380 810 1380 Q 940 1380 940 1180 Z" fill="#e8ecf3" stroke="#b9c3d6" strokeWidth="6" />
              <ellipse cx="810" cy="1180" rx="130" ry="30" fill="#fff6d6" />
              {[...Array(6)].map((_, i) => <circle key={i} cx={740 + azar(i) * 140} cy={1160 - azar(i + 2) * 40} r={18 + azar(i + 5) * 10} fill="#fffbe9" />)}
              <g transform={`rotate(${Math.sin(t * 30) * 14} 810 1000)`}>
                <line x1="810" y1="900" x2="810" y2="1100" stroke="#8e9ab3" strokeWidth="14" strokeLinecap="round" />
                <ellipse cx="810" cy="1150" rx="40" ry="70" fill="none" stroke="#b9c3d6" strokeWidth="7" />
                <ellipse cx="810" cy="1150" rx="16" ry="70" fill="none" stroke="#b9c3d6" strokeWidth="7" />
              </g>
            </g>
          ) : (
            <g>
              <Perfil x={810} y={1380} w={240} h={150 + infla * 90} t={t} id="m2" />
              {[0, 1].map((i) => <path key={i} d={`M ${760 + i * 100} ${1100 - infla * 90} v -70 m -22 22 l 22 -22 l 22 22`} stroke="#2fd27a" strokeWidth="9" fill="none" strokeLinecap="round" opacity={infla} />)}
            </g>
          )}
          {burbujas > 0 && infla < 1 ? (
            <g opacity={1 - prog(t, 28.6, 28.9)}>
              <circle cx="810" cy="1000" r="150" fill="#fff6d6" stroke="#fff" strokeWidth="10" />
              {[...Array(9)].map((_, i) => {
                const r = (8 + azar(i) * 22) * suave(lim(burbujas * 1.4 - i * 0.05));
                return <circle key={i} cx={720 + azar(i + 3) * 180} cy={920 + azar(i + 7) * 160} r={r} fill="#ffffff" stroke="#c9d6ea" strokeWidth="3" />;
              })}
              <line x1="915" y1="1105" x2="980" y2="1170" stroke="#fff" strokeWidth="18" strokeLinecap="round" />
              <T x="810" y="830" fontSize="38" fill="#fff">aire</T>
            </g>
          ) : null}
        </g>
      ) : null}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// 4. Truco 2: el azúcar
// ---------------------------------------------------------------------------
const Cristal = ({ x, y, s = 1, color = '#ffffff', capa = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {capa > 0 ? <rect x="-34" y="-34" width="68" height="68" rx="16" fill="#8a4b22" opacity={capa} /> : null}
    <path d="M 0 -26 L 24 -13 L 24 13 L 0 26 L -24 13 L -24 -13 Z" fill={color} />
    <path d="M 0 -26 L 24 -13 L 0 0 L -24 -13 Z" fill="#ffffff" opacity="0.6" />
  </g>
);
const Gota = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M 0 -30 C 18 -8 24 4 24 12 a 24 24 0 0 1 -48 0 C -24 4 -18 -8 0 -30 Z" fill="#6cc4ff" />
    <circle cx="-8" cy="8" r="4" fill="#0b2a4a" /><circle cx="8" cy="8" r="4" fill="#0b2a4a" />
    <path d="M -7 20 q 7 6 14 0" stroke="#0b2a4a" strokeWidth="3" fill="none" />
  </g>
);

export const TrucoAzucar = ({ t }) => {
  const blanco = t > 31.4; const moreno = t > 35.3;
  const disuelve = clave(t, [[31.8, 0], [32.5, 1]]);
  const cristaliza = clave(t, [[32.75, 0], [33.4, 1]]);
  const frio = pop(t, 33.4, 0.4);
  const crack = t > 34.1;
  const melaza = clave(t, [[36.5, 0], [37.0, 1]]);
  const agua = prog(t, 37.25, 37.9);
  const suaveE = t > 38.2;
  const rejilla = [...Array(12)].map((_, i) => {
    const gx = 170 + (i % 4) * 66; const gy = 1050 + Math.floor(i / 4) * 66;
    const sx = 160 + azar(i) * 230; const sy = 950 + azar(i + 9) * 260;
    return [sx + (gx - sx) * cristaliza, sy + (gy - sy) * cristaliza];
  });
  return (
    <Lienzo>
      {FONDO('#2a180f')}
      <circle cx="270" cy="1150" r="420" fill="#4a2c1c" opacity="0.5" />
      <circle cx="810" cy="1150" r="420" fill="#4a2c1c" opacity="0.5" />
      <Truco t={t} desde={29.35} n={2} hasta={31.4} />
      {!blanco ? (
        <g style={{ transform: `scale(${pop(t, 30.25, 0.45)})`, transformOrigin: '540px 1250px' }}>
          <path d="M 380 1150 Q 380 1350 540 1350 Q 700 1350 700 1150 Z" fill="#e8ecf3" stroke="#b9c3d6" strokeWidth="6" />
          {[...Array(10)].map((_, i) => <Cristal key={i} x={420 + (i % 5) * 60} y={1140 - Math.floor(i / 5) * 40} s={0.8} color={i % 2 ? '#fff' : '#d9a05b'} />)}
        </g>
      ) : null}
      {blanco ? (
        <g>
          <line x1="540" y1="700" x2="540" y2="1500" stroke="#fff" strokeWidth="4" strokeDasharray="14 12" opacity="0.35" />
          <Etq t={t} desde={31.55} x={270} y={790} texto="BLANCO" c="#ffffff" />
          {!crack ? (
            <g>
              {disuelve > 0 && cristaliza < 1 ? <ellipse cx="270" cy="1130" rx="190" ry={40 + 80 * disuelve} fill="#f8e4b8" opacity={0.9 - cristaliza * 0.6} /> : null}
              {rejilla.map(([x, y], i) => <Cristal key={i} x={x} y={y} s={cristaliza > 0 ? 1 : 1 - disuelve * 0.85} />)}
              {cristaliza >= 1 ? [...Array(3)].map((_, k) => <line key={k} x1="150" y1={1050 + k * 66} x2="390" y2={1050 + k * 66} stroke="#fff" strokeWidth="3" opacity="0.6" />) : null}
              {frio > 0 ? (
                <g style={{ transform: `scale(${frio})`, transformOrigin: '420px 920px' }}>
                  <circle cx="420" cy="920" r="44" fill="#8fdcff" />
                  {[0, 60, 120].map((a) => <line key={a} x1={420 - 30} y1="920" x2={420 + 30} y2="920" stroke="#fff" strokeWidth="7" transform={`rotate(${a} 420 920)`} />)}
                </g>
              ) : null}
            </g>
          ) : (
            <g>
              <g transform={`rotate(${-prog(t, 34.15, 34.4) * 10} 200 1380)`}><Perfil x={200} y={1380} w={180} h={70} t={t} id="a1" expr="wow" /></g>
              <g transform={`rotate(${prog(t, 34.15, 34.4) * 12} 360 1380)`}><Perfil x={350} y={1380} w={170} h={70} t={t} id="a2" expr="wow" /></g>
              <Chispas x={275} y={1330} t={t} desde={34.15} n={10} r={200} color="#ffd23f" />
              {[...Array(8)].map((_, i) => { const p = prog(t, 34.15, 34.9); return <rect key={i} x={275 + (azar(i) - 0.5) * 300 * p} y={1320 + p * p * 120 - azar(i + 2) * 100 * p} width="14" height="14" fill="#c98a45" opacity={1 - p} />; })}
              <g style={{ transform: `scale(${pop(t, 34.15, 0.35)}) rotate(-8deg)`, transformOrigin: '270px 1110px' }}>
                <T x="270" y="1130" fontSize="72" fill="#ffd23f" stroke="#7a4a22" strokeWidth="5" paintOrder="stroke">¡CRAC!</T>
              </g>
            </g>
          )}
        </g>
      ) : null}
      {moreno ? (
        <g>
          <Etq t={t} desde={35.6} x={810} y={790} texto="MORENO" c="#c98a45" />
          {!suaveE ? (
            <g>
              {[...Array(6)].map((_, i) => <Cristal key={i} x={720 + (i % 3) * 90} y={1080 + Math.floor(i / 3) * 100} s={1.1} color="#e0b070" capa={melaza} />)}
              {melaza > 0 ? <path d={`M 690 1010 q 120 -${30 * melaza} 240 0`} stroke="#8a4b22" strokeWidth="18" fill="none" strokeLinecap="round" opacity={melaza} /> : null}
              {[...Array(6)].map((_, i) => {
                const sx = 640 + azar(i) * 340; const sy = 870 + azar(i + 4) * 60;
                const dx = 720 + (i % 3) * 90 + 26; const dy = 1080 + Math.floor(i / 3) * 100 - 30;
                const p = suave(lim(agua * 1.3 - i * 0.06));
                return t > 37.2 ? <Gota key={i} x={sx + (dx - sx) * p} y={sy + (dy - sy) * p} s={0.8} /> : null;
              })}
            </g>
          ) : (
            <g style={{ transform: `scale(${1 + Math.sin((t - 38.2) * 16) * 0.06 * (1 - prog(t, 38.2, 39))}, ${1 - Math.sin((t - 38.2) * 16) * 0.06 * (1 - prog(t, 38.2, 39))})`, transformOrigin: '810px 1380px' }}>
              <Perfil x={810} y={1380} w={250} h={210} t={t} id="a3" tono={0.25} />
              {[...Array(4)].map((_, i) => { const p = prog(t, 38.25 + i * 0.06, 39.1); return <circle key={i} cx={750 + i * 40} cy={1130 - p * 100} r={20 + p * 20} fill="#fff" opacity={0.5 * (1 - p)} />; })}
            </g>
          )}
        </g>
      ) : null}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// 5. Truco 3: enfría la masa
// ---------------------------------------------------------------------------
export const TrucoFrio = ({ t }) => {
  const nevera = pop(t, 39.9, 0.45);
  const puerta = clave(t, [[40.15, 0], [40.6, 1]]);
  const horno = t > 41.6;
  const m = clave(t, [[41.7, 0], [43.8, 0.45]]);
  const s = clave(t, [[41.7, 0], [43.8, 1]]);
  const sube = clave(t, [[43.85, 0], [44.7, 1]]);
  const cruz = pop(t, 45.1, 0.35);
  return (
    <Lienzo>
      {FONDO('#14213f')}
      <Truco t={t} desde={39.3} n={3} hasta={41.6} />
      {!horno ? (
        <g style={{ transform: `scale(${nevera})`, transformOrigin: '540px 1450px' }}>
          <rect x="300" y="760" width="480" height="690" rx="36" fill="#e8f4ff" stroke="#b9d4ee" strokeWidth="8" />
          <rect x="330" y="790" width="420" height="630" rx="20" fill="#bfe6ff" />
          <rect x="330" y="1180" width="420" height="10" fill="#e8f4ff" />
          <g transform={`translate(${Math.sin(t * 40) * 3} 0)`}>
            <Perfil x={540} y={1180} w={200} h={180} t={t} id="f1" cruda={1} expr="triste" />
            <path d="M 450 1110 q 90 30 180 0 l 0 30 q -90 30 -180 0 Z" fill="#e9364f" />
            <rect x="590" y="1130" width="30" height="80" rx="10" fill="#e9364f" />
          </g>
          {[...Array(8)].map((_, i) => { const p = ((t * 0.4 + i / 8) % 1); return <circle key={i} cx={350 + azar(i) * 380} cy={800 + p * 600} r="7" fill="#fff" />; })}
          <g transform={`translate(300 760) scale(${1 - puerta * 0.92} 1)`}>
            <rect x="0" y="0" width="480" height="690" rx="36" fill="#f4faff" stroke="#b9d4ee" strokeWidth="8" />
            <rect x="400" y="260" width="24" height="170" rx="12" fill="#b9d4ee" />
          </g>
        </g>
      ) : (
        <g>
          <rect x="150" y="760" width="780" height="660" rx="30" fill="#1b0f0a" />
          <rect x="150" y="760" width="780" height="660" rx="30" fill="#ff8a3d" opacity="0.28" />
          <rect x="200" y="1300" width="680" height="22" rx="8" fill="#8e9ab3" />
          <Perfil x={540} y={1300} w={230 - sube * 10} h={170 + sube * 80} t={t} id="f2" cruda={1 - s} expr={sube > 0.5 ? 'wow' : 'feliz'} />
          {[...Array(6)].map((_, i) => <circle key={i} cx={250 + azar(i) * 580} cy={820 + azar(i + 3) * 200} r="6" fill="#bfe6ff" opacity={1 - prog(t, 41.7, 43)} />)}
          {sube > 0 ? (
            <g opacity={sube}>
              {[0, 1, 2].map((i) => <path key={i} d={`M ${460 + i * 80} ${1000 - sube * 60} v -90 m -26 26 l 26 -26 l 26 26`} stroke="#2fd27a" strokeWidth="12" fill="none" strokeLinecap="round" />)}
            </g>
          ) : null}
          {cruz > 0 ? (
            <g>
              {[-1, 1].map((d) => (
                <g key={d} style={{ transform: `scale(${cruz})`, transformOrigin: `${540 + d * 280}px 1200px` }}>
                  <path d={`M ${540 + d * 220} 1200 h ${d * 120} m ${-d * 30} -30 l ${d * 30} 30 l ${-d * 30} 30`} stroke="#fff" strokeWidth="12" fill="none" strokeLinecap="round" opacity="0.5" />
                  <path d={`M ${540 + d * 250} 1150 l ${d * 70} 100 M ${540 + d * 320} 1150 l ${-d * 70} 100`} stroke="#ff4b5c" strokeWidth="14" strokeLinecap="round" />
                </g>
              ))}
            </g>
          ) : null}
          <Carrera m={m} s={s} y={1580} ganador={s >= 1 ? 's' : null} e={clave(t, [[41.65, 0], [42.0, 1]])} />
          <g transform="translate(860 880)" opacity={1 - prog(t, 43, 43.6)}>
            <circle r="40" fill="#8fdcff" />
            {[0, 60, 120].map((a) => <line key={a} x1="-28" y1="0" x2="28" y2="0" stroke="#fff" strokeWidth="7" transform={`rotate(${a})`} />)}
          </g>
        </g>
      )}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// 6. Resumen: las dos recetas
// ---------------------------------------------------------------------------
const Fila = ({ t, desde, x, y, texto }) => {
  const e = pop(t, desde, 0.35);
  if (e <= 0) return null;
  return (
    <g style={{ transform: `scale(${e})`, transformOrigin: `${x}px ${y}px` }}>
      <circle cx={x - 170} cy={y - 14} r="26" fill="#2fd27a" />
      <path d={`M ${x - 183} ${y - 14} l 9 10 l 18 -20`} stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" />
      <text x={x - 130} y={y} fontFamily={FUENTE} fontWeight="700" fontSize="38" fill="#4a2c1c">{texto}</text>
    </g>
  );
};

export const Resumen = ({ t }) => {
  const a = pop(t, 47.2, 0.45); const b = pop(t, 52.05, 0.45);
  const avion = prog(t, 55.95, 56.9);
  const sigue = 1 - prog(t, 56.0, 56.45);
  return (
    <Lienzo>
      <Cocina t={t} />
      <g opacity={sigue}>
        {a > 0 ? (
          <g style={{ transform: `scale(${a})`, transformOrigin: '290px 1100px' }}>
            <rect x="50" y="700" width="480" height="760" rx="30" fill="#fffaf0" />
            <rect x="50" y="700" width="480" height="150" rx="30" fill="#ffd23f" />
            <T x="290" y="765" fontSize="44" fill="#1b0f0a">PLANA Y</T>
            <T x="290" y="820" fontSize="44" fill="#1b0f0a">CRUJIENTE</T>
            <Perfil x={290} y={1040} w={360} h={70} t={t} id="r1" tono={0.2} />
            <Fila t={t} desde={49.4} x={330} y={1190} texto="mantequilla" />
            <text x="200" y="1235" fontFamily={FUENTE} fontWeight="700" fontSize="38" fill="#4a2c1c" opacity={t > 49.9 ? 1 : 0}>derretida</text>
            <Fila t={t} desde={50.55} x={330} y={1340} texto="azúcar" />
            <text x="200" y="1385" fontFamily={FUENTE} fontWeight="700" fontSize="38" fill="#4a2c1c" opacity={t > 50.9 ? 1 : 0}>blanco</text>
          </g>
        ) : null}
        {b > 0 ? (
          <g style={{ transform: `scale(${b})`, transformOrigin: '790px 1100px' }}>
            <rect x="550" y="700" width="480" height="760" rx="30" fill="#fffaf0" />
            <rect x="550" y="700" width="480" height="150" rx="30" fill="#ff8a3d" />
            <T x="790" y="765" fontSize="44" fill="#1b0f0a">ALTA Y</T>
            <T x="790" y="820" fontSize="44" fill="#1b0f0a">SUAVE</T>
            <Perfil x={790} y={1060} w={220} h={180} t={t} id="r2" />
            <Fila t={t} desde={53.7} x={830} y={1190} texto="masa fría" />
            <Fila t={t} desde={54.45} x={830} y={1340} texto="azúcar" />
            <text x="700" y="1385" fontFamily={FUENTE} fontWeight="700" fontSize="38" fill="#4a2c1c" opacity={t > 54.8 ? 1 : 0}>moreno</text>
          </g>
        ) : null}
      </g>
      {/* Galleta plana triste del amigo + avión */}
      {t > 56.5 ? (
        <g style={{ transform: `scale(${pop(t, 56.5, 0.45)})`, transformOrigin: '540px 1390px' }}>
          <Perfil x={540} y={1390} w={520} h={60} t={t} id="r3" expr="triste" />
          {t > 57.7 ? <g style={{ transform: `scale(${pop(t, 57.7, 0.35)})`, transformOrigin: '540px 1200px' }}>
            <rect x="330" y="1150" width="420" height="90" rx="45" fill="#1b2232" />
            <T x="540" y="1210" fontSize="42" fill="#fff">otra vez plana…</T></g> : null}
        </g>
      ) : null}
      {avion > 0 && avion < 1 ? (
        <g transform={`translate(${-100 + avion * 1300} ${1500 - avion * 900}) rotate(-35)`}>
          <path d="M 60 0 L -50 -40 L -20 0 L -50 40 Z" fill="#ffffff" /><path d="M 60 0 L -20 0 L -50 40 Z" fill="#c9d0dc" />
        </g>
      ) : null}
    </Lienzo>
  );
};
