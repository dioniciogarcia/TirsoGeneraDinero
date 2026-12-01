import React from 'react';
import { Lienzo } from './Capa';
import { FUENTE } from './Paneles';
import { Amargo, Azucar, Cacao, Cafe, Chispas, Cocina, COLOR_REC, FONDO, Galleta, Ion, Limon, NOMBRE_REC, Receptor, Salero, T } from './Piezas';
import { azar, clave, lim, pop, prog, suave } from './util';

// Movimiento por fotogramas clave en 2D: [[t, x, y], ...]
const ruta = (t, pts) => [clave(t, pts.map((p) => [p[0], p[1]])), clave(t, pts.map((p) => [p[0], p[2]]))];
const flota = (t, i, a = 14) => [Math.sin(t * 1.3 + i * 1.7) * a, Math.cos(t * 1.1 + i * 2.3) * a];

// Granos de sal cayendo.
const Granos = ({ t, desde, hasta, x0, x1, y0, y1, n = 24, dur = 0.5 }) => {
  if (t < desde || t > hasta + dur) return null;
  return (
    <g>
      {[...Array(n)].map((_, i) => {
        const inicio = desde + (i / n) * (hasta - desde);
        const p = (t - inicio) / dur;
        if (p < 0 || p > 1) return null;
        const x = x0 + azar(i) * (x1 - x0);
        return <rect key={i} x={x} y={y0 + (y1 - y0) * p * p} width="11" height="11" fill="#fff" transform={`rotate(${i * 40 + t * 200} ${x + 5} ${y0 + (y1 - y0) * p * p + 5})`} />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------------------
// 1. La galleta en la cocina → la boca
// ---------------------------------------------------------------------------
export const Inicio = ({ t }) => {
  const g = pop(t, 0.35, 0.5);
  const sale = clave(t, [[4.55, 0], [5.05, 1]]);
  const boca = pop(t, 4.75, 0.5);
  const salAng = clave(t, [[1.1, 0], [1.35, 150], [2.0, 150], [2.25, 0]]);
  const expr = t > 2.3 && t < 3.8 ? 'no' : t > 3.8 && t < 4.6 ? 'wow' : 'feliz';
  const giro = t > 2.3 && t < 3.7 ? Math.sin((t - 2.3) * 14) * 7 : 0;
  const tarjeta = pop(t, 0.9, 0.45);
  const circulo = prog(t, 1.3, 1.8);
  return (
    <Lienzo>
      <Cocina t={t} />
      {/* Receta */}
      {tarjeta > 0 ? (
        <g style={{ transform: `translate(${-sale * 600}px, 0px) rotate(-7deg) scale(${tarjeta})`, transformOrigin: '230px 760px' }}>
          <rect x="60" y="590" width="340" height="360" rx="14" fill="#fffaf0" />
          <T x="230" y="650" fontSize="34" fill="#4a2c1c">Galletas</T>
          {['2 tazas harina', '1 taza azúcar', '½ cdta sal', '2 huevos', 'chispas'].map((l, i) => (
            <text key={l} x="90" y={705 + i * 48} fontFamily={FUENTE} fontWeight="600" fontSize="28" fill="#6b4a37">{`• ${l}`}</text>
          ))}
          {circulo > 0 ? <ellipse cx="185" cy="792" rx="115" ry="30" fill="none" stroke="#e9364f" strokeWidth="6" pathLength="1"
            strokeDasharray={`${circulo} 1`} transform="rotate(-3 185 792)" /> : null}
        </g>
      ) : null}
      {/* Salero */}
      <g transform={`translate(${sale * 600} 0)`}>
        <Salero x={830} y={clave(t, [[1.1, 1200], [1.35, 900], [2.0, 900], [2.25, 1200]])} ang={salAng} s={0.9} />
      </g>
      <Granos t={t} desde={1.35} hasta={2.0} x0={620} x1={740} y0={800} y1={990} n={30} />
      {g > 0 ? (
        <g style={{ transform: `translateX(${sale * 700}px) scale(${g})`, transformOrigin: '540px 1410px' }}>
          <Galleta t={t} expr={expr} giro={giro} />
        </g>
      ) : null}
      {/* Tachado "SALADA" */}
      {t > 2.4 && t < 4.5 ? (
        <g style={{ transform: `scale(${pop(t, 2.4, 0.4)}) rotate(-8deg)`, transformOrigin: '540px 820px' }}>
          <rect x="330" y="760" width="420" height="110" rx="20" fill="#e9364f" />
          <T x="540" y="840" fontSize="70" fill="#fff">SALADA</T>
          <path d="M 320 840 L 760 790" stroke="#fff" strokeWidth="14" strokeLinecap="round" pathLength="1" strokeDasharray={`${prog(t, 3.2, 3.5)} 1`} />
        </g>
      ) : null}
      {/* Boca */}
      {boca > 0 ? (
        <g style={{ transform: `scale(${boca})`, transformOrigin: '540px 1200px' }}>
          <ellipse cx="540" cy="1180" rx="330" ry="250" fill="#e9576b" />
          <ellipse cx="540" cy="1190" rx="285" ry="205" fill="#4a0f1d" />
          <rect x="330" y="990" width="420" height="60" rx="20" fill="#fff" />
          {[...Array(5)].map((_, i) => <line key={i} x1={400 + i * 70} y1="990" x2={400 + i * 70} y2="1050" stroke="#e8e2da" strokeWidth="4" />)}
          <ellipse cx="540" cy="1300" rx="230" ry="110" fill="#ff7e95" />
          <path d="M 540 1220 q -8 60 0 110" stroke="#e85d78" strokeWidth="8" fill="none" strokeLinecap="round" />
          {[...Array(14)].map((_, i) => <circle key={i} cx={360 + azar(i) * 360} cy={1240 + azar(i + 5) * 110} r="6" fill="#ffb0be" />)}
        </g>
      ) : null}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// 2. Superficie de la lengua (papilas)
// ---------------------------------------------------------------------------
export const Papilas = ({ t }) => (
  <Lienzo>
    {FONDO('#e8758a')}
    {[...Array(90)].map((_, i) => {
      const x = (i % 9) * 130 + ((Math.floor(i / 9) % 2) * 65) + azar(i) * 30 - 10;
      const y = 380 + Math.floor(i / 9) * 160 + azar(i + 3) * 30;
      const c = Math.abs(x - 540) < 70 && Math.abs(y - 1150) < 80;
      if (c) return null;
      const r = 26 + azar(i + 7) * 18;
      return <g key={i}><circle cx={x} cy={y} r={r} fill="#f59aaa" /><circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.3} fill="#ffd1da" opacity="0.6" /></g>;
    })}
    <circle cx="540" cy="1150" r="72" fill="#ffb3c1" />
    <circle cx="540" cy="1150" r={92 + 8 * Math.sin(t * 10)} fill="none" stroke="#fff" strokeWidth="6" opacity="0.8" />
    <circle cx="540" cy="1150" r="22" fill="#24101f" />
  </Lienzo>
);

// ---------------------------------------------------------------------------
// 3. Receptores: la historia principal
// ---------------------------------------------------------------------------
const REC = [['d', 120], ['a', 288], ['s', 456], ['d', 624], ['a', 792], ['s', 960]];
const DOCK = 1166;
const HOME_AZ = [[200, 820], [420, 960], [700, 800], [900, 980]];
const SPAWN = [[240, 720], [240, 720], [540, 720], [540, 720], [840, 720], [840, 720]];
const T_SPAWN = [13.6, 13.6, 14.35, 14.35, 15.0, 15.0];
const WANDER = [[150, 950], [330, 880], [470, 1010], [640, 900], [780, 1000], [940, 900]];

export const Receptores = ({ t }) => {
  const brilloRec = (tipo, i) => {
    if (tipo === 'd') return Math.max(clave(t, [[8.65, 0], [8.8, 1], [9.3, 1], [9.45, 0]]), clave(t, [[24.35, 0], [24.6, 1]]));
    if (tipo === 's') return Math.max(clave(t, [[9.33, 0], [9.48, 1], [9.85, 1], [10.0, 0]]), clave(t, [[22.7, 0], [22.95, 1]]));
    return Math.max(clave(t, [[9.86, 0], [10.0, 1], [10.6, 1], [10.75, 0]]), t < 21.9 ? clave(t, [[17.3, 0], [17.5, 1]]) : clave(t, [[21.9, 1], [22.1, 0]]));
  };
  const triste = clave(t, [[17.0, 0], [17.6, 1], [23.5, 1], [23.9, 0]]);
  const items = [[Cacao, 240, 13.5], [Cafe, 540, 14.28], [Limon, 840, 14.93]];
  const salItems = 1 - prog(t, 16.3, 16.7);
  // cristal de sal
  const cristalY = clave(t, [[18.85, 420], [19.5, 880]]);
  const roto = t >= 19.52;
  const naPos = [
    ruta(t, [[19.55, 540, 880], [20.1, 380, 820], [21.55, 380, 820], [22.0, 288, DOCK]]),
    ruta(t, [[19.55, 540, 880], [20.1, 470, 980], [22.3, 470, 980], [22.7, 456, DOCK]]),
    ruta(t, [[19.55, 540, 880], [20.1, 620, 980], [22.4, 620, 980], [22.8, 960, DOCK]]),
    ruta(t, [[19.55, 540, 880], [20.1, 720, 820], [21.65, 720, 820], [22.1, 792, DOCK]]),
  ];
  const naDock = [22.0, 22.7, 22.8, 22.1];
  const clPos = [[300, 700], [540, 740], [800, 700]];
  // nervios
  const nervio = (x, c, activo, k) => (
    <g key={k}>
      <path d={`M ${x} 1310 C ${x} 1420, 540 1420, 540 1520`} stroke={activo > 0.3 ? c : '#5a1f3a'} strokeWidth="6" fill="none" opacity={activo > 0.3 ? 0.9 : 0.6} />
      {activo > 0.3 ? [0, 1, 2].map((m) => {
        const p = ((t * 1.8 + m / 3) % 1);
        const u = 1 - p;
        const px = u * u * u * x + 3 * u * u * p * x + 3 * u * p * p * 540 + p * p * p * 540;
        const py = u * u * u * 1310 + 3 * u * u * p * 1420 + 3 * u * p * p * 1420 + p * p * p * 1520;
        return <circle key={m} cx={px} cy={py} r="10" fill={c} />;
      }) : null}
    </g>
  );
  return (
    <Lienzo>
      {FONDO('#24101f')}
      {[...Array(14)].map((_, i) => (
        <circle key={i} cx={azar(i) * 1080 + Math.sin(t * 0.5 + i) * 30} cy={560 + azar(i + 4) * 600} r={30 + azar(i + 8) * 70} fill="#ff7e95" opacity="0.05" />
      ))}
      {/* Membrana y nervios */}
      {REC.map(([tipo, x], k) => nervio(x, COLOR_REC[tipo], brilloRec(tipo, k), k))}
      <rect x="-200" y="1260" width="1480" height="70" fill="#f08aa0" />
      {[...Array(40)].map((_, i) => <circle key={i} cx={-20 + i * 30} cy="1262" r="11" fill="#ffb3c1" />)}
      {[...Array(40)].map((_, i) => <circle key={`b${i}`} cx={-5 + i * 30} cy="1328" r="11" fill="#ffb3c1" />)}
      {REC.map(([tipo, x], k) => (
        <g key={k}>
          <Receptor x={x} tipo={tipo} t={t} brillo={brilloRec(tipo, k)} aparece={pop(t, 7.35 + k * 0.08, 0.4)}
            tapado={tipo === 'a' ? clave(t, [[22.1, 0], [22.3, 1]]) : 0} />
          {t > { d: 8.68, s: 9.36, a: 9.89 }[tipo] ? (
            <g style={{ transform: `scale(${pop(t, { d: 8.68, s: 9.36, a: 9.89 }[tipo], 0.35)})`, transformOrigin: `${x}px 1395px` }}>
              <rect x={x - 76} y="1372" width="152" height="46" rx="23" fill={COLOR_REC[tipo]} />
              <T x={x} y="1405" fontSize="26" fill="#1a0a14">{NOMBRE_REC[tipo]}</T>
            </g>
          ) : null}
        </g>
      ))}
      {/* Ítems con amargura */}
      {items.map(([C, x, cuando], i) => {
        const e = pop(t, cuando, 0.45);
        if (e <= 0 || salItems <= 0) return null;
        return <g key={i} opacity={salItems}><C x={x} y={720 + Math.sin(t * 2 + i) * 8} s={e * 1.1} t={t} /></g>;
      })}
      {/* Azúcares */}
      {HOME_AZ.map(([hx, hy], i) => {
        const e = pop(t, 10.9 + i * 0.12, 0.45);
        if (e <= 0) return null;
        const [fx, fy] = flota(t, i);
        let x = hx + fx; let y = hy + fy;
        if (i === 0) [x, y] = ruta(t, [[23.75, hx + fx, hy + fy], [24.35, 120, DOCK]]);
        if (i === 2) [x, y] = ruta(t, [[23.85, hx + fx, hy + fy], [24.45, 624, DOCK]]);
        if ((i === 0 && t > 24.35) || (i === 2 && t > 24.45)) y = DOCK + Math.sin(t * 8) * 3;
        return <Azucar key={i} x={x} y={y} s={e} triste={triste} />;
      })}
      {/* Amargos */}
      {SPAWN.map(([sx, sy], i) => {
        const e = lim((t - T_SPAWN[i]) / 0.25);
        if (e <= 0) return null;
        const [wx, wy] = WANDER[i];
        const [fx, fy] = flota(t, i + 5, 18);
        let [x, y] = ruta(t, [[T_SPAWN[i], sx, sy], [T_SPAWN[i] + 0.6, wx, wy]]);
        if (t > T_SPAWN[i] + 0.6) { x = wx + fx; y = wy + fy; }
        let op = 1;
        if (i === 1 || i === 4) {
          const rx = i === 1 ? 288 : 792;
          if (t > 16.85) {
            [x, y] = ruta(t, [[16.85 + (i === 4 ? 0.1 : 0), wx + fx, wy + fy], [17.35 + (i === 4 ? 0.1 : 0), rx, DOCK]]);
            if (t > 17.45) y = DOCK + Math.sin(t * 9 + i) * 3;
          }
          if (t > 21.9) {
            [x, y] = ruta(t, [[21.9, rx, DOCK], [22.4, rx + (i === 1 ? -120 : 120), 780], [26, rx + (i === 1 ? -220 : 220), 520]]);
          }
        }
        if (t > 22.3) op = 0.5;
        return <Amargo key={i} x={x} y={y} s={e} op={op} rot={t * 40 + i * 20} />;
      })}
      {/* Sal: cristal → iones */}
      {t > 18.85 && !roto ? (
        <g transform={`translate(540 ${cristalY}) rotate(${t * 120})`}>
          <path d="M 0 -60 L 52 -30 L 52 30 L 0 60 L -52 30 L -52 -30 Z" fill="#ffffff" />
          <path d="M 0 -60 L 52 -30 L 0 0 L -52 -30 Z" fill="#eef4ff" /><path d="M 0 0 L 52 -30 L 52 30 L 0 60 Z" fill="#c9d6ea" />
        </g>
      ) : null}
      {roto ? <Chispas x={540} y={880} t={t} desde={19.52} n={10} r={200} color="#ffffff" /> : null}
      {roto ? clPos.map(([cx, cy], i) => {
        const [x, y] = ruta(t, [[19.55, 540, 880], [20.1, cx, cy], [26, cx + (i - 1) * 300, cy - 400]]);
        return <Ion key={`cl${i}`} x={x} y={y} tipo="cl" s={pop(t, 19.55, 0.3)} op={0.8} />;
      }) : null}
      {roto ? naPos.map(([x0, y0], i) => {
        const [fx, fy] = flota(t, i + 11, 10);
        const enReposo = t > 20.1 && t < naDock[i] - 0.45;
        return <Ion key={`na${i}`} x={x0 + (enReposo ? fx : 0)} y={y0 + (enReposo ? fy : 0)} tipo="na" s={pop(t, 19.55, 0.3) * (t > 20.8 && t < 21.4 ? 1.15 : 1)} />;
      }) : null}
      {t > 20.86 && t < 21.5 ? (
        <g style={{ transform: `scale(${pop(t, 20.86, 0.3)})`, transformOrigin: '540px 640px' }}>
          <rect x="370" y="600" width="340" height="80" rx="40" fill="#4f9dff" />
          <T x="540" y="656" fontSize="44" fill="#fff">sodio  Na⁺</T>
        </g>
      ) : null}
      {t > 22.0 ? <Chispas x={288} y={DOCK} t={t} desde={22.0} n={6} r={90} color="#4f9dff" /> : null}
      {t > 22.1 ? <Chispas x={792} y={DOCK} t={t} desde={22.1} n={6} r={90} color="#4f9dff" /> : null}
      {t > 24.4 ? <Chispas x={120} y={DOCK} t={t} desde={24.4} n={6} r={90} color="#ff9ccc" /> : null}
      {t > 24.5 ? <Chispas x={624} y={DOCK} t={t} desde={24.5} n={6} r={90} color="#ff9ccc" /> : null}
    </Lienzo>
  );
};

// Medidor "lo que siente tu cerebro" (capa fija).
export const Medidor = ({ t }) => {
  const e = clave(t, [[10.0, 0], [10.5, 1], [29.6, 1], [30.0, 0]]);
  if (e <= 0) return null;
  const dulce = clave(t, [[10, 0.55], [16.7, 0.55], [17.6, 0.22], [24.3, 0.22], [24.9, 0.85], [27.5, 0.85], [28.0, 1.0]]);
  const amargo = clave(t, [[10, 0.12], [13.5, 0.12], [16.6, 0.3], [17.5, 0.85], [21.9, 0.85], [22.5, 0.1]]);
  const barra = (y, nombre, v, c) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 22, marginTop: 14 }}>
      <div style={{ width: 200, fontFamily: FUENTE, fontWeight: 700, fontSize: 38, color: c, textAlign: 'right' }}>{nombre}</div>
      <div style={{ flex: 1, height: 44, borderRadius: 22, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
        <div style={{ width: `${v * 100}%`, height: '100%', borderRadius: 22, background: c, boxShadow: `0 0 24px ${c}` }} />
      </div>
    </div>
  );
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: 1560, opacity: e, transform: `translateY(${(1 - e) * 80}px)`,
      background: 'rgba(20,8,16,0.9)', border: '3px solid #5a1f3a', borderRadius: 36, padding: '22px 40px 30px' }}>
      <div style={{ fontFamily: FUENTE, fontWeight: 600, fontSize: 32, color: '#ffb3c1', textAlign: 'center' }}>Lo que siente tu cerebro</div>
      {barra(0, 'DULCE', dulce, '#ff7eb6')}
      {barra(1, 'AMARGO', amargo, '#3fcf6e')}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. Resultado: más dulce sin más azúcar
// ---------------------------------------------------------------------------
export const Resultado = ({ t }) => {
  const bolsa = pop(t, 27.9, 0.45);
  const sello = pop(t, 28.85, 0.35);
  return (
    <Lienzo>
      <Cocina t={t} />
      <Galleta t={t} x={430} expr={t > 27.4 ? 'wow' : 'feliz'} />
      {[...Array(6)].map((_, i) => {
        const a = t * 1.2 + i;
        return <path key={i} d={`M ${430 + Math.cos(a) * 300} ${1180 + Math.sin(a) * 280} l 0 -22 l 7 15 l 15 7 l -15 7 l -7 15 l -7 -15 l -15 -7 l 15 -7 Z`} fill="#ffe680" opacity={0.6 + 0.4 * Math.sin(t * 5 + i)} />;
      })}
      {bolsa > 0 ? (
        <g style={{ transform: `scale(${bolsa})`, transformOrigin: '870px 1400px' }}>
          <path d="M 760 1060 L 980 1060 L 1000 1400 L 740 1400 Z" fill="#f4efe9" />
          <path d="M 760 1060 l 20 -40 h 180 l 20 40 Z" fill="#dcd3c6" />
          <T x="870" y="1220" fontSize="40" fill="#4a2c1c">AZÚCAR</T>
          {sello > 0 ? (
            <g style={{ transform: `scale(${2 - sello}) rotate(-12deg)`, transformOrigin: '870px 1300px' }} opacity={lim(sello)}>
              <circle cx="870" cy="1300" r="80" fill="none" stroke="#e9364f" strokeWidth="10" />
              <T x="870" y="1320" fontSize="56" fill="#e9364f">+0 g</T>
            </g>
          ) : null}
        </g>
      ) : null}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// 5. Chocolate con sal de mar
// ---------------------------------------------------------------------------
export const Chocolate = ({ t }) => {
  const entra = clave(t, [[29.9, 900], [30.5, 0]]);
  const rompe = clave(t, [[32.0, 0], [32.35, 1]]);
  const cuadros = (desde, hasta) => {
    const out = [];
    for (let c = desde; c < hasta; c++) {
      for (let r = 0; r < 2; r++) {
        out.push(<g key={`${c}${r}`}>
          <rect x={160 + c * 190} y={970 + r * 190} width="180" height="180" rx="14" fill="#5a2d17" />
          <rect x={174 + c * 190} y={984 + r * 190} width="152" height="152" rx="10" fill="#6e3a1f" />
          <path d={`M ${178 + c * 190} ${990 + r * 190} h 140`} stroke="#8a5233" strokeWidth="6" strokeLinecap="round" />
        </g>);
      }
    }
    return out;
  };
  const copos = [...Array(14)].map((_, i) => {
    const caeDesde = 31.1 + i * 0.03;
    const p = lim((t - caeDesde) / 0.45);
    const x = 190 + azar(i) * 700; const y = 990 + azar(i + 4) * 330;
    return { x, y: 420 + (y - 420) * p * p, vis: t > caeDesde, izq: x < 540, r: 10 + azar(i + 2) * 12, i };
  });
  const copo = ({ x, y, r, i }) => <path key={i} d={`M ${x} ${y - r} L ${x + r} ${y - r * 0.2} L ${x + r * 0.5} ${y + r} L ${x - r * 0.7} ${y + r * 0.6} L ${x - r} ${y - r * 0.4} Z`} fill="#ffffff" />;
  return (
    <Lienzo>
      {FONDO('#2a140c')}
      <circle cx="540" cy="1150" r="600" fill="#6e3a1f" opacity="0.18" />
      <g transform={`translate(${entra} 0) rotate(-10 540 1160)`}>
        <g transform={`translate(${-rompe * 30} ${rompe * 10}) rotate(${-rompe * 6} 540 1160)`}>
          {cuadros(0, 2)}
          {copos.filter((c) => c.vis && c.izq).map(copo)}
        </g>
        <g transform={`translate(${rompe * 70} ${rompe * 40}) rotate(${rompe * 12} 540 1160)`}>
          {cuadros(2, 4)}
          {copos.filter((c) => c.vis && !c.izq).map(copo)}
        </g>
      </g>
      {rompe > 0 ? [...Array(10)].map((_, i) => {
        const p = prog(t, 32.0, 32.9);
        return <rect key={i} x={540 + (azar(i) - 0.5) * 200 * p} y={1160 + (azar(i + 3) - 0.3) * 300 * p + p * p * 200} width="16" height="16" fill="#5a2d17" opacity={1 - p} />;
      }) : null}
      <Chispas x={540} y={1160} t={t} desde={32.05} n={10} r={300} />
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// 6. La masa: el gluten se aprieta como una red y atrapa el aire
// ---------------------------------------------------------------------------
const COLS = 7; const FILAS = 9;
const nodo = (c, r, p) => {
  const tx = 120 + c * 140 + (r % 2) * 70; const ty = 640 + r * 120;
  const lx = tx + (azar(c * 13 + r * 7) - 0.5) * 160; const ly = ty + (azar(c * 5 + r * 11) - 0.5) * 140;
  return [lx + (tx - lx) * p, ly + (ty - ly) * p];
};
export const Masa = ({ t }) => {
  const p = suave(prog(t, 34.5, 35.6));
  const brillo = clave(t, [[35.7, 0], [35.9, 1], [36.4, 0.4]]);
  const lineas = [];
  for (let r = 0; r < FILAS; r++) {
    for (let c = 0; c < COLS; c++) {
      const [x, y] = nodo(c, r, p);
      const vecinos = [[c + 1, r], [c, r + 1], [c + (r % 2 ? 1 : -1), r + 1]];
      vecinos.forEach(([c2, r2], k) => {
        if (c2 < 0 || c2 >= COLS || r2 >= FILAS) return;
        const [x2, y2] = nodo(c2, r2, p);
        const comba = (1 - p) * 40 * (azar(c * 3 + r * 17 + k) - 0.5) + Math.sin(t * 2 + c + r) * 6 * (1 - p);
        lineas.push(<path key={`${c}-${r}-${k}`} d={`M ${x} ${y} Q ${(x + x2) / 2 + comba} ${(y + y2) / 2 - comba} ${x2} ${y2}`}
          stroke="#ffd27a" strokeWidth={6 + p * 3} fill="none" strokeLinecap="round" opacity={0.55 + 0.45 * p} />);
      });
    }
  }
  const burbujas = [...Array(12)].map((_, i) => {
    const c = i % 4; const r = Math.floor(i / 4);
    const bx = 260 + c * 190 + (r % 2) * 40; const by = 800 + r * 260;
    if (t < 34.6) {
      const ciclo = ((t - 33.0) * 0.8 + azar(i)) % 1;
      return <circle key={i} cx={bx + Math.sin(i + t * 3) * 10} cy={by - ciclo * 600} r={20 + ciclo * 20} fill="#fff" opacity={0.5 * (1 - ciclo)} />;
    }
    const crece = lim((t - 36.4 - i * 0.04) / 0.6);
    return <circle key={i} cx={bx} cy={by + Math.sin(t * 3 + i) * 4} r={10 + 36 * crece} fill="#fff" fillOpacity="0.45" stroke="#fff" strokeWidth="6" opacity={0.3 + 0.7 * crece} />;
  });
  return (
    <Lienzo>
      {FONDO('#3b2416')}
      <circle cx="540" cy="1150" r="700" fill="#5a3a22" opacity="0.4" />
      {burbujas}
      {lineas}
      {brillo > 0 ? <rect x="-100" y="500" width="1300" height="1300" fill="#ffd27a" opacity={brillo * 0.12} /> : null}
      <Granos t={t} desde={34.25} hasta={34.7} x0={150} x1={930} y0={420} y1={1500} n={36} dur={0.6} />
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// 7. Solo una pizca / si te pasas
// ---------------------------------------------------------------------------
export const Pizca = ({ t }) => {
  const mano = clave(t, [[38.9, -400], [39.3, 0], [40.2, 0], [40.55, -400]]);
  const salero = clave(t, [[40.75, 0], [41.1, 1], [42.2, 1], [42.5, 0]]);
  const montana = clave(t, [[41.1, 0], [42.2, 1]]);
  const salada = clave(t, [[42.95, 0], [43.3, 1]]);
  const medidor = pop(t, 39.3, 0.4);
  const aguja = clave(t, [[39.3, -80], [39.8, -45], [40.9, -45], [41.8, 72]]) + (t > 41.8 ? Math.sin(t * 40) * 4 : 0);
  const expr = t > 41.6 ? 'asco' : t > 39.6 ? 'feliz' : 'feliz';
  const cx = 270; const cy = 860; const R = 150;
  const arco = (a0, a1, c) => {
    const p = (a) => [cx + Math.cos(((a - 90) * Math.PI) / 180) * R, cy + Math.sin(((a - 90) * Math.PI) / 180) * R];
    const [x0, y0] = p(a0); const [x1, y1] = p(a1);
    return <path d={`M ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1}`} stroke={c} strokeWidth="34" fill="none" />;
  };
  return (
    <Lienzo>
      <Cocina t={t} />
      <Galleta t={t} expr={expr} salada={salada} montana={montana * (1 - salada)} y={1190} />
      {/* Mano que pellizca */}
      <g transform={`translate(0 ${mano * 2.6})`}>
        <g transform="translate(720 760) rotate(25)">
          <rect x="-40" y="-420" width="80" height="420" rx="40" fill="#f0c19c" stroke="#c48b63" strokeWidth="5" />
          <rect x="-90" y="-80" width="70" height="140" rx="35" fill="#f0c19c" stroke="#c48b63" strokeWidth="5" transform="rotate(-25 -55 -10)" />
          <rect x="0" y="-60" width="58" height="150" rx="29" fill="#f0c19c" stroke="#c48b63" strokeWidth="5" />
        </g>
      </g>
      <Granos t={t} desde={39.45} hasta={39.9} x0={640} x1={690} y0={850} y1={1010} n={7} dur={0.4} />
      {/* Salero que se vacía */}
      {salero > 0 ? <Salero x={700} y={760 - (1 - salero) * 500} ang={160} s={1} /> : null}
      <Granos t={t} desde={41.1} hasta={42.2} x0={600} x1={720} y0={900} y1={1000} n={90} dur={0.35} />
      {/* Medidor */}
      {medidor > 0 ? (
        <g style={{ transform: `scale(${medidor})`, transformOrigin: `${cx}px ${cy}px` }}>
          <rect x={cx - 200} y={cy - 210} width="400" height="300" rx="30" fill="#1b1410" opacity="0.85" />
          {arco(-90, -25, '#2fd27a')}{arco(-25, 25, '#ffd23f')}{arco(25, 90, '#ff4b5c')}
          <line x1={cx} y1={cy} x2={cx + Math.cos(((aguja - 90) * Math.PI) / 180) * 120} y2={cy + Math.sin(((aguja - 90) * Math.PI) / 180) * 120} stroke="#fff" strokeWidth="10" strokeLinecap="round" />
          <circle cx={cx} cy={cy} r="16" fill="#fff" />
          <T x={cx} y={cy + 66} fontSize="40" fill={aguja > 25 ? '#ff4b5c' : '#2fd27a'}>{aguja > 25 ? 'DEMASIADO' : 'PERFECTO'}</T>
        </g>
      ) : null}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// 8. La receta: quien se salta la sal
// ---------------------------------------------------------------------------
export const Receta = ({ t }) => {
  const salto = prog(t, 45.7, 46.3);
  const vuela = suave(prog(t, 46.9, 47.6));
  return (
    <Lienzo>
      <Cocina t={t} />
      <g style={{ transform: `translate(${vuela * 700}px, ${-vuela * 900}px) rotate(${vuela * 40}deg) scale(${1 - vuela * 0.7})`, transformOrigin: '540px 1080px' }}>
        <rect x="150" y="620" width="780" height="900" rx="26" fill="#fffaf0" />
        <rect x="150" y="620" width="780" height="120" rx="26" fill="#e9364f" />
        <T x="540" y="702" fontSize="56" fill="#fff">Galletas con chispas</T>
        {['2 tazas de harina', '1 taza de azúcar', '½ cdta de sal', '2 huevos', '1 taza de chispas'].map((l, i) => (
          <g key={l}>
            {i === 2 ? <rect x="190" y={790 + i * 130} width="700" height="90" rx="16" fill="#ffe680" opacity={0.6 + 0.4 * Math.sin(t * 8)} /> : null}
            <text x="230" y={850 + i * 130} fontFamily={FUENTE} fontWeight="700" fontSize="48" fill="#4a2c1c">{`• ${l}`}</text>
          </g>
        ))}
        {salto > 0 ? (
          <g>
            <path d="M 870 940 C 1010 980, 1010 1200, 870 1240" stroke="#e9364f" strokeWidth="10" fill="none" pathLength="1" strokeDasharray={`${salto} 1`} strokeLinecap="round" />
            {salto >= 1 ? <path d="M 890 1210 l -22 30 l 34 8" stroke="#e9364f" strokeWidth="10" fill="none" strokeLinecap="round" /> : null}
            <path d="M 210 1100 L 860 1100" stroke="#e9364f" strokeWidth="9" pathLength="1" strokeDasharray={`${prog(t, 46.2, 46.6)} 1`} />
          </g>
        ) : null}
      </g>
      {t > 47.5 ? (
        <g style={{ transform: `scale(${pop(t, 47.5, 0.5)})`, transformOrigin: '540px 1410px' }}>
          <Galleta t={t} y={1130} expr={t > 48.85 ? 'wow' : 'feliz'} giro={Math.sin(t * 6) * 4} />
        </g>
      ) : null}
    </Lienzo>
  );
};
