import React from 'react';
import { Lienzo } from './Capa';
import { FUENTE } from './Paneles';
import { Chispas, Cocina, FONDO, T } from './Piezas';
import { azar, clave, lim, mezcla, pop, prog, suave } from './util';

// ---------------------------------------------------------------------------
// Galleta de perfil: ancho w, alto h, apoyada en y.
// ---------------------------------------------------------------------------
export const Perfil = ({ x, y, w, h, t = 0, expr = 'feliz', id = 'g', cruda = 0, tono = 0 }) => {
  const d = `M ${x - w / 2} ${y} L ${x - w / 2} ${y - h * 0.3} C ${x - w / 2} ${y - h * 1.12}, ${x + w / 2} ${y - h * 1.12}, ${x + w / 2} ${y - h * 0.3} L ${x + w / 2} ${y} Z`;
  const fs = lim(h / 170, 0.42, 1) * lim(w / 260, 0.6, 1.2);
  const ey = y - h * 0.48;
  const parp = (t + azar(id.length)) % 3.3 < 0.12 ? 0.15 : 1;
  const base = mezcla(mezcla('#e0a85e', '#f3dcb0', cruda), '#c98a45', tono);
  const boca = {
    feliz: `M ${x - 26 * fs} ${ey + 26 * fs} q ${26 * fs} ${26 * fs} ${52 * fs} 0`,
    triste: `M ${x - 26 * fs} ${ey + 40 * fs} q ${26 * fs} ${-22 * fs} ${52 * fs} 0`,
    wow: `M ${x - 14 * fs} ${ey + 30 * fs} a ${14 * fs} ${16 * fs} 0 1 0 ${28 * fs} 0 a ${14 * fs} ${16 * fs} 0 1 0 ${-28 * fs} 0`,
  }[expr];
  return (
    <g>
      <defs><clipPath id={`clip-${id}`}><path d={d} /></clipPath></defs>
      <ellipse cx={x} cy={y + 4} rx={w * 0.52} ry="14" fill="#000" opacity="0.22" />
      <path d={d} fill={base} />
      <g clipPath={`url(#clip-${id})`}>
        <rect x={x - w} y={y - 22} width={w * 2} height="30" fill={mezcla('#c98a45', '#e9cf9c', cruda)} />
        {[...Array(9)].map((_, i) => (
          <ellipse key={i} cx={x - w * 0.42 + azar(i * 3 + 1) * w * 0.84} cy={y - 18 - azar(i * 5 + 2) * h * 0.75} rx={10 + azar(i) * 8} ry={7 + azar(i + 4) * 5} fill="#4a2414" />
        ))}
        <ellipse cx={x - w * 0.18} cy={y - h * 0.78} rx={w * 0.2} ry={h * 0.08 + 4} fill="#fff" opacity="0.18" />
      </g>
      <ellipse cx={x - 30 * fs} cy={ey} rx={14 * fs} ry={17 * fs * parp} fill="#fff" />
      <ellipse cx={x + 30 * fs} cy={ey} rx={14 * fs} ry={17 * fs * parp} fill="#fff" />
      {parp > 0.5 ? <><circle cx={x - 27 * fs} cy={ey + 3 * fs} r={7 * fs} fill="#1b1410" /><circle cx={x + 33 * fs} cy={ey + 3 * fs} r={7 * fs} fill="#1b1410" /></> : null}
      <path d={boca} stroke="#1b1410" strokeWidth={Math.max(3, 6 * fs)} fill={expr === 'wow' ? '#5a1f1f' : 'none'} strokeLinecap="round" />
    </g>
  );
};

const Grietas = ({ x, y, w, p }) => (
  <g opacity={p} stroke="#7a4a22" strokeWidth="5" fill="none" strokeLinecap="round">
    <path d={`M ${x - w * 0.3} ${y - 50} l 20 18 l -10 16 l 24 14`} /><path d={`M ${x + w * 0.2} ${y - 52} l -16 20 l 14 12`} />
  </g>
);

// Barras de la carrera "se derrite" vs "se endurece".
export const Carrera = ({ m, s, y = 1600, ganador = null, e = 1 }) => {
  const barra = (yy, nombre, v, c, icono, gana) => (
    <g>
      <rect x="250" y={yy} width="740" height="64" rx="32" fill="#ffffff" opacity="0.12" />
      <rect x="250" y={yy} width={Math.max(64, 740 * v)} height="64" rx="32" fill={c} />
      <text x="230" y={yy + 45} textAnchor="end" fontFamily={FUENTE} fontWeight="700" fontSize="34" fill="#fff">{nombre}</text>
      <g transform={`translate(${250 + Math.max(32, 740 * v - 32)} ${yy + 32})`}>{icono}</g>
      {gana ? <T x={250 + 740 * v - 70} y={yy - 12} fontSize="34" fill={c}>¡GANA!</T> : null}
    </g>
  );
  return (
    <g opacity={e} transform={`translate(0 ${(1 - e) * 120})`}>
      <rect x="40" y={y - 40} width="1000" height="250" rx="34" fill="#1b0f0a" opacity="0.9" />
      {barra(y, 'derrite', m, '#ffd23f', <g><rect x="-22" y="-14" width="44" height="28" rx="6" fill="#fff6c0" stroke="#c9a400" strokeWidth="3" /></g>, ganador === 'm')}
      {barra(y + 110, 'endurece', s, '#ff8a3d', <g><ellipse cx="0" cy="0" rx="18" ry="23" fill="#fff" stroke="#d6c7b0" strokeWidth="3" /></g>, ganador === 's')}
      <line x1="990" y1={y - 20} x2="990" y2={y + 190} stroke="#fff" strokeWidth="6" strokeDasharray="12 10" />
    </g>
  );
};

// ---------------------------------------------------------------------------
// 1. Las dos galletas rivales
// ---------------------------------------------------------------------------
export const Rivales = ({ t }) => {
  const izq = pop(t, 1.1, 0.45);
  const der = pop(t, 2.7, 0.45);
  const crunch = t > 1.62 ? prog(t, 1.62, 1.9) : 0;
  const squish = t > 3.14 && t < 3.9 ? Math.sin((t - 3.14) * 18) * 0.08 * (1 - prog(t, 3.14, 3.9)) : 0;
  const vs = pop(t, 3.4, 0.4);
  const reloj = pop(t, 4.35, 0.45);
  return (
    <Lienzo>
      <Cocina t={t} />
      <rect x="40" y="1380" width="1000" height="40" rx="12" fill="#5b6782" />
      <rect x="40" y="1380" width="1000" height="10" rx="5" fill="#8e9ab3" />
      {izq > 0 ? (
        <g style={{ transform: `scale(${izq})`, transformOrigin: '280px 1380px' }}>
          <Perfil x={280} y={1380} w={470} h={105} t={t} id="izq" tono={0.2} expr={t > 4.4 ? 'wow' : 'feliz'} />
          <Grietas x={280} y={1380} w={420} p={crunch} />
          {crunch > 0 && crunch < 1 ? <Chispas x={280} y={1320} t={t} desde={1.62} n={8} r={180} color="#ffe680" /> : null}
          {t > 1.7 && t < 4.2 ? <g style={{ transform: `scale(${pop(t, 1.7, 0.35)}) rotate(-8deg)`, transformOrigin: '280px 1150px' }}>
            <T x="280" y="1170" fontSize="68" fill="#ffd23f" stroke="#7a4a22" strokeWidth="4" paintOrder="stroke">¡CRUNCH!</T></g> : null}
        </g>
      ) : null}
      {der > 0 ? (
        <g style={{ transform: `scale(${der}) scale(${1 + squish}, ${1 - squish})`, transformOrigin: '790px 1380px' }}>
          <Perfil x={790} y={1380} w={340} h={330} t={t} id="der" expr={t > 4.4 ? 'wow' : 'feliz'} />
          {t > 3.2 && t < 4.6 ? [...Array(5)].map((_, i) => {
            const p = prog(t, 3.2 + i * 0.08, 4.4);
            return <circle key={i} cx={720 + i * 35} cy={1100 - p * 120} r={22 + p * 18} fill="#fff" opacity={0.5 * (1 - p)} />;
          }) : null}
        </g>
      ) : null}
      {vs > 0 && t < 4.4 ? (
        <g style={{ transform: `scale(${vs}) rotate(-10deg)`, transformOrigin: '540px 1000px' }}>
          <circle cx="540" cy="1000" r="85" fill="#e9364f" />
          <T x="540" y="1030" fontSize="84" fill="#fff">VS</T>
        </g>
      ) : null}
      {reloj > 0 ? (
        <g style={{ transform: `scale(${reloj})`, transformOrigin: '540px 900px' }}>
          <circle cx="540" cy="900" r="140" fill="#fff" stroke="#1b2232" strokeWidth="16" />
          <rect x="515" y="725" width="50" height="40" rx="8" fill="#1b2232" />
          <line x1="540" y1="900" x2={540 + Math.sin(t * 8) * 105} y2={900 - Math.cos(t * 8) * 105} stroke="#e9364f" strokeWidth="12" strokeLinecap="round" />
          <circle cx="540" cy="900" r="14" fill="#1b2232" />
        </g>
      ) : null}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// 2. El horno: la carrera
// ---------------------------------------------------------------------------
const carreraHorno = (t) => {
  // m = derrite, s = endurece; devuelve también el estado de la masa (esparcido 0–1)
  if (t < 14.0) {
    const m = clave(t, [[6.95, 0], [9.5, 0.55], [13.6, 0.75]]);
    const s = clave(t, [[10.4, 0], [13.6, 0.62]]);
    return { m, s, esp: m * 0.55, gan: null };
  }
  if (t < 17.6) {
    const m = clave(t, [[14.1, 0], [15.3, 1]]);
    const s = clave(t, [[14.1, 0], [15.3, 0.55]]);
    return { m, s, esp: clave(t, [[14.1, 0], [15.6, 1]]), gan: t > 15.3 ? 'm' : null };
  }
  const m = clave(t, [[17.7, 0], [18.9, 0.5]]);
  const s = clave(t, [[17.7, 0], [18.9, 1]]);
  return { m, s, esp: clave(t, [[17.7, 0], [18.9, 0.18]]), gan: t > 18.9 ? 's' : null };
};

export const Horno = ({ t }) => {
  const prendido = clave(t, [[6.2, 0], [6.6, 1]]);
  const { m, s, esp, gan } = carreraHorno(t);
  const w = 230 + esp * 330; const h = 200 - esp * 135;
  const cruda = 1 - lim(Math.max(m, s));
  const huevo = pop(t, 11.6, 0.4); const harina = pop(t, 11.95, 0.4);
  const etiqueta = t > 16.5 && t < 17.6 ? 'PLANA' : t > 19.3 ? 'ALTA' : null;
  const etqT = t > 19.3 ? 19.3 : 16.5;
  const hudE = clave(t, [[6.9, 0], [7.3, 1]]);
  return (
    <Lienzo>
      {FONDO('#2a180f')}
      <rect x="-200" y="560" width="1480" height="1500" fill="#3a2418" />
      {/* Horno */}
      <rect x="70" y="560" width="940" height="930" rx="40" fill="#d5dbe6" />
      <rect x="70" y="560" width="940" height="120" rx="40" fill="#1b2232" />
      {[0, 1, 2, 3].map((i) => <circle key={i} cx={180 + i * 110} cy="620" r="28" fill="#8e9ab3" />)}
      <rect x="720" y="595" width="230" height="56" rx="12" fill="#0b1630" />
      <T x="835" y="637" fontSize="38" fill={prendido > 0.5 ? '#ff8a3d' : '#5b6782'}>{`${Math.round(25 + prendido * 155)}°C`}</T>
      <rect x="150" y="740" width="780" height="640" rx="30" fill="#1b0f0a" />
      <rect x="150" y="740" width="780" height="640" rx="30" fill="#ff8a3d" opacity={prendido * (0.28 + 0.05 * Math.sin(t * 6))} />
      {[0, 1].map((k) => (
        <path key={k} d={`M 200 ${770 + k * 570} ${[...Array(9)].map((_, i) => `q 40 ${i % 2 ? 20 : -20} 80 0`).join(' ')}`} stroke={prendido > 0.5 ? '#ff4b2b' : '#5a3a2a'} strokeWidth="10" fill="none" />
      ))}
      <rect x="200" y="1230" width="680" height="22" rx="8" fill="#8e9ab3" />
      <Perfil x={540} y={1230} w={w} h={h} t={t} id="horno" cruda={cruda} expr={gan === 'm' ? 'wow' : 'feliz'} />
      {/* ondas de calor */}
      {prendido > 0.5 ? [...Array(5)].map((_, i) => {
        const p = ((t * 0.8 + i / 5) % 1);
        return <path key={i} d={`M ${250 + i * 140} ${1200 - p * 380} q 15 -20 0 -40 q -15 -20 0 -40`} stroke="#ffcf8a" strokeWidth="6" fill="none" opacity={0.5 * (1 - p)} strokeLinecap="round" />;
      }) : null}
      {/* flechas de esparcirse */}
      {t > 8.5 && t < 10.2 ? [-1, 1].map((d) => (
        <path key={d} d={`M ${540 + d * (w / 2 + 30)} 1180 h ${d * 90} m ${-d * 26} -26 l ${d * 26} 26 l ${-d * 26} 26`} stroke="#fff" strokeWidth="10" fill="none" strokeLinecap="round" opacity={0.6 + 0.4 * Math.sin(t * 10)} />
      )) : null}
      {/* huevo y harina */}
      {huevo > 0 && t < 13.9 ? (
        <g style={{ transform: `scale(${huevo})`, transformOrigin: '330px 860px' }}>
          <ellipse cx="330" cy="860" rx="52" ry="66" fill="#fff" stroke="#d6c7b0" strokeWidth="5" />
          <T x="330" y="975" fontSize="32" fill="#fff">huevo</T>
        </g>
      ) : null}
      {harina > 0 && t < 13.9 ? (
        <g style={{ transform: `scale(${harina})`, transformOrigin: '750px 860px' }}>
          <path d="M 690 800 L 810 800 L 830 930 L 670 930 Z" fill="#f4efe9" stroke="#d6c7b0" strokeWidth="5" />
          <path d="M 690 800 l 15 -30 h 90 l 15 30 Z" fill="#d6c7b0" />
          <T x="750" y="880" fontSize="30" fill="#8a6650">HARINA</T>
          <T x="750" y="975" fontSize="32" fill="#fff">harina</T>
        </g>
      ) : null}
      {etiqueta ? (
        <g style={{ transform: `scale(${pop(t, etqT, 0.4)})`, transformOrigin: '540px 880px' }}>
          <rect x="350" y="820" width="380" height="120" rx="60" fill={etiqueta === 'PLANA' ? '#ffd23f' : '#ff8a3d'} />
          <T x="540" y="902" fontSize="72" fill="#1b0f0a">{etiqueta}</T>
        </g>
      ) : null}
      <Carrera m={m} s={s} y={1590} ganador={gan} e={hudE} />
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// Tarjeta "TRUCO n" que entra golpeando
// ---------------------------------------------------------------------------
export const Truco = ({ t, desde, n, hasta }) => {
  const e = pop(t, desde, 0.4);
  if (e <= 0 || t > hasta) return null;
  return (
    <g style={{ transform: `scale(${e}) rotate(-4deg)`, transformOrigin: '540px 640px' }} opacity={1 - prog(t, hasta - 0.3, hasta)}>
      <rect x="330" y="580" width="420" height="120" rx="24" fill="#e9364f" />
      <T x="540" y="663" fontSize="70" fill="#fff">{`TRUCO ${n}`}</T>
    </g>
  );
};
