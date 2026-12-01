import React from 'react';
import { Lienzo } from './Capa';
import { FONDO, T } from './Base';
import { azar, clave, lim, mezcla, pop, prog, suave } from './util';

// ---------------------------------------------------------------------------
// Personaje ("tú"): sudadera naranja. pose: 'sentado' | 'volando'
// ---------------------------------------------------------------------------
export const Persona = ({ x, y, s = 1, pose = 'sentado', ang = 0, t = 0, cafe = true, cara = 'calma' }) => {
  const piel = '#d99a6c';
  const parp = t % 3.4 < 0.12;
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${s})`}>
      {pose === 'sentado' ? (
        <g>
          <path d="M -10 -10 h 70 v 18 h -70 Z" fill="#2b3a67" />
          <rect x="44" y="-6" width="20" height="78" rx="10" fill="#2b3a67" />
          <path d="M 40 70 h 42 q 8 0 8 10 v 6 h -50 Z" fill="#fff" />
        </g>
      ) : (
        <g>
          <rect x="-90" y="-22" width="90" height="22" rx="11" fill="#2b3a67" transform="rotate(-12)" />
          <rect x="-88" y="2" width="86" height="22" rx="11" fill="#2b3a67" transform="rotate(10)" />
          <path d="M -104 -48 h 20 v 24 h -20 Z" fill="#fff" transform="rotate(-12)" />
        </g>
      )}
      <rect x="-30" y="-130" width="62" height="128" rx="28" fill="#ff8a3d" />
      <rect x="-24" y="-60" width="50" height="22" rx="8" fill="#e06d25" />
      <circle cx="4" cy="-166" r="40" fill={piel} />
      <path d="M -36 -176 q 30 -48 78 -8 q -20 -8 -40 -6 q -24 2 -38 14 Z" fill="#2b1a12" />
      {cara === 'susto' ? (
        <g><circle cx="12" cy="-170" r="7" fill="#fff" /><circle cx="13" cy="-170" r="4" fill="#1b1410" /><ellipse cx="22" cy="-146" rx="8" ry="10" fill="#5a1f1f" /></g>
      ) : (
        <g>{parp ? <line x1="6" y1="-170" x2="18" y2="-170" stroke="#1b1410" strokeWidth="4" /> : <circle cx="13" cy="-170" r="5" fill="#1b1410" />}
          <path d="M 8 -148 q 10 7 20 0" stroke="#1b1410" strokeWidth="4" fill="none" strokeLinecap="round" /></g>
      )}
      {pose === 'sentado' ? (
        <g>
          <path d="M 10 -110 q 34 20 44 -6" stroke="#ff8a3d" strokeWidth="22" fill="none" strokeLinecap="round" />
          {cafe ? <g><rect x="44" y="-150" width="28" height="36" rx="5" fill="#fff" /><rect x="44" y="-140" width="28" height="12" fill="#c9a07a" />
            {[0, 1].map((k) => <path key={k} d={`M ${52 + k * 10} ${-160 - ((t * 25 + k * 12) % 26)} q 6 -8 0 -16`} stroke="#fff" strokeWidth="3" fill="none" opacity="0.6" />)}</g> : null}
        </g>
      ) : (
        <g><rect x="-80" y="-128" width="80" height="20" rx="10" fill="#ff8a3d" transform="rotate(-20 0 -118)" /></g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------------------
// Objetos de la calle
// ---------------------------------------------------------------------------
const Arbol = ({ x, y, dobla = 0, t }) => (
  <g transform={`rotate(${dobla * 28 + Math.sin(t * 9) * dobla * 4} ${x} ${y})`}>
    <rect x={x - 14} y={y - 190} width="28" height="190" rx="8" fill="#6b4a37" />
    {[[-50, -230, 80], [40, -240, 85], [0, -300, 95], [-20, -200, 70]].map(([dx, dy, r], i) => (
      <circle key={i} cx={x + dx + dobla * 50} cy={y + dy} r={r} fill={i % 2 ? '#2f8f4e' : '#3fa55b'} />
    ))}
  </g>
);
const Banca = ({ x, y }) => (
  <g>
    <rect x={x - 120} y={y - 70} width="240" height="22" rx="6" fill="#8a5a3a" />
    <rect x={x - 120} y={y - 120} width="240" height="20" rx="6" fill="#8a5a3a" />
    <rect x={x - 105} y={y - 50} width="14" height="50" fill="#3d4760" /><rect x={x + 91} y={y - 50} width="14" height="50" fill="#3d4760" />
  </g>
);
const Carro = ({ x, y, color = '#e9364f' }) => (
  <g>
    <path d={`M ${x - 150} ${y} v -60 q 0 -14 14 -18 l 50 -6 l 40 -46 q 8 -8 20 -8 h 90 q 14 0 22 10 l 38 44 q 26 4 26 28 v 56 Z`} fill={color} />
    <path d={`M ${x - 76} ${y - 86} l 34 -38 h 82 l 34 38 Z`} fill="#bfe6ff" />
    {[-90, 90].map((d) => <g key={d}><circle cx={x + d} cy={y} r="34" fill="#1b2232" /><circle cx={x + d} cy={y} r="14" fill="#b9c3d6" /></g>)}
  </g>
);
const Basurero = ({ x, y }) => (
  <g><rect x={x - 34} y={y - 100} width="68" height="100" rx="8" fill="#2fa65a" /><rect x={x - 40} y={y - 112} width="80" height="16" rx="6" fill="#26824a" /></g>
);
const Buzon = ({ x, y }) => (
  <g><rect x={x - 8} y={y - 70} width="16" height="70" fill="#3d4760" /><rect x={x - 40} y={y - 140} width="80" height="74" rx="30" fill="#4f86ff" /><rect x={x - 22} y={y - 112} width="44" height="8" rx="4" fill="#1b2232" /></g>
);
const Farol = ({ x, y }) => (
  <g><rect x={x - 8} y={y - 360} width="16" height="360" fill="#3d4760" /><rect x={x - 6} y={y - 368} width="60" height="12" rx="6" fill="#3d4760" /><circle cx={x + 50} cy={y - 352} r="18" fill="#ffe680" /></g>
);

// Lanza un objeto: antes de `desde` queda quieto; después vuela hacia el este girando.
const volar = (t, desde, vel = 1900, arco = 260, giro = 360) => {
  const d = Math.max(0, t - desde);
  return { dx: vel * d + 300 * d * d, dy: -arco * Math.sin(Math.min(d, 1.2) * 2.4) + 80 * d * d, rot: giro * d };
};

// ---------------------------------------------------------------------------
// La ciudad (3,9 s – 29,6 s)
// ---------------------------------------------------------------------------
const EDIFICIOS = [...Array(14)].map((_, i) => ({ x: -260 + i * 230, w: 170 + azar(i) * 60, h: 380 + azar(i + 3) * 420, c: ['#5d7393', '#6d6a9a', '#4f6a8a', '#7a6f8f'][i % 4] }));
const LEJANOS = [...Array(16)].map((_, i) => ({ x: 520 + i * 190, w: 150, h: 260 + azar(i + 30) * 300 }));

export const Ciudad = ({ t }) => {
  const camX = clave(t, [[15.6, 0], [19.4, 1150]]);
  const noche = clave(t, [[24.6, 0], [27.2, 1]]);
  const cielo1 = mezcla('#7ec8ff', '#1d2540', noche);
  const cielo2 = mezcla('#ffe3b8', '#3a3550', noche);
  const viento = lim(prog(t, 12.6, 13.2));
  const mar = prog(t, 14.1, 15.4);
  const grietas = prog(t, 9.66, 10.3);
  const destruye = prog(t, 22.3, 24.4);
  const olaH = clave(t, [[24.8, 0], [26.6, 520], [28.8, 1700]]);
  const persona = volar(t, 11.56, 2100, 300, 220);
  const cafe = volar(t, 11.6, 1500, 420, 720);
  return (
    <Lienzo>
      <defs>
        <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={cielo1} /><stop offset="1" stopColor={cielo2} /></linearGradient>
        <linearGradient id="marG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a7fd4" /><stop offset="1" stopColor="#123f80" /></linearGradient>
        <linearGradient id="olaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3aa2e8" /><stop offset="0.5" stopColor="#1557a8" /><stop offset="1" stopColor="#0a2a5a" /></linearGradient>
      </defs>
      <rect x="-3000" y="-3000" width="7080" height="7920" fill="url(#cielo)" />
      {noche < 0.5 ? <circle cx="820" cy="700" r={110} fill="#fff6c8" opacity={0.9 * (1 - noche * 2)} /> : null}
      {/* Lejos: mar y edificios lejanos (parallax 0,3) */}
      <g transform={`translate(${-camX * 0.3} 0)`}>
        <rect x="-900" y="1150" width="1500" height="300" fill="url(#marG)" />
        {[...Array(18)].map((_, i) => {
          const corre = mar * ((t - 14.1) * 900);
          const x = -880 + ((i * 90 + corre) % 1500);
          return <path key={i} d={`M ${x} ${1170 + (i % 3) * 28 - mar * 60} q 22 -${10 + mar * 40} 44 0`} stroke="#bfe6ff" strokeWidth="5" fill="none" opacity="0.7" />;
        })}
        {mar > 0 ? <path d={`M -900 1150 Q 0 ${1150 - mar * 160} 600 1150 Z`} fill="#2a7fd4" /> : null}
        {LEJANOS.map((b, i) => <rect key={i} x={b.x} y={1440 - b.h} width={b.w} height={b.h} fill={mezcla('#9fb7d4', '#3a4560', noche)} />)}
      </g>
      {/* Medio: edificios (parallax 0,6) */}
      <g transform={`translate(${-camX * 0.6} 0)`}>
        {EDIFICIOS.map((b, i) => {
          if (b.x < 420 && i < 5) return null; // deja ver el mar a la izquierda
          const inclina = destruye * (6 + azar(i) * 10);
          const techo = volar(t, 22.4 + azar(i) * 0.6, 900, 200, 200);
          return (
            <g key={i} transform={`rotate(${inclina} ${b.x} 1440)`}>
              <rect x={b.x} y={1440 - b.h} width={b.w} height={b.h} fill={mezcla(b.c, '#2a2f45', noche * 0.6)} />
              {[...Array(Math.floor(b.h / 70))].map((_, r) => [0, 1, 2].map((c) => {
                const vuela = destruye > 0 && azar(i * 31 + r * 7 + c) < destruye;
                const w = volar(t, 22.5 + azar(i + r + c) * 1.4, 1200, 120, 400);
                return <rect key={`${r}${c}`} x={b.x + 18 + c * (b.w - 36) / 3} y={1440 - b.h + 24 + r * 70} width={(b.w - 60) / 3} height="38" rx="4"
                  fill={noche > 0.5 ? '#ffd878' : '#bfe6ff'} opacity={noche > 0.5 ? 0.8 : 0.85}
                  transform={vuela ? `translate(${w.dx} ${w.dy}) rotate(${w.rot} ${b.x + 30} ${1440 - b.h + 40 + r * 70})` : undefined} />;
              }))}
              <rect x={b.x - 10} y={1440 - b.h - 26} width={b.w + 20} height="26" fill={mezcla('#3d4760', '#20263a', noche)}
                transform={t > 22.4 ? `translate(${techo.dx} ${techo.dy}) rotate(${techo.rot} ${b.x} ${1440 - b.h})` : undefined} />
            </g>
          );
        })}
      </g>
      {/* Ola gigante */}
      {olaH > 0 ? (
        <g>
          <path d={`M -200 1700 L -200 ${1460 - olaH} ${[...Array(8)].map((_, i) => `Q ${-60 + i * 180} ${1440 - olaH - 60 - Math.sin(t * 3 + i) * 30} ${40 + i * 180} ${1460 - olaH + Math.sin(t * 2 + i) * 20}`).join(' ')} L 1300 1700 Z`}
            fill="url(#olaG)" />
          {[...Array(40)].map((_, i) => (
            <circle key={i} cx={-100 + azar(i) * 1300 + Math.sin(t * 4 + i) * 20} cy={1450 - olaH - 30 + azar(i + 3) * 60 - ((t * 60 + i * 7) % 40)} r={8 + azar(i + 5) * 16} fill="#ffffff" opacity="0.85" />
          ))}
        </g>
      ) : null}
      {/* Cerca: calle (parallax 1) */}
      <g transform={`translate(${-camX} 0)`}>
        <rect x="-1000" y="1440" width="4000" height="130" fill="#c9ced8" />
        {[...Array(30)].map((_, i) => <rect key={i} x={-1000 + i * 140} y="1445" width="6" height="120" fill="#aeb5c2" />)}
        <rect x="-1000" y="1570" width="4000" height="500" fill="#3a4256" />
        {[...Array(30)].map((_, i) => <rect key={i} x={-1000 + i * 180} y="1700" width="100" height="14" rx="7" fill="#ffd23f" />)}
        {grietas > 0 ? (
          <g stroke="#3a4256" strokeWidth="7" fill="none" strokeLinecap="round" pathLength="1" strokeDasharray={`${grietas} 1`}>
            <path d="M 300 1450 l 60 40 l -20 50 l 70 20" /><path d="M 620 1452 l -40 50 l 50 30" /><path d="M 820 1455 l 30 60 l 80 10" /><path d="M 1000 1452 l -50 40 l 30 60" />
          </g>
        ) : null}
        <Farol x={380} y={1450} />
        <Arbol x={200} y={1450} dobla={viento * (1 - destruye * 0)} t={t} />
        <Arbol x={1300} y={1450} dobla={viento} t={t} />
        {/* Banca y lo que vuela después */}
        {(() => { const v = volar(t, 16.0, 1500, 200, 280); return <g transform={t > 16 ? `translate(${v.dx} ${v.dy}) rotate(${v.rot} 540 1400)` : undefined}><Banca x={540} y={1450} /></g>; })()}
        {(() => { const v = volar(t, 16.3, 1700, 300, 400); return <g transform={t > 16.3 ? `translate(${v.dx} ${v.dy}) rotate(${v.rot} 760 1400)` : undefined}><Basurero x={760} y={1450} /></g>; })()}
        {(() => { const v = volar(t, 16.6, 1300, 180, 120); return <g transform={t > 16.6 ? `translate(${v.dx} ${v.dy}) rotate(${v.rot} 1000 1560)` : undefined}><Carro x={1000} y={1630} /></g>; })()}
        {(() => { const v = volar(t, 16.9, 1800, 260, 500); return <g transform={t > 16.9 ? `translate(${v.dx} ${v.dy}) rotate(${v.rot} 1160 1400)` : undefined}><Buzon x={1160} y={1450} /></g>; })()}
        {(() => { const v = volar(t, 17.4, 1200, 200, 90); return <g transform={t > 17.4 ? `translate(${v.dx} ${v.dy}) rotate(${v.rot} 1700 1600)` : undefined}><Carro x={1700} y={1630} color="#4f86ff" /></g>; })()}
        {(() => { const v = volar(t, 17.8, 1600, 320, 300); return <g transform={t > 17.8 ? `translate(${v.dx} ${v.dy}) rotate(${v.rot} 1950 1400)` : undefined}><Basurero x={1950} y={1450} /></g>; })()}
        {/* Tú */}
        {t < 13.5 ? (
          <g transform={t > 11.56 ? `translate(${persona.dx} ${persona.dy})` : undefined}>
            <Persona x={500} y={1380} t={t} pose={t > 11.56 ? 'volando' : 'sentado'} ang={t > 11.56 ? persona.rot * 0.1 - 15 : 0}
              cafe={t < 11.56} cara={t > 9.7 ? 'susto' : 'calma'} />
          </g>
        ) : null}
        {t > 11.6 && t < 13 ? <g transform={`translate(${cafe.dx} ${cafe.dy}) rotate(${cafe.rot} 560 1250)`}><rect x="545" y="1230" width="28" height="36" rx="5" fill="#fff" />
          {[...Array(6)].map((_, i) => <circle key={i} cx={560 - i * 18} cy={1240 + i * 6} r={6 - i * 0.6} fill="#8a5a3a" />)}</g> : null}
        {/* Polvo del frenazo */}
        {t > 9.66 && t < 11.2 ? [...Array(12)].map((_, i) => {
          const p = prog(t, 9.66 + i * 0.03, 11.2);
          return <circle key={i} cx={150 + i * 90 + p * 60} cy={1440 - p * 90} r={20 + p * 50} fill="#d8cbb4" opacity={0.6 * (1 - p)} />;
        }) : null}
      </g>
      {/* Ola gigante (al frente, tapa todo) */}
      {olaH > 0 && t > 26.9 ? (
        <g opacity={prog(t, 26.9, 27.6)}>
          <path d={`M -200 2200 L -200 ${1460 - olaH} ${[...Array(8)].map((_, i) => `Q ${-60 + i * 180} ${1440 - olaH - 60 - Math.sin(t * 3 + i) * 30} ${40 + i * 180} ${1460 - olaH + Math.sin(t * 2 + i) * 20}`).join(' ')} L 1300 2200 Z`}
            fill="url(#olaG)" />
          {[...Array(40)].map((_, i) => (
            <circle key={i} cx={-100 + azar(i) * 1300 + Math.sin(t * 4 + i) * 20} cy={1450 - olaH - 30 + azar(i + 3) * 60 - ((t * 60 + i * 7) % 40)} r={8 + azar(i + 5) * 16} fill="#ffffff" opacity="0.85" />
          ))}
        </g>
      ) : null}
      {/* Ráfagas de viento */}
      {viento > 0 && t < 29.6 ? [...Array(16)].map((_, i) => {
        const p = ((t * 2.2 + azar(i)) % 1);
        const y = 600 + azar(i + 3) * 1100;
        return <path key={i} d={`M ${-300 + p * 1700} ${y} q 120 -${20 + azar(i) * 30} 260 0`} stroke="#ffffff" strokeWidth={4 + azar(i + 1) * 5} fill="none" strokeLinecap="round" opacity={0.55 * viento} />;
      }) : null}
      {/* Hojas */}
      {viento > 0 ? [...Array(14)].map((_, i) => {
        const p = ((t * 0.9 + azar(i + 2)) % 1);
        return <ellipse key={`h${i}`} cx={-100 + p * 1300} cy={900 + azar(i) * 500 + Math.sin(t * 6 + i) * 40} rx="14" ry="7" fill="#3fa55b" transform={`rotate(${t * 400 + i * 30} ${-100 + p * 1300} ${900 + azar(i) * 500})`} />;
      }) : null}
      {/* Flecha ESTE */}
      {t > 18.4 && t < 19.8 ? (
        <g style={{ transform: `scale(${pop(t, 18.45, 0.35)})`, transformOrigin: '540px 900px' }} opacity={1 - prog(t, 19.5, 19.8)}>
          <path d="M 240 860 h 480 v -60 l 140 100 l -140 100 v -60 h -480 Z" fill="#e9364f" stroke="#fff" strokeWidth="8" />
          <T x="490" y="928" fontSize="80" fill="#fff">ESTE</T>
        </g>
      ) : null}
      {/* Viñeta y destello de impacto */}
      {t > 9.66 && t < 10.1 ? <rect x="-100" y="-100" width="1300" height="2200" fill="#fff" opacity={0.5 * (1 - prog(t, 9.66, 10.1))} /> : null}
    </Lienzo>
  );
};
