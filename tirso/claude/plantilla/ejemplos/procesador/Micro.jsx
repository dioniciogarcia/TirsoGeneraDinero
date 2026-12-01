import React from 'react';
import { Lienzo } from './Capa';
import { FUENTE } from './Paneles';
import { azar, clave, lim, miles, pop, prog, suave } from './util';

const FONDO = (c) => <rect x="-3000" y="-3000" width="7080" height="7920" fill={c} />;

// ---------------------------------------------------------------------------
// Nivel 2: el chip sobre la placa, junto a la punta de un dedo.
// ---------------------------------------------------------------------------
const PISTAS = [...Array(34)].map((_, i) => {
  const lado = i % 4; const k = Math.floor(i / 4);
  const off = -130 + k * 32;
  const largo = 160 + azar(i) * 520; const giro = 80 + azar(i + 9) * 260; const dir = azar(i + 3) > 0.5 ? 1 : -1;
  if (lado === 0) return `M 220 ${1150 + off} h ${-largo} v ${dir * giro}`;
  if (lado === 1) return `M 540 ${1150 + off} h ${largo * 0.35} v ${dir * giro}`;
  if (lado === 2) return `M ${380 + off} 990 v ${-largo} h ${dir * giro}`;
  return `M ${380 + off} 1310 v ${largo} h ${dir * giro}`;
});

export const ChipPlaca = ({ t }) => {
  const dedo = clave(t, [[9.75, 620], [10.55, 0]]);
  const compara = pop(t, 10.95, 0.4);
  return (
    <Lienzo>
      {FONDO('#0d4a35')}
      {[...Array(60)].map((_, i) => (
        <circle key={i} cx={azar(i + 40) * 1080} cy={500 + azar(i + 80) * 1400} r="6" fill="none" stroke="#2c8a63" strokeWidth="3" />
      ))}
      {PISTAS.map((d, i) => <path key={i} d={d} stroke="#c9a23c" strokeWidth="7" fill="none" strokeLinejoin="round" opacity="0.85" />)}
      {PISTAS.map((d, i) => (
        <path key={`p${i}`} d={d} stroke="#fff3b0" strokeWidth="9" fill="none" strokeLinecap="round" pathLength="100"
          strokeDasharray="4 96" strokeDashoffset={-((t * 60 + i * 13) % 100)} opacity="0.9" />
      ))}
      {[...Array(6)].map((_, i) => (
        <rect key={i} x={80 + i * 30} y={720 + (i % 2) * 40} width="22" height="44" rx="4" fill="#d9a441" stroke="#5a3d10" strokeWidth="3" />
      ))}
      {/* Chip */}
      <rect x="205" y="975" width="350" height="350" rx="22" fill="#1d2028" />
      {[...Array(14)].map((_, i) => (
        <g key={i}>
          <rect x={222 + i * 23.5} y="962" width="12" height="16" fill="#d9b24c" />
          <rect x={222 + i * 23.5} y="1322" width="12" height="16" fill="#d9b24c" />
          <rect x="192" y={992 + i * 23.5} width="16" height="12" fill="#d9b24c" />
          <rect x="552" y={992 + i * 23.5} width="16" height="12" fill="#d9b24c" />
        </g>
      ))}
      <defs>
        <linearGradient id="plata" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9edf3" /><stop offset="0.5" stopColor="#a9b2c2" /><stop offset="1" stopColor="#dfe4ec" />
        </linearGradient>
      </defs>
      <rect x="240" y="1010" width="280" height="280" rx="14" fill="url(#plata)" />
      <text x="380" y="1175" textAnchor="middle" fontFamily={FUENTE} fontWeight="700" fontSize="78" fill="#6f7a8f">CPU</text>
      <rect x="240" y="1010" width="280" height="280" rx="14" fill="none" stroke="#39d0ff" strokeWidth="6" opacity={0.4 + 0.4 * Math.sin(t * 5)} />
      {/* Dedo */}
      <g transform={`translate(${dedo} 0)`}>
        <rect x="640" y="930" width="520" height="1100" rx="230" fill="#f0c19c" stroke="#c48b63" strokeWidth="8" />
        <rect x="700" y="975" width="330" height="350" rx="130" fill="#f9dccb" stroke="#d7a588" strokeWidth="6" />
        <path d="M 735 1270 q 130 50 260 0" stroke="#fff" strokeOpacity="0.7" strokeWidth="14" fill="none" strokeLinecap="round" />
        <path d="M 700 1560 q 170 40 360 0 M 720 1610 q 160 35 340 0" stroke="#c48b63" strokeWidth="6" fill="none" strokeLinecap="round" />
      </g>
      {/* Comparación */}
      {compara > 0 ? (
        <g opacity={lim(compara)}>
          <rect x="690" y="975" width="350" height="350" rx="22" fill="none" stroke="#fff" strokeWidth="7" strokeDasharray="22 14"
            transform={`translate(${(1 - lim(compara)) * -460} 0)`} />
          <text x="622" y="1185" textAnchor="middle" fontFamily={FUENTE} fontWeight="700" fontSize="110" fill="#fff"
            transform={`scale(${compara})`} style={{ transformOrigin: '622px 1150px' }}>=</text>
        </g>
      ) : null}
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// Nivel 3: la foto del silicio (bloques de colores).
// ---------------------------------------------------------------------------
const bloqueTramas = (x, y, w, h, n, m, color, semilla) => {
  const out = [];
  const cw = w / n; const ch = h / m;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const a = azar(semilla + i * 31 + j * 7);
      out.push(<rect key={`${semilla}-${i}-${j}`} x={x + i * cw + 2} y={y + j * ch + 2} width={cw - 4} height={ch - 4} fill={color} opacity={0.45 + a * 0.55} />);
    }
  }
  return out;
};

export const Silicio = ({ t }) => {
  const barrido = ((t - 12) * 900) % 2600 - 600;
  return (
    <Lienzo>
      {FONDO('#070b18')}
      <defs>
        <linearGradient id="iris" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b2d6b" /><stop offset="0.5" stopColor="#1d5566" /><stop offset="1" stopColor="#6b4f22" />
        </linearGradient>
        <linearGradient id="brillo" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.28" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="dado"><rect x="90" y="620" width="900" height="1080" rx="10" /></clipPath>
      </defs>
      <rect x="90" y="620" width="900" height="1080" rx="10" fill="url(#iris)" />
      <g clipPath="url(#dado)">
        {[0, 1].map((i) => [0, 1].map((j) => (
          <g key={`${i}${j}`}>
            <rect x={120 + i * 200} y={650 + j * 175} width="190" height="165" fill="#5b4bd6" opacity="0.6" />
            {bloqueTramas(130 + i * 200, 660 + j * 175, 170, 145, 6, 5, '#a99bff', 100 + i * 10 + j)}
          </g>
        )))}
        {bloqueTramas(560, 650, 400, 450, 10, 11, '#38d39a', 300)}
        {bloqueTramas(120, 1030, 400, 270, 20, 12, '#e2b84a', 500)}
        {bloqueTramas(560, 1130, 400, 270, 8, 6, '#ff6fa8', 700)}
        {bloqueTramas(120, 1330, 840, 340, 14, 6, '#5fb7ff', 900)}
        <rect x={barrido} y="500" width="300" height="1400" fill="url(#brillo)" transform="rotate(20 540 1150)" />
      </g>
      <rect x="90" y="620" width="900" height="1080" rx="10" fill="none" stroke="#cfd8ea" strokeWidth="6" />
    </Lienzo>
  );
};

// ---------------------------------------------------------------------------
// Nivel 4: rejilla de transistores que se prenden y apagan.
// ---------------------------------------------------------------------------
export const Rejilla = ({ t }) => {
  const celdas = [];
  const paso = Math.floor(t * 9);
  for (let c = 0; c <= 16; c++) {
    for (let r = 0; r <= 30; r++) {
      const x = 540 + (c - 8) * 64; const y = 1150 + (r - 15) * 64;
      const on = azar(c * 97 + r * 13 + paso * 7) > 0.5;
      const centro = c === 8 && r === 15;
      celdas.push(
        <g key={`${c}-${r}`}>
          <rect x={x - 22} y={y - 22} width="44" height="44" rx="8" fill="#0c1a38" stroke={centro && t > 15.1 ? '#ffd23f' : '#1f3c6e'} strokeWidth={centro && t > 15.1 ? 5 : 3} />
          <circle cx={x} cy={y} r="9" fill={on ? '#39d0ff' : '#1a2a4a'} />
          {on ? <circle cx={x} cy={y} r="18" fill="#39d0ff" opacity="0.18" /> : null}
        </g>,
      );
    }
  }
  return (
    <Lienzo>
      {FONDO('#060d22')}
      {[...Array(17)].map((_, c) => <line key={`v${c}`} x1={540 + (c - 8) * 64} y1="-200" x2={540 + (c - 8) * 64} y2="2200" stroke="#13284f" strokeWidth="3" />)}
      {[...Array(31)].map((_, r) => <line key={`h${r}`} x1="-200" y1={1150 + (r - 15) * 64} x2="1300" y2={1150 + (r - 15) * 64} stroke="#13284f" strokeWidth="3" />)}
      {celdas}
      {t > 15.1 ? <circle cx="540" cy="1150" r={40 + 14 * Math.sin(t * 10)} fill="none" stroke="#ffd23f" strokeWidth="4" opacity="0.8" /> : null}
    </Lienzo>
  );
};

export const Contador = ({ t, desde, hasta, valor, sub, y = 1620, sube = 1.0 }) => {
  const e = pop(t, desde, 0.45);
  if (e <= 0 || t > hasta + 0.3) return null;
  const sal = 1 - prog(t, hasta, hasta + 0.3);
  const p = suave(prog(t, desde + 0.1, desde + 0.1 + sube));
  const v = Math.pow(10, p * Math.log10(valor));
  return (
    <div style={{ position: 'absolute', left: 540, top: y, transform: `translate(-50%, -50%) scale(${e})`, opacity: sal,
      background: 'rgba(8,14,32,0.92)', border: '3px solid #39d0ff', borderRadius: 40, padding: '22px 50px', textAlign: 'center', whiteSpace: 'nowrap' }}>
      <div style={{ fontFamily: FUENTE, fontWeight: 700, fontSize: 86, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>{miles(p >= 1 ? valor : v)}</div>
      <div style={{ fontFamily: FUENTE, fontWeight: 600, fontSize: 36, color: '#8fdcff', marginTop: 2 }}>{sub}</div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Nivel 5: un transistor por dentro. Compuerta abierta = pasa corriente = 1.
// ---------------------------------------------------------------------------
const VEL = 430;
const flujo = (i, t, t0) => 110 + ((i * 34 + (t - t0) * VEL) % 880 + 880) % 880;
const ENC = 18.83; const APA = 21.43;

export const Transistor = ({ t }) => {
  const on = t >= ENC && t < APA ? 1 : 0;
  const abre = t < APA ? clave(t, [[ENC - 0.05, 0], [ENC + 0.3, 1]]) : clave(t, [[APA, 1], [APA + 0.3, 0]]);
  // Electrones
  const N = 26;
  const elec = [];
  const iniciales = [...Array(N)].map((_, i) => flujo(i, APA, ENC));
  const atascados = iniciales.map((x, i) => [x, i]).filter(([x]) => x <= 340).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
  for (let i = 0; i < N; i++) {
    let x; let y = 1155 + Math.sin(i * 2.1 + t * 7) * 14;
    if (t < ENC) {
      x = 130 + (i % 7) * 28 + Math.sin(t * 6 + i) * 6; y = 1085 + Math.floor(i / 7) * 32 + Math.cos(t * 5 + i) * 5;
    } else if (t < APA) {
      x = flujo(i, t, ENC);
    } else {
      const x0 = iniciales[i];
      if (x0 > 340) {
        x = x0 + (t - APA) * VEL;
        if (x > 1000) continue;
      } else {
        const k = atascados.indexOf(i);
        x = Math.min(x0 + (t - APA) * VEL, 318 - (k % 8) * 26);
        y = 1155 + (Math.floor(k / 8) - 1) * 32 + Math.sin(t * 9 + i) * 3;
      }
    }
    elec.push(<g key={i}><circle cx={x} cy={y} r="22" fill="#ffd23f" opacity="0.25" /><circle cx={x} cy={y} r="11" fill="#ffe680" /></g>);
  }
  const digito = t >= APA + 0.2 ? '0' : t >= ENC + 0.35 ? '1' : null;
  const desdeDig = t >= APA + 0.2 ? APA + 0.2 : ENC + 0.35;
  const interruptor = pop(t, 16.75, 0.45);
  const rafaga = t > 23.5;
  return (
    <Lienzo>
      {FONDO('#081226')}
      <defs>
        <linearGradient id="canal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1e6fff" /><stop offset="1" stopColor="#39d0ff" />
        </linearGradient>
      </defs>
      {/* Sustrato */}
      <rect x="70" y="1200" width="940" height="330" rx="20" fill="#22304f" />
      {[...Array(40)].map((_, i) => <circle key={i} cx={100 + azar(i) * 880} cy={1230 + azar(i + 50) * 280} r="5" fill="#33466f" />)}
      {/* Entrada y salida */}
      <rect x="70" y="1040" width="270" height="170" rx="18" fill="#2f5bb8" />
      <rect x="740" y="1040" width="270" height="170" rx="18" fill="#2f5bb8" />
      <text x="205" y="1265" textAnchor="middle" fontFamily={FUENTE} fontWeight="700" fontSize="34" fill="#8fb4ff">entra</text>
      <text x="875" y="1265" textAnchor="middle" fontFamily={FUENTE} fontWeight="700" fontSize="34" fill="#8fb4ff">sale</text>
      {/* Canal */}
      <rect x="340" y="1110" width="400" height="90" fill="#0b162e" />
      <rect x="340" y="1110" width="400" height="90" fill="url(#canal)" opacity={abre * 0.85} />
      <rect x="515" y={1110 + abre * 92} width="50" height="90" rx="6" fill="#ff4b5c" opacity={1 - abre * 0.9} />
      {/* Compuerta */}
      <rect x="340" y="1088" width="400" height="22" fill="#c9d3e6" />
      <rect x="370" y="940" width="340" height="148" rx="14" fill={abre > 0.5 ? '#ffd23f' : '#8e9ab3'} />
      {abre > 0.5 ? <rect x="355" y="925" width="370" height="178" rx="22" fill="none" stroke="#ffd23f" strokeWidth="6" opacity={0.3 + 0.3 * Math.sin(t * 12)} /> : null}
      <text x="540" y="1028" textAnchor="middle" fontFamily={FUENTE} fontWeight="700" fontSize="38" fill="#1b2232">compuerta</text>
      {elec}
      {/* Dígito */}
      {digito ? (
        <text x="875" y="900" textAnchor="middle" fontFamily={FUENTE} fontWeight="700" fontSize="300" fill={digito === '1' ? '#2fd27a' : '#ff4b5c'}
          style={{ transform: `scale(${pop(t, desdeDig, 0.4)})`, transformOrigin: '875px 800px' }}>{digito}</text>
      ) : null}
      {/* Interruptor de pared */}
      {interruptor > 0 ? (
        <g style={{ transform: `scale(${interruptor})`, transformOrigin: '200px 760px' }}>
          <rect x="120" y="630" width="160" height="250" rx="22" fill="#eef1f6" stroke="#aeb7c8" strokeWidth="6" />
          <rect x="165" y="680" width="70" height="150" rx="14" fill="#c4cbd9" />
          <rect x="172" y={on ? 688 : 758} width="56" height="64" rx="10" fill={on ? '#2fd27a' : '#5b6782'} />
        </g>
      ) : null}
      {rafaga ? [...Array(14)].map((_, i) => {
        const p = ((t - 23.5) * 1.6 + i / 14) % 1;
        return <text key={i} x={760 + p * 420} y={1000 + azar(i) * 300} fontFamily={FUENTE} fontWeight="700" fontSize="64" fill="#39d0ff" opacity={1 - p}>{azar(i + 7) > 0.5 ? '1' : '0'}</text>;
      }) : null}
    </Lienzo>
  );
};
