import React from 'react';
import { AbsoluteFill, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';

// ---------------------------------------------------------------------------
// Cerebro de neón: contorno, fibras que se encienden y chispas.
// ---------------------------------------------------------------------------
const CONTORNO = 'M 110 250 C 100 160 170 80 280 66 C 380 52 500 80 560 150 C 610 210 602 290 556 320 C 530 338 500 344 470 342 C 440 372 380 392 320 380 C 280 372 250 352 232 332 C 190 338 140 322 118 292 C 112 280 110 264 110 250 Z';
const CEREBELO = 'M 468 344 C 518 348 560 334 578 314 C 594 362 548 412 492 404 C 466 398 454 372 468 344 Z';

const fibras = new Array(46).fill(0).map((_, i) => {
  const p = (k) => [110 + random(`fx${i}${k}`) * 450, 70 + random(`fy${i}${k}`) * 310];
  const [a, b, c, d] = [p(1), p(2), p(3), p(4)];
  return `M ${a[0]} ${a[1]} C ${b[0]} ${b[1]} ${c[0]} ${c[1]} ${d[0]} ${d[1]}`;
});

// Pliegues (circunvoluciones): líneas onduladas que dan textura de cerebro.
const pliegues = new Array(8).fill(0).map((_, fila) => {
  const y0 = 92 + fila * 38;
  const puntos = [];
  for (let x = 70; x <= 600; x += 14) {
    const onda = Math.sin(x / 19 + fila * 1.7) * 14 + Math.sin(x / 7.3 + fila) * 6;
    puntos.push(`${x},${(y0 + onda).toFixed(1)}`);
  }
  return 'M ' + puntos.join(' L ');
});
const VERTICALES = new Array(9).fill(0).map((_, k) => {
  const x0 = 150 + k * 46;
  const puntos = [];
  for (let y = 60; y <= 400; y += 12) puntos.push(`${(x0 + Math.sin(y / 15 + k * 2) * 12).toFixed(1)},${y}`);
  return 'M ' + puntos.join(' L ');
});
const CISURA = 'M 214 318 C 262 300 300 286 338 262 C 366 246 398 236 438 236';

export const Cerebro = ({ resaltar, y = 0.58, plano = false }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const e = spring({ frame: f, fps, config: { damping: 15 } });
  const ancho = width * 0.86;
  const alto = (ancho * 470) / 660;
  const pulso = 0.5 + 0.5 * Math.sin(f / 9);
  return (
    <div style={{ position: 'absolute', left: (width - ancho) / 2, top: height * y - alto / 2 + Math.sin(f / 25) * 6,
      width: ancho, height: alto, opacity: e, transform: `scale(${0.85 + 0.15 * e})` }}>
      <svg viewBox="40 20 600 470" width="100%" height="100%">
        <defs>
          <radialGradient id="relleno" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#6b4cff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#24105e" stopOpacity="0.35" />
          </radialGradient>
          <filter id="neon" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <clipPath id="dentro"><path d={CONTORNO} /></clipPath>
        </defs>
        <path d="M 432 372 C 432 410 420 440 414 478" stroke={plano ? '#f27aa5' : '#9b7bff'} strokeWidth="26" strokeLinecap="round" fill="none" filter={plano ? undefined : 'url(#neon)'} opacity="0.85" />
        <path d={CONTORNO} fill={plano ? '#ff9ec0' : 'url(#relleno)'} />
        <g clipPath="url(#dentro)">
          {pliegues.map((d, i) => <path key={`p${i}`} d={d} stroke={plano ? '#e0628f' : '#3a1f9a'} strokeWidth="13" fill="none" opacity={plano ? 0.9 : 0.55} strokeLinecap="round" />)}
          {VERTICALES.map((d, i) => <path key={`v${i}`} d={d} stroke="#3a1f9a" strokeWidth="9" fill="none" opacity="0.35" strokeLinecap="round" />)}
          {pliegues.map((d, i) => <path key={`q${i}`} d={d} stroke="#9f86ff" strokeWidth="2" fill="none" opacity="0.5" transform="translate(0 -7)" />)}
          <path d={CISURA} stroke="#1c0b5c" strokeWidth="16" fill="none" opacity="0.85" strokeLinecap="round" />
          <path d={CISURA} stroke="#c8b6ff" strokeWidth="3" fill="none" opacity="0.8" filter="url(#neon)" />
          {fibras.map((d, i) => {
            const activa = (Math.floor(f / 6) + i) % 7 === 0;
            return (
              <path key={i} d={d} stroke={activa ? '#ffffff' : '#c9b6ff'} strokeWidth={activa ? 2.6 : 1.4} fill="none"
                opacity={activa ? 0.95 : 0.45} strokeDasharray="60 500" strokeDashoffset={-((f * 6 + i * 37) % 560)} />
            );
          })}
          {fibras.map((d, i) => <path key={`b${i}`} d={d} stroke="#a88cff" strokeWidth="1" fill="none" opacity="0.35" />)}
        </g>
        <path d={CEREBELO} fill={plano ? '#f27aa5' : 'url(#relleno)'} stroke={plano ? '#1d1d2b' : '#a98bff'} strokeWidth={plano ? 10 : 5} filter={plano ? undefined : 'url(#neon)'} />
        <path d={CONTORNO} fill="none" stroke={plano ? '#1d1d2b' : '#b49cff'} strokeWidth={plano ? 12 : 6} filter={plano ? undefined : 'url(#neon)'} />
        {resaltar ? (
          <circle cx="300" cy="275" r={46 + pulso * 16} fill="#ffb347" opacity={0.25 + pulso * 0.35} filter="url(#neon)" />
        ) : null}
        {new Array(24).fill(0).map((_, i) => (
          <circle key={`c${i}`} cx={120 + random(`cx${i}`) * 440} cy={80 + random(`cy${i}`) * 290} r={1.5 + random(`cr${i}`) * 2.5}
            fill="#fff" opacity={Math.max(0, Math.sin(f / 7 + i * 1.7))} />
        ))}
      </svg>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Termómetro cuyo líquido sube hasta el valor.
// ---------------------------------------------------------------------------
export const Termometro = ({ valor = 100, maximo = 250, x = 0.24, y = 0.62 }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const e = spring({ frame: f, fps, config: { damping: 15 } });
  const avance = interpolate(f, [4, 4 + fps * 0.9], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (t) => 1 - Math.pow(1 - t, 3) });
  const alto = height * 0.42;
  const nivel = Math.min(1, valor / maximo) * avance;
  return (
    <div style={{ position: 'absolute', left: width * x - 70, top: height * y - alto / 2, width: 140, height: alto, opacity: e, transform: `translateY(${(1 - e) * 40}px)` }}>
      <svg viewBox="0 0 140 600" width="100%" height="100%">
        <defs>
          <linearGradient id="liquido" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#ff3b2f" /><stop offset="100%" stopColor="#ffb347" />
          </linearGradient>
        </defs>
        <rect x="45" y="20" width="50" height="480" rx="25" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.6)" strokeWidth="4" />
        <rect x="57" y={30 + 460 * (1 - nivel)} width="26" height={460 * nivel + 20} rx="13" fill="url(#liquido)" />
        <circle cx="70" cy="530" r="52" fill="url(#liquido)" stroke="rgba(255,255,255,0.6)" strokeWidth="4" />
        {new Array(9).fill(0).map((_, i) => <rect key={i} x="100" y={60 + i * 50} width={i % 2 ? 14 : 24} height="4" fill="rgba(255,255,255,0.55)" />)}
        <circle cx="70" cy="530" r={60 + 10 * Math.sin(f / 6)} fill="#ff6a3d" opacity="0.18" />
      </svg>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Moléculas de aroma que suben girando.
// ---------------------------------------------------------------------------
export const Moleculas = ({ y = 0.58, cantidad = 12 }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const colores = ['#ffb347', '#ffffff', '#ff6b6b', '#7bdcff'];
  return (
    <svg width={width} height={height} style={{ position: 'absolute' }}>
      {new Array(cantidad).fill(0).map((_, i) => {
        const ciclo = 150 + random(`mc${i}`) * 90;
        const t = ((f + random(`mt${i}`) * ciclo) % ciclo) / ciclo;
        const cx = width * (0.25 + random(`mx${i}`) * 0.5) + Math.sin(t * 6 + i) * 40;
        const cy = height * (y + 0.05) - t * height * 0.34;
        const giro = f * (1 + random(`mg${i}`)) * (i % 2 ? 1 : -1);
        const o = Math.sin(Math.PI * t) * 0.95;
        const esc = 1.3 + random(`me${i}`) * 0.9;
        return (
          <g key={i} transform={`translate(${cx} ${cy}) rotate(${giro}) scale(${esc})`} opacity={o}>
            <line x1="-34" y1="0" x2="0" y2="0" stroke="#fff" strokeWidth="5" opacity="0.7" />
            <line x1="0" y1="0" x2="24" y2="-28" stroke="#fff" strokeWidth="5" opacity="0.7" />
            <line x1="0" y1="0" x2="26" y2="26" stroke="#fff" strokeWidth="5" opacity="0.7" />
            <circle cx="-34" cy="0" r="12" fill={colores[i % 4]} />
            <circle cx="0" cy="0" r="17" fill={colores[(i + 1) % 4]} />
            <circle cx="24" cy="-28" r="10" fill={colores[(i + 2) % 4]} />
            <circle cx="26" cy="26" r="9" fill={colores[(i + 3) % 4]} />
          </g>
        );
      })}
    </svg>
  );
};

// Vapor: tres hilos ondulados que suben y se desvanecen.
export const Vapor = ({ y = 0.58 }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <svg width={width} height={height} style={{ position: 'absolute', filter: 'blur(6px)' }}>
      {[0, 1, 2].map((i) => {
        const base = height * (y - 0.12);
        const x0 = width * (0.38 + i * 0.12);
        const fase = f / 14 + i * 2;
        const puntos = new Array(12).fill(0).map((_, k) => `${x0 + Math.sin(fase + k * 0.7) * (16 + k * 3)},${base - k * 34}`).join(' L ');
        return <path key={i} d={`M ${puntos}`} stroke="#fff" strokeWidth={14 - i * 2} fill="none" strokeLinecap="round"
          opacity={0.22 + 0.12 * Math.sin(f / 20 + i)} />;
      })}
    </svg>
  );
};

// Brillo detrás del objeto, que respira.
export const Brillo = ({ y = 0.58 }) => {
  const f = useCurrentFrame();
  const r = 42 + 6 * Math.sin(f / 15);
  return <AbsoluteFill style={{ background: `radial-gradient(circle at 50% ${y * 100}%, rgba(255,200,120,0.5) 0%, rgba(255,160,60,0.12) ${r}%, rgba(0,0,0,0) ${r + 15}%)` }} />;
};

// Chispas doradas que caen.
export const Chispas = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <svg width={width} height={height} style={{ position: 'absolute' }}>
      {new Array(40).fill(0).map((_, i) => {
        const v = 3 + random(`cv${i}`) * 6;
        const cx = random(`cx${i}`) * width;
        const cy = (random(`cy${i}`) * height + f * v) % height;
        return <circle key={i} cx={cx} cy={cy} r={1.5 + random(`cr${i}`) * 3} fill="#ffd27a" opacity={0.3 + 0.6 * random(`co${i}`)} />;
      })}
    </svg>
  );
};
