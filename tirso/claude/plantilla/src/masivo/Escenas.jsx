// Biblioteca de escenas 2.5D del modo masivo. Cada escena recibe:
//   t   = segundos desde que empezó el plano      d = duración del plano
//   p   = parámetros del plano (ver director/CATALOGO.md)   cam = { x, y, zoom } de la cámara
//   id  = identificador único (para degradados)    pj = colores del personaje del video
import React from 'react';
import { Parallax, Rayos, Particulas, Niebla, Resplandor, Sombra } from '../Cine';
import { T } from '../Base';
import { azar, clave, lim, miles, mezcla, pop, prog } from '../util';
import { Emoji } from './Emoji';
import { Personaje } from './Personaje';
import {
  Agua, Arbol, Astro, Bosque, Cielo, Colinas, Edificios, Estrellas, Montanas, Nubes, Suelo, hora,
} from './Fondos';

const Capas = ({ cam, capas }) => (
  <Parallax camX={cam.x} camY={cam.y} zoom={cam.zoom} capas={capas.map(([prof, contenido, desenfoque, oscurecer]) => ({ prof, contenido, desenfoque, oscurecer }))} />
);

const num = (v, def) => (Number.isFinite(Number(v)) ? Number(v) : def);
const lista = (v) => (Array.isArray(v) ? v : v ? [v] : []);

// ---------------------------------------------------------------------------
// Escenarios
// ---------------------------------------------------------------------------

const PLANETAS = {
  tierra: { mar: '#1f63c9', tierra: '#3fa55b', atm: '#8fd0ff' },
  marte: { mar: '#b5482a', tierra: '#d9774a', atm: '#ffb08a' },
  luna: { mar: '#9aa0ab', tierra: '#c9ced6', atm: '#e5e9f0' },
  sol: { mar: '#ff9b1f', tierra: '#ffd34d', atm: '#ffcf5c' },
  gaseoso: { mar: '#d9a066', tierra: '#f2d1a5', atm: '#ffe2b8' },
  hielo: { mar: '#9fd8ff', tierra: '#eaf7ff', atm: '#d4f1ff' },
  lava: { mar: '#3a0f08', tierra: '#ff5a1f', atm: '#ff7a3c' },
};

export const Planeta = ({ t, id, x = 540, y = 1000, r = 330, tipo = 'tierra', giro = 1, anillos = false, luna = false }) => {
  const c = PLANETAS[tipo] || PLANETAS.tierra;
  const desp = (t * 40 * giro) % 900;
  const manchas = tipo === 'gaseoso' || tipo === 'sol' ? 0 : 7;
  return (
    <g>
      <defs>
        <clipPath id={`disco-${id}`}><circle cx={x} cy={y} r={r} /></clipPath>
        <radialGradient id={`luz-${id}`} cx="35%" cy="35%" r="75%">
          <stop offset="0.45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.65" />
        </radialGradient>
      </defs>
      <Resplandor id={`atm-${id}`} x={x} y={y} r={r * 1.5} color={c.atm} opacidad={tipo === 'sol' ? 0.9 : 0.45} />
      {anillos ? <ellipse cx={x} cy={y} rx={r * 1.75} ry={r * 0.42} fill="none" stroke={c.tierra} strokeWidth={r * 0.12} opacity="0.75" transform={`rotate(-14 ${x} ${y})`} /> : null}
      <circle cx={x} cy={y} r={r} fill={c.mar} />
      <g clipPath={`url(#disco-${id})`}>
        {tipo === 'gaseoso' || tipo === 'sol'
          ? Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={x - r - 200 + ((desp * 0.4 + i * 37) % 60)} y={y - r + i * (r * 2 / 9)} width={r * 2 + 400} height={r * 0.12}
              rx={r * 0.06} fill={c.tierra} opacity={0.35 + azar(i) * 0.4} />
          ))
          : Array.from({ length: manchas }, (_, i) => {
            const bx = ((azar(i) * 900 + desp) % 900) - 450;
            const by = (azar(i + 9) - 0.5) * r * 1.4;
            return <ellipse key={i} cx={x + bx * (r / 330)} cy={y + by} rx={r * (0.18 + azar(i + 3) * 0.25)} ry={r * (0.1 + azar(i + 5) * 0.16)}
              fill={c.tierra} transform={`rotate(${azar(i + 7) * 60 - 30} ${x + bx} ${y + by})`} />;
          })}
        {tipo === 'tierra' ? Array.from({ length: 5 }, (_, i) => (
          <ellipse key={`n${i}`} cx={x + (((azar(i + 20) * 900 + desp * 1.4) % 900) - 450) * (r / 330)} cy={y + (azar(i + 30) - 0.5) * r * 1.5}
            rx={r * 0.22} ry={r * 0.05} fill="#fff" opacity="0.55" />
        )) : null}
        <circle cx={x} cy={y} r={r} fill={`url(#luz-${id})`} />
      </g>
      {anillos ? <path d={`M ${x - r * 1.75} ${y} A ${r * 1.75} ${r * 0.42} 0 0 0 ${x + r * 1.75} ${y}`} fill="none" stroke={c.tierra}
        strokeWidth={r * 0.12} opacity="0.75" transform={`rotate(-14 ${x} ${y})`} /> : null}
      {luna ? <circle cx={x + Math.cos(t * 0.8) * r * 1.6} cy={y + Math.sin(t * 0.8) * r * 0.35} r={r * 0.14} fill="#d6dae2"
        opacity={Math.sin(t * 0.8) > -0.2 ? 1 : 0.0} /> : null}
    </g>
  );
};

const Espacio = ({ t, p, cam, id }) => {
  const tipo = p.tipo || 'tierra';
  return (
    <Capas cam={cam} capas={[
      [0.1, <g><rect x="-1500" y="-1500" width="4080" height="4920" fill="#02040c" /><Estrellas t={t} n={120} semilla={1} y1={2000} /></g>],
      [0.3, <g><Resplandor id={`neb-${id}`} x={200} y={500} r={600} color={p.color || '#5b3cc4'} opacidad={0.35} /><Estrellas t={t} n={40} semilla={2} y1={2000} /></g>],
      [1, <g>
        <Planeta t={t} id={id} tipo={tipo} r={num(p.tam, 340)} y={980} anillos={!!p.anillos} luna={!!p.luna} giro={p.estado === 'congelado' ? 0 : 1} />
        {p.estado === 'fuego' ? <Particulas t={t} n={40} x0={200} x1={880} y0={600} y1={1350} color="#ff8a3d" tam={10} velY={-90} brillo /> : null}
        {p.estado === 'hielo' ? <circle cx="540" cy="980" r={num(p.tam, 340)} fill="#dff4ff" opacity="0.35" /> : null}
        {p.marcador ? <g transform={`translate(${540 + num(p.marcador_x, 60)} ${980 + num(p.marcador_y, -80)}) scale(${pop(t, 0.3)})`}>
          <Emoji e="📍" x={0} y={-60} tam={130} />
          <rect x={-180} y={-230} width="360" height="80" rx="40" fill="#fff" />
          <T x={0} y={-176} fontSize={44} fill="#14213d">{String(p.marcador).slice(0, 18)}</T>
        </g> : null}
      </g>],
      [1.6, <Particulas t={t} n={14} y0={0} y1={1920} color="#cfd8ff" tam={4} velY={0} velX={-60} opacidad={0.5} semilla={7} />],
    ]} />
  );
};

const Ciudad = ({ t, p, cam, id }) => {
  const h = hora(p.clima === 'tormenta' ? 'tormenta' : p.hora);
  const noche = p.hora === 'noche' || p.clima === 'tormenta' ? 1 : 0;
  const viento = p.accion === 'viento' ? 10 + Math.sin(t * 6) * 4 : 0;
  const temblor = p.accion === 'terremoto' ? Math.sin(t * 50) * 10 : 0;
  const agua = p.accion === 'inundacion' ? clave(t, [[0, 1900], [3, 1380]]) : null;
  return (
    <g transform={`translate(${temblor} 0)`}>
      <Capas cam={cam} capas={[
        [0.05, <g><Cielo id={id} arriba={h.arriba} abajo={h.abajo} />{noche ? <Estrellas t={t} n={60} y1={800} brillo={0.7} /> : null}
          <Astro id={id} x={820} y={420} r={90} color={h.astro} /></g>],
        [0.2, <Nubes t={t} n={4} color={noche ? '#3b4a70' : '#ffffff'} opacidad={noche ? 0.6 : 0.85} vel={14 + viento * 8} />],
        [0.35, <Edificios base={1250} n={9} alto={760} ancho={160} color={mezcla(h.sombra, h.abajo, 0.45)} ventana={h.ventana} noche={noche} semilla={2} dano={p.accion === 'terremoto' ? 1 : 0} />, 2.5],
        [0.7, <Edificios base={1420} n={6} alto={700} ancho={230} color={mezcla(h.sombra, '#5d7393', 0.5)} ventana={h.ventana} noche={noche} semilla={5} dano={p.accion === 'terremoto' ? 1 : 0} />],
        [1, <g>
          <Suelo y={1480} color="#3d4a5c" borde="#8a98ad" />
          <rect x="-1500" y="1560" width="4080" height="120" fill="#2b3442" />
          {Array.from({ length: 14 }, (_, i) => <rect key={i} x={-1400 + i * 300} y="1612" width="140" height="14" fill="#f4d35e" opacity="0.8" />)}
          <Bosque base={1490} n={5} s={0.8} copa="#3f9a4a" semilla={3} viento={viento} x0={-300} x1={1400} />
          {[0, 1].map((i) => {
            const x = ((t * (220 + i * 130) + i * 700) % 2600) - 800;
            return <g key={i} transform={`translate(${i ? 1880 - x : x} ${1600 + i * 40})`}>
              <rect x="-110" y="-70" width="220" height="70" rx="22" fill={i ? '#4f86ff' : '#e9364f'} />
              <rect x="-60" y="-120" width="120" height="60" rx="18" fill={i ? '#4f86ff' : '#e9364f'} />
              <rect x="-48" y="-110" width="96" height="40" rx="10" fill="#cfe9ff" />
              <circle cx="-62" cy="4" r="26" fill="#1b1b1b" /><circle cx="62" cy="4" r="26" fill="#1b1b1b" />
            </g>;
          })}
          {p.accion === 'terremoto' ? <path d="M 200 1500 L 330 1560 L 300 1620 L 460 1700 L 430 1780" stroke="#111" strokeWidth="10" fill="none" /> : null}
          {agua !== null ? <Agua t={t} y={agua} color="#2a6fb8" /> : null}
        </g>],
        [1.5, p.clima === 'lluvia' || p.clima === 'tormenta'
          ? <Particulas t={t} n={90} y0={-200} y1={2100} color="#cfe0ff" tam={3} velY={1400} velX={-200} opacidad={0.55} semilla={9} />
          : p.clima === 'nieve' ? <Particulas t={t} n={70} y0={-200} y1={2100} color="#ffffff" tam={7} velY={160} velX={30} opacidad={0.85} /> : null],
      ]} />
      {p.clima === 'tormenta' && (t % 3.3) < 0.12 ? <rect x="-1500" y="-1500" width="4080" height="4920" fill="#fff" opacity="0.55" /> : null}
    </g>
  );
};

const BIOMAS = {
  bosque: { monte: '#3d5a8a', colina: '#4e9a52', suelo: '#3f8a45', copa: '#2f8a3f', arbol: 'pino' },
  montana: { monte: '#4b5f86', colina: '#6c8a6a', suelo: '#5d7a55', copa: '#2f7a3f', arbol: 'pino', nieve: true },
  desierto: { monte: '#c98b55', colina: '#e3b071', suelo: '#efc78a', copa: '#5f9b3c', arbol: 'cactus' },
  playa: { monte: '#6fb0c9', colina: '#2a8fd4', suelo: '#f2dca2', copa: '#3f9a4a', arbol: 'palmera', mar: true },
  selva: { monte: '#2f6a4a', colina: '#2e8b4a', suelo: '#2f7a3a', copa: '#1f7a35', arbol: 'redondo' },
  nieve: { monte: '#8fa7c9', colina: '#dfeaf7', suelo: '#f4f8ff', copa: '#2f6a4a', arbol: 'pino', nieve: true },
  volcan: { monte: '#3a2a2a', colina: '#4a3530', suelo: '#2e2422', copa: '#3a4a2a', arbol: 'ninguno' },
  pradera: { monte: '#6a8fbf', colina: '#7bc06a', suelo: '#6db35a', copa: '#3f9a4a', arbol: 'redondo' },
};

const Naturaleza = ({ t, p, cam, id }) => {
  const b = BIOMAS[p.bioma] || BIOMAS.pradera;
  const h = hora(p.hora);
  const volcan = p.bioma === 'volcan';
  return (
    <Capas cam={cam} capas={[
      [0.05, <g><Cielo id={id} arriba={volcan ? '#2a0f0a' : h.arriba} abajo={volcan ? '#ff6a2a' : h.abajo} />
        {p.hora === 'noche' ? <Estrellas t={t} n={70} y1={900} /> : null}
        <Astro id={id} x={260} y={460} r={p.bioma === 'desierto' ? 140 : 95} color={volcan ? '#ff9b4d' : h.astro} /></g>],
      [0.15, <Nubes t={t} n={4} color={volcan ? '#4a3a38' : '#ffffff'} opacidad={volcan ? 0.9 : 0.8} />],
      [0.3, <g>
        <Montanas base={1250} alto={volcan ? 300 : 520} color={mezcla(b.monte, h.abajo, 0.35)} semilla={2} nieve={!!b.nieve} />
        {volcan ? <g>
          <path d="M 220 1250 L 480 640 L 600 640 L 860 1250 Z" fill="#2a1d1d" />
          <path d="M 480 640 L 600 640 L 560 700 L 520 700 Z" fill="#ff5a1f" />
          <Resplandor id={`crater-${id}`} x={540} y={640} r={260} color="#ff7a2a" opacidad={0.9} />
          <Particulas t={t} n={30} x0={380} x1={700} y0={200} y1={650} color="#ffb35c" tam={9} velY={-120} brillo />
        </g> : null}
      </g>, 1.5],
      [0.55, <g>
        <Colinas base={1380} alto={150} color={b.colina} semilla={3} />
        {b.mar ? <Agua t={t} y={1330} color="#2a8fd4" /> : null}
      </g>],
      [1, <g>
        <rect x="-1500" y="1470" width="4080" height="3000" fill={b.suelo} />
        {b.arbol === 'ninguno' ? null : b.arbol === 'cactus'
          ? [180, 860].map((x, i) => <g key={i} transform={`translate(${x} 1520)`}>
            <rect x="-30" y="-260" width="60" height="260" rx="30" fill={b.copa} />
            <rect x="-90" y="-180" width="40" height="110" rx="20" fill={b.copa} /><rect x="50" y="-210" width="40" height="120" rx="20" fill={b.copa} />
          </g>)
          : <Bosque base={1500} n={4} s={1.1} copa={b.copa} tipo={b.arbol} semilla={6} x0={-400} x1={1500} viento={p.viento ? 8 : 0} />}
      </g>],
      [1.6, <g>
        {b.arbol !== 'ninguno' && b.arbol !== 'cactus' ? <Arbol x={-60} y={1980} s={1.8} copa={mezcla(b.copa, '#000000', 0.3)} tipo={b.arbol} /> : null}
        {p.bioma === 'nieve' ? <Particulas t={t} n={60} y0={-200} y1={2100} color="#fff" tam={7} velY={140} opacidad={0.9} /> : null}
        {p.bioma === 'desierto' ? <Particulas t={t} n={30} y0={1200} y1={1900} color="#ffe2a8" tam={4} velX={160} velY={0} opacidad={0.5} /> : null}
      </g>, 5],
    ]} />
  );
};

const Oceano = ({ t, p, cam, id }) => {
  const prof = p.profundidad || 'arrecife';
  const arriba = prof === 'abismo' ? '#02101f' : prof === 'superficie' ? '#3aa2e8' : '#1677b8';
  const abajo = prof === 'abismo' ? '#000307' : prof === 'superficie' ? '#0d4f8a' : '#083a66';
  const criaturas = lista(p.criaturas).length ? lista(p.criaturas) : prof === 'abismo' ? ['🦑', '🐙'] : ['🐠', '🐟', '🐡'];
  return (
    <Capas cam={cam} capas={[
      [0.05, <Cielo id={id} arriba={arriba} abajo={abajo} />],
      [0.2, <g>{prof !== 'abismo' ? <Rayos id={`r-${id}`} t={t} x={700} y={-200} angulo={18} n={7} color="#bfe9ff" opacidad={0.18} /> : null}
        <Particulas t={t} n={30} color="#bfe6ff" tam={5} velY={-40} opacidad={0.4} semilla={3} /></g>],
      [0.45, <g>{[0, 1, 2, 3, 4].map((i) => {
        const e = criaturas[i % criaturas.length];
        const x = ((t * (70 + i * 25) + i * 420) % 1800) - 350;
        return <Emoji key={i} e={e} x={x} y={620 + i * 190 + Math.sin(t * 2 + i) * 30} tam={190 - i * 22} sombra={false} opacidad={0.92} />;
      })}</g>, 1.5],
      [1, <g>
        <path d="M -1500 1550 Q -500 1450 300 1540 T 1400 1520 T 2580 1540 L 2580 4000 L -1500 4000 Z" fill={prof === 'abismo' ? '#0b1420' : '#d9c48f'} />
        {prof !== 'abismo' ? [120, 340, 760, 960].map((x, i) => (
          <g key={i}>{[0, 1, 2].map((k) => <path key={k} d={`M ${x + k * 22} 1560 q ${-30 + Math.sin(t * 2 + i + k) * 20} -120 ${10} -${200 + k * 40}`}
            stroke={['#ff6b8a', '#ffb35c', '#7b5cff', '#3fd28a'][i]} strokeWidth="18" strokeLinecap="round" fill="none" />)}</g>
        )) : null}
        {p.objeto ? <Emoji e={p.objeto} x={540} y={1100 + Math.sin(t * 1.5) * 25} tam={360} /> : null}
      </g>],
      [1.5, <Particulas t={t} n={18} color="#e6f7ff" tam={14} velY={-160} opacidad={0.5} semilla={8} />, 3],
    ]} />
  );
};

const LUGARES = {
  sala: { pared: '#f3e3d0', piso: '#b98a5e', muebles: ['🛋️', '🪴', '📺'] },
  cocina: { pared: '#e8f1f2', piso: '#c9c2b8', muebles: ['🍳', '🧁', '☕'] },
  dormitorio: { pared: '#dcd6f7', piso: '#a58a6e', muebles: ['🛏️', '🧸', '⏰'] },
  oficina: { pared: '#e4e9f0', piso: '#8d99ab', muebles: ['💻', '🗂️', '☕'] },
  laboratorio: { pared: '#dff3f1', piso: '#9fb3b8', muebles: ['🧪', '🔬', '⚗️'] },
  aula: { pared: '#f3efd9', piso: '#b08b62', muebles: ['📚', '✏️', '🌍'] },
  hospital: { pared: '#e6f4f8', piso: '#c6d3da', muebles: ['🩺', '💊', '🛏️'] },
};

const Interior = ({ t, p, cam, id, hijos }) => {
  const l = LUGARES[p.lugar] || LUGARES.sala;
  const h = hora(p.hora);
  const noche = p.hora === 'noche';
  const muebles = lista(p.objetos).length ? lista(p.objetos) : l.muebles;
  return (
    <Capas cam={cam} capas={[
      [0.4, <g>
        <rect x="-1500" y="-1500" width="4080" height="2950" fill={noche ? mezcla(l.pared, '#1b1640', 0.55) : l.pared} />
        <g>
          <rect x="620" y="420" width="360" height="460" rx="16" fill="#fff" />
          <rect x="640" y="440" width="320" height="420" rx="8" fill={h.arriba} />
          <rect x="640" y="700" width="320" height="160" fill={h.abajo} opacity="0.7" />
          {noche ? <circle cx="880" cy="520" r="34" fill="#f4f1d0" /> : <circle cx="880" cy="520" r="40" fill="#fff2a8" />}
          <rect x="795" y="440" width="10" height="420" fill="#fff" /><rect x="640" y="645" width="320" height="10" fill="#fff" />
        </g>
        <rect x="120" y="470" width="300" height="220" rx="10" fill="#fff" opacity="0.9" />
        <rect x="140" y="490" width="260" height="180" rx="6" fill={mezcla(l.pared, '#4f86ff', 0.35)} />
        <Emoji e={muebles[2] || '🖼️'} x={270} y={580} tam={110} sombra={false} />
      </g>],
      [1, <g>
        <path d="M -1500 1450 L 2580 1450 L 2580 4000 L -1500 4000 Z" fill={noche ? mezcla(l.piso, '#120f2a', 0.5) : l.piso} />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${540 + (i - 6) * 140} 1450 L ${540 + (i - 6) * 520} 2400`} stroke="#000" strokeOpacity="0.08" strokeWidth="6" />)}
        <rect x="-1500" y="1430" width="4080" height="30" fill="#000" opacity="0.08" />
        <Emoji e={muebles[0]} x={230} y={1380} tam={300} />
        <Emoji e={muebles[1] || '🪴'} x={900} y={1390} tam={220} />
        {noche ? <Resplandor id={`lamp-${id}`} x={900} y={1300} r={420} color="#ffd27a" opacidad={0.35} /> : null}
        {hijos}
      </g>],
      [1.6, <Particulas t={t} n={20} color={noche ? '#ffd27a' : '#ffffff'} tam={5} velY={-15} opacidad={0.35} semilla={11} />, 3],
    ]} />
  );
};

const Micro = ({ t, p, cam, id }) => {
  const tipo = p.tipo || 'celulas';
  const color = p.color || { celulas: '#ff6b8a', atomos: '#4f9dff', virus: '#4fd18b', bacterias: '#b07bff', adn: '#4f9dff', neuronas: '#ffb35c' }[tipo] || '#4f9dff';
  const fondo = mezcla(color, '#04060f', 0.82);
  const pieza = (x, y, r, k) => {
    if (tipo === 'atomos') return <g key={k}>
      <circle cx={x} cy={y} r={r * 0.35} fill={color} />
      {[0, 60, 120].map((a, i) => <g key={i}><ellipse cx={x} cy={y} rx={r} ry={r * 0.32} fill="none" stroke="#bfe0ff" strokeWidth="4" opacity="0.6" transform={`rotate(${a} ${x} ${y})`} />
        <circle cx={x + Math.cos(t * 3 + i * 2) * r} cy={y + Math.sin(t * 3 + i * 2) * r * 0.32} r={r * 0.09} fill="#fff" transform={`rotate(${a} ${x} ${y})`} /></g>)}
    </g>;
    if (tipo === 'virus') return <g key={k} transform={`rotate(${t * 20 + k * 40} ${x} ${y})`}>
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <g key={i}><line x1={x} y1={y} x2={x + Math.cos(a) * r * 1.35} y2={y + Math.sin(a) * r * 1.35} stroke={color} strokeWidth={r * 0.1} /><circle cx={x + Math.cos(a) * r * 1.35} cy={y + Math.sin(a) * r * 1.35} r={r * 0.14} fill={color} /></g>; })}
      <circle cx={x} cy={y} r={r} fill={color} /><circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.25} fill="#fff" opacity="0.25" />
    </g>;
    if (tipo === 'bacterias') return <g key={k} transform={`rotate(${k * 47 + Math.sin(t + k) * 10} ${x} ${y})`}>
      <rect x={x - r} y={y - r * 0.4} width={r * 2} height={r * 0.8} rx={r * 0.4} fill={color} />
      <rect x={x - r * 0.7} y={y - r * 0.2} width={r * 1.4} height={r * 0.3} rx={r * 0.15} fill="#fff" opacity="0.2" />
    </g>;
    if (tipo === 'neuronas') return <g key={k}>
      {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + k; return <path key={i} d={`M ${x} ${y} q ${Math.cos(a + 0.5) * r} ${Math.sin(a + 0.5) * r} ${Math.cos(a) * r * 2} ${Math.sin(a) * r * 2}`} stroke={color} strokeWidth="8" fill="none" opacity="0.8" />; })}
      <circle cx={x} cy={y} r={r * 0.45} fill={color} />
      <circle cx={x} cy={y} r={r * 0.45 * (1 + 0.4 * Math.abs(Math.sin(t * 3 + k)))} fill="none" stroke="#fff" strokeWidth="4" opacity="0.5" />
    </g>;
    const w = Math.sin(t * 2 + k) * 0.06;
    return <g key={k}>
      <ellipse cx={x} cy={y} rx={r * (1 + w)} ry={r * (1 - w)} fill={color} opacity="0.85" />
      <ellipse cx={x} cy={y} rx={r * (1 + w)} ry={r * (1 - w)} fill="none" stroke="#fff" strokeWidth="5" opacity="0.4" />
      <circle cx={x + r * 0.15} cy={y - r * 0.1} r={r * 0.35} fill={mezcla(color, '#2a0f3a', 0.5)} />
    </g>;
  };
  if (tipo === 'adn') {
    return (
      <Capas cam={cam} capas={[
        [0.1, <g><rect x="-1500" y="-1500" width="4080" height="4920" fill={fondo} /><Particulas t={t} n={40} color={color} tam={5} opacidad={0.3} /></g>],
        [1, <g>{Array.from({ length: 22 }, (_, i) => {
          const y = 420 + i * 60; const a = t * 2 + i * 0.45; const x1 = 540 + Math.sin(a) * 220; const x2 = 540 - Math.sin(a) * 220;
          const z = Math.cos(a);
          return <g key={i}><line x1={x1} y1={y} x2={x2} y2={y} stroke="#ffffff" strokeOpacity="0.35" strokeWidth="8" />
            <circle cx={x1} cy={y} r={20 + z * 6} fill={color} /><circle cx={x2} cy={y} r={20 - z * 6} fill="#ff6b8a" /></g>;
        })}</g>],
      ]} />
    );
  }
  return (
    <Capas cam={cam} capas={[
      [0.15, <g><rect x="-1500" y="-1500" width="4080" height="4920" fill={fondo} />
        {Array.from({ length: 8 }, (_, i) => pieza(azar(i) * 1080, 300 + azar(i + 3) * 1500, 60 + azar(i + 5) * 40, i))}</g>, 6, 0.35],
      [0.6, <g>{Array.from({ length: 5 }, (_, i) => pieza(80 + azar(i + 20) * 920, 500 + azar(i + 23) * 1100, 90 + azar(i + 25) * 50, i + 20))}</g>, 2],
      [1, pieza(540, 1000 + Math.sin(t) * 20, 210, 99)],
      [1.7, <g>{[0, 1].map((i) => pieza(i ? 1000 : 60, i ? 1700 : 500, 170, 40 + i))}</g>, 9],
    ]} />
  );
};

const Cuerpo = ({ t, p, cam, id }) => {
  const organos = { cerebro: ['🧠', 540, 560], corazon: ['❤️', 590, 930], pulmones: ['🫁', 540, 930], estomago: ['🫃', 540, 1120],
    ojos: ['👁️', 540, 600], huesos: ['🦴', 540, 1350], musculos: ['💪', 360, 950], piel: ['✋', 720, 1150], dientes: ['🦷', 540, 680], higado: ['🟤', 600, 1060] };
  const o = organos[p.organo] || organos.cerebro;
  const latido = 1 + 0.08 * Math.abs(Math.sin(t * (p.organo === 'corazon' ? 7 : 3)));
  const color = p.color || '#4f9dff';
  return (
    <Capas cam={cam} capas={[
      [0.1, <g><rect x="-1500" y="-1500" width="4080" height="4920" fill="#071226" />
        {Array.from({ length: 30 }, (_, i) => <line key={i} x1={-400 + i * 70} y1="-300" x2={-400 + i * 70} y2="2300" stroke={color} strokeOpacity="0.07" strokeWidth="3" />)}
        {Array.from({ length: 40 }, (_, i) => <line key={`h${i}`} x1="-400" y1={-300 + i * 70} x2="1500" y2={-300 + i * 70} stroke={color} strokeOpacity="0.07" strokeWidth="3" />)}</g>],
      [1, <g transform="translate(0 170) scale(0.92) translate(47 0)">
        <g fill={mezcla(color, '#071226', 0.7)} stroke={color} strokeWidth="6" strokeOpacity="0.8">
          <circle cx="540" cy="580" r="130" />
          <rect x="490" y="700" width="100" height="60" />
          <path d="M 380 760 Q 540 730 700 760 L 720 1240 Q 540 1290 360 1240 Z" />
          <rect x="250" y="780" width="100" height="480" rx="50" transform="rotate(8 300 780)" />
          <rect x="730" y="780" width="100" height="480" rx="50" transform="rotate(-8 780 780)" />
          <rect x="400" y="1230" width="115" height="560" rx="55" />
          <rect x="565" y="1230" width="115" height="560" rx="55" />
        </g>
        <line x1="200" x2="880" y1={600 + ((t * 300) % 1300)} y2={600 + ((t * 300) % 1300)} stroke={color} strokeWidth="6" opacity="0.6" />
        <Resplandor id={`org-${id}`} x={o[1]} y={o[2]} r={260} color={p.alerta ? '#ff4d4d' : color} opacidad={0.7} />
        <Emoji e={o[0]} x={o[1]} y={o[2]} tam={200} escala={latido} />
      </g>],
      [1.5, <Particulas t={t} n={20} color={color} tam={4} opacidad={0.5} />],
    ]} />
  );
};

// ---------------------------------------------------------------------------
// Objetos e infografías
// ---------------------------------------------------------------------------

const Escenario = ({ t, id, color = '#4f86ff', fondo, cam, hijos, rayos = true, pedestal = false }) => {
  const base = fondo || mezcla(color, '#05070f', 0.78);
  return (
    <Capas cam={cam} capas={[
      [0.1, <g><rect x="-1500" y="-1500" width="4080" height="4920" fill={base} />
        <Resplandor id={`fondo-${id}`} x={540} y={980} r={900} color={color} opacidad={0.45} />
        {rayos ? <g transform={`rotate(${t * 6} 540 980)`} opacity="0.12">{Array.from({ length: 16 }, (_, i) => (
          <path key={i} d={`M 540 980 L ${540 + Math.cos(i / 16 * Math.PI * 2) * 2200} ${980 + Math.sin(i / 16 * Math.PI * 2) * 2200} L ${540 + Math.cos((i + 0.5) / 16 * Math.PI * 2) * 2200} ${980 + Math.sin((i + 0.5) / 16 * Math.PI * 2) * 2200} Z`} fill="#fff" />
        ))}</g> : null}</g>],
      [0.4, <Particulas t={t} n={26} color="#ffffff" tam={6} velY={-30} opacidad={0.35} semilla={4} />, 3],
      [1, <g>{pedestal ? <ellipse cx="540" cy="1430" rx="420" ry="70" fill={mezcla(color, '#000', 0.5)} opacity="0.6" /> : null}{hijos}</g>],
      [1.6, <Particulas t={t} n={8} color={color} tam={22} velY={-50} opacidad={0.35} semilla={6} />, 8],
    ]} />
  );
};

const Objeto = ({ t, d, p, cam, id }) => {
  const a = p.accion || 'flotar';
  let y = 980; let rot = 0; let esc = pop(t, 0.05, 0.5); let op = 1;
  if (a === 'flotar') y += Math.sin(t * 2) * 30;
  if (a === 'girar') rot = t * 120;
  if (a === 'latir') esc *= 1 + 0.1 * Math.abs(Math.sin(t * 6));
  if (a === 'caer') y = clave(t, [[0, -300], [0.7, 980]]) + (t > 0.7 ? Math.sin((t - 0.7) * 20) * 20 * Math.exp(-(t - 0.7) * 5) : 0);
  if (a === 'zoom') esc *= clave(t, [[0, 0.6], [d, 1.4]]);
  if (a === 'temblar') rot = Math.sin(t * 40) * 6;
  if (a === 'explotar') { esc *= t < d * 0.55 ? 1 + t * 0.15 : 0; }
  if (a === 'desaparecer') op = 1 - prog(t, d * 0.5, d);
  const boom = a === 'explotar' && t >= d * 0.55;
  return (
    <Escenario t={t} id={id} color={p.color || '#4f86ff'} cam={cam} pedestal hijos={<g>
      {p.brillo !== false ? <Resplandor id={`obj-${id}`} x={540} y={y} r={380} color={p.color || '#ffffff'} opacidad={0.4} /> : null}
      <Sombra x={540} y={1420} ancho={340 * Math.max(0.3, esc)} alto={50} />
      {!boom ? <Emoji e={p.emoji || '❓'} x={540} y={y} tam={num(p.tam, 520)} rot={rot} escala={esc} opacidad={op} /> : null}
      {boom ? Array.from({ length: 10 }, (_, i) => {
        const k = (t - d * 0.55) * 900; const ang = i / 10 * Math.PI * 2;
        return <Emoji key={i} e={p.fragmento || '💥'} x={540 + Math.cos(ang) * k} y={980 + Math.sin(ang) * k} tam={140} rot={k} />;
      }) : null}
      {p.tachado ? <g opacity={pop(t, 0.4)}><line x1="250" y1="700" x2="830" y2="1260" stroke="#ff3b3b" strokeWidth="44" strokeLinecap="round" />
        <circle cx="540" cy="980" r="360" fill="none" stroke="#ff3b3b" strokeWidth="44" /></g> : null}
      {p.check ? <Emoji e="✅" x={800} y={1220} tam={190} escala={pop(t, 0.5)} /> : null}
    </g>} />
  );
};

const Objetos = ({ t, d, p, cam, id }) => {
  const es = lista(p.emojis).length ? lista(p.emojis) : ['⭐', '💡', '🔥'];
  const modo = p.disposicion || 'orbita';
  return (
    <Escenario t={t} id={id} color={p.color || '#7b5cff'} cam={cam} pedestal={modo !== 'lluvia'} hijos={<g>
      {p.centro ? <Emoji e={p.centro} x={540} y={980} tam={360} escala={pop(t, 0)} /> : null}
      {es.map((e, i) => {
        const n = es.length; let x = 540; let y = 980; let s = pop(t, 0.12 * i);
        if (modo === 'orbita') { const a = t * 1.2 + (i / n) * Math.PI * 2; x = 540 + Math.cos(a) * 340; y = 980 + Math.sin(a) * 340 * 0.55; }
        if (modo === 'fila') { x = 540 + (i - (n - 1) / 2) * Math.min(300, 960 / n); y = 980 + Math.sin(t * 2 + i) * 14; }
        if (modo === 'cuadricula') { const c = Math.ceil(Math.sqrt(n)); x = 540 + ((i % c) - (c - 1) / 2) * 300; y = 980 + (Math.floor(i / c) - (Math.ceil(n / c) - 1) / 2) * 300; }
        if (modo === 'lluvia') { x = 100 + azar(i) * 880; y = ((t * 600 + azar(i + 5) * 2000) % 2100) - 100; s = 1; }
        if (modo === 'explosion') { const a = (i / n) * Math.PI * 2; const k = clave(t, [[0, 0], [0.6, 380]]); x = 540 + Math.cos(a) * k; y = 980 + Math.sin(a) * k; }
        if (modo === 'enjambre') { x = 540 + Math.sin(t * 1.7 + i * 2.1) * 340; y = 980 + Math.cos(t * 1.3 + i * 1.3) * 380; }
        return <Emoji key={i} e={e} x={x} y={y} tam={modo === 'lluvia' ? 150 : 210} escala={s} rot={modo === 'lluvia' ? t * 90 + i * 40 : 0} />;
      })}
    </g>} />
  );
};

const Dato = ({ t, d, p, cam, id }) => {
  const valor = num(p.valor, 100);
  const sube = clave(t, [[0.1, 0], [Math.min(d * 0.7, 1.6), valor]]);
  const texto = (p.prefijo || '') + (Number.isInteger(valor) ? miles(sube) : sube.toFixed(1).replace('.', ',')) + (p.sufijo || '');
  const color = p.color || '#ffd23f';
  const largo = texto.length;
  return (
    <Escenario t={t} id={id} color={p.color || '#ff8a3d'} cam={cam} hijos={<g>
      {p.emoji ? <Emoji e={p.emoji} x={540} y={760 + Math.sin(t * 2) * 15} tam={260} escala={pop(t, 0)} /> : null}
      <circle cx="540" cy="1060" r="330" fill="none" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="26" />
      <circle cx="540" cy="1060" r="330" fill="none" stroke={color} strokeWidth="26" strokeLinecap="round"
        strokeDasharray={`${2 * Math.PI * 330 * prog(t, 0.1, Math.min(d * 0.7, 1.6))} 9999`} transform="rotate(-90 540 1060)" />
      <T x={540} y={1110} fontSize={Math.min(190, 1500 / Math.max(4, largo))} fill="#fff" style={{ filter: `drop-shadow(0 0 24px ${color})` }}>{texto}</T>
      {p.etiqueta ? <T x={540} y={1210} fontSize={50} fill={color}>{String(p.etiqueta).slice(0, 28)}</T> : null}
    </g>} />
  );
};

const Comparacion = ({ t, d, p, cam, id }) => {
  const a = p.a || {}; const b = p.b || {};
  const va = num(a.valor, 1); const vb = num(b.valor, 2); const mx = Math.max(va, vb, 1e-9);
  const crece = prog(t, 0.3, Math.min(d * 0.7, 1.8));
  const lado = (o, x, v, color, i) => (
    <g>
      <rect x={x - 230} y="560" width="460" height="1000" rx="40" fill={color} opacity="0.16" />
      <Emoji e={o.emoji || (i ? '🅱️' : '🅰️')} x={x} y={760} tam={230} escala={pop(t, 0.1 + i * 0.2)} />
      <T x={x} y={960} fontSize={54} fill="#fff">{String(o.etiqueta || '').slice(0, 14)}</T>
      <rect x={x - 70} y={1500 - 420 * (v / mx) * crece} width="140" height={420 * (v / mx) * crece} rx="20" fill={color} />
      {o.texto_valor || p.unidad ? <T x={x} y={1480 - 420 * (v / mx) * crece - 20} fontSize={48} fill="#fff" opacity={crece}>{o.texto_valor || `${miles(v * crece)} ${p.unidad || ''}`}</T> : null}
    </g>
  );
  return (
    <Escenario t={t} id={id} color="#4f86ff" cam={cam} rayos={false} hijos={<g>
      {lado(a, 290, va, a.color || '#4f9dff', 0)}
      {lado(b, 790, vb, b.color || '#ff5a6e', 1)}
      <g transform={`translate(540 1020) scale(${pop(t, 0.45)})`}>
        <circle r="78" fill="#ffd23f" /><T x={0} y={20} fontSize={60} fill="#1b0f0a">VS</T>
      </g>
    </g>} />
  );
};

const Grafico = ({ t, d, p, cam, id }) => {
  const valores = lista(p.valores).map((v) => num(v, 0));
  const vals = valores.length ? valores : [2, 4, 7, 12];
  const etiquetas = lista(p.etiquetas);
  const mx = Math.max(...vals, 1e-9);
  const k = prog(t, 0.2, Math.min(d * 0.8, 2.2));
  const n = vals.length; const x0 = 170; const ancho = 740; const base = 1450; const alto = 700;
  const color = p.color || '#3fd28a';
  const pts = vals.map((v, i) => [x0 + (n === 1 ? ancho / 2 : (i / (n - 1)) * ancho), base - (v / mx) * alto]);
  return (
    <Escenario t={t} id={id} color={color} cam={cam} rayos={false} hijos={<g>
      <rect x="110" y="620" width="860" height="900" rx="36" fill="#000" opacity="0.25" />
      {[0, 1, 2, 3].map((i) => <line key={i} x1={x0 - 20} x2={x0 + ancho + 20} y1={base - i * alto / 3} y2={base - i * alto / 3} stroke="#fff" strokeOpacity="0.15" strokeWidth="4" />)}
      {p.tipo === 'linea' || p.tipo === 'subida' || p.tipo === 'bajada' ? <g>
        <path d={`M ${pts.map((q) => q.join(' ')).join(' L ')}`} fill="none" stroke={color} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round"
          strokeDasharray={`${3000 * k} 4000`} />
        {pts.map((q, i) => (i / Math.max(1, n - 1) <= k + 0.01 ? <circle key={i} cx={q[0]} cy={q[1]} r="18" fill="#fff" /> : null))}
      </g> : vals.map((v, i) => {
        const w = ancho / n * 0.6; const x = x0 + (i + 0.2) * (ancho / n);
        const h = (v / mx) * alto * clave(k, [[i / n * 0.6, 0], [i / n * 0.6 + 0.4, 1]]);
        return <g key={i}><rect x={x} y={base - h} width={w} height={h} rx="14" fill={i === n - 1 ? (p.destacar_color || '#ffd23f') : color} />
          {etiquetas[i] ? <T x={x + w / 2} y={base + 55} fontSize={36} fill="#fff">{String(etiquetas[i]).slice(0, 10)}</T> : null}</g>;
      })}
      {p.titulo ? <T x={540} y={700} fontSize={50} fill="#fff">{String(p.titulo).slice(0, 26)}</T> : null}
      {p.tipo === 'subida' ? <Emoji e="📈" x={880} y={680} tam={120} /> : p.tipo === 'bajada' ? <Emoji e="📉" x={880} y={680} tam={120} /> : null}
    </g>} />
  );
};

const Lista = ({ t, d, p, cam, id }) => {
  const items = lista(p.items).slice(0, 5);
  const marca = p.marca || 'check';
  const paso = Math.max(0.3, Math.min(0.9, (d - 0.4) / Math.max(1, items.length)));
  return (
    <Escenario t={t} id={id} color={p.color || '#4f86ff'} cam={cam} rayos={false} hijos={<g>
      {p.titulo ? <T x={540} y={660} fontSize={60} fill="#fff">{String(p.titulo).slice(0, 24)}</T> : null}
      {items.map((it, i) => {
        const o = typeof it === 'string' ? { texto: it } : it;
        const e = pop(t, 0.15 + i * paso, 0.4);
        const y = 800 + i * 170;
        return <g key={i} opacity={Math.min(1, e)} transform={`translate(${(1 - Math.min(1, e)) * 200} 0)`}>
          <rect x="110" y={y - 70} width="860" height="140" rx="30" fill="#fff" opacity="0.12" />
          <Emoji e={o.emoji || '•'} x={200} y={y} tam={90} sombra={false} />
          <T x={270} y={y + 18} fontSize={50} fill="#fff" textAnchor="start">{String(o.texto || '').slice(0, 22)}</T>
          <Emoji e={marca === 'x' ? '❌' : marca === 'numero' ? ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'][i] : '✅'} x={900} y={y} tam={80} sombra={false} escala={pop(t, 0.35 + i * paso)} />
        </g>;
      })}
    </g>} />
  );
};

const Pantalla = ({ t, d, p, cam, id }) => {
  const tipo = p.tipo || 'bateria';
  const nivel = clave(t, [[0.2, num(p.desde, 20)], [Math.max(0.5, d * 0.8), num(p.hasta, 100)]]);
  const colorNivel = nivel < 20 ? '#ff4d4d' : nivel < 50 ? '#ffb020' : '#3fd28a';
  const caliente = p.calor ? clave(t, [[0, 0], [d, 1]]) : 0;
  const mensajes = lista(p.mensajes).slice(0, 4);
  return (
    <Escenario t={t} id={id} color={caliente > 0.3 ? '#ff5a2a' : p.color || '#4f86ff'} cam={cam} rayos={false} hijos={<g>
      <g transform={`translate(${Math.sin(t * 40) * 4 * caliente} 0)`}>
        <rect x="290" y="480" width="500" height="1000" rx="70" fill="#14161d" />
        <rect x="312" y="502" width="456" height="956" rx="54" fill={tipo === 'bateria' ? '#0b0d12' : '#f1f4fa'} />
        <rect x="480" y="520" width="120" height="26" rx="13" fill="#14161d" />
        {tipo === 'bateria' ? <g>
          <rect x="400" y="760" width="280" height="480" rx="40" fill="none" stroke="#fff" strokeWidth="16" />
          <rect x="490" y="730" width="100" height="36" rx="10" fill="#fff" />
          <rect x="420" y={1220 - 440 * nivel / 100} width="240" height={440 * nivel / 100} rx="24" fill={colorNivel} />
          {p.cargando !== false ? <Emoji e="⚡" x={540} y={1000} tam={170} escala={1 + 0.08 * Math.sin(t * 6)} sombra={false} /> : null}
          <T x={540} y={1360} fontSize={80} fill="#fff">{`${Math.round(nivel)}%`}</T>
        </g> : tipo === 'notificaciones' || tipo === 'chat' ? <g>
          {(mensajes.length ? mensajes : ['Nuevo mensaje', '¿Viste esto?', '¡Increíble!']).map((m, i) => {
            const o = typeof m === 'string' ? { texto: m } : m;
            const e = pop(t, 0.2 + i * 0.45, 0.35);
            const der = tipo === 'chat' && i % 2 === 1;
            return <g key={i} transform={`translate(0 ${(1 - Math.min(1, e)) * 60})`} opacity={Math.min(1, e)}>
              <rect x={der ? 420 : 335} y={620 + i * 170} width="330" height="130" rx="30" fill={der ? '#4f86ff' : '#ffffff'} stroke="#dfe4ee" strokeWidth="3" />
              <Emoji e={o.emoji || (tipo === 'chat' ? '💬' : '🔔')} x={der ? 470 : 385} y={685 + i * 170} tam={56} sombra={false} />
              <T x={der ? 510 : 425} y={700 + i * 170} fontSize={32} fill={der ? '#fff' : '#1b2233'} textAnchor="start">{String(o.texto || '').slice(0, 13)}</T>
            </g>;
          })}
        </g> : <g>
          <Emoji e={p.emoji || '📱'} x={540} y={900} tam={280} sombra={false} escala={pop(t, 0.1)} />
          {p.texto_pantalla ? <T x={540} y={1180} fontSize={50} fill="#1b2233">{String(p.texto_pantalla).slice(0, 14)}</T> : null}
        </g>}
      </g>
      {caliente > 0.2 ? <g>
        <Resplandor id={`calor-${id}`} x={540} y={980} r={520} color="#ff5a2a" opacidad={0.5 * caliente} />
        <Emoji e="🔥" x={830} y={560} tam={150} escala={caliente} />
        <Emoji e="🌡️" x={240} y={620} tam={140} escala={caliente} />
      </g> : null}
      {p.enchufe ? <g><path d="M 540 1480 C 540 1650 300 1600 260 1800" stroke="#e6e9f0" strokeWidth="22" fill="none" /><Emoji e="🔌" x={250} y={1800} tam={140} /></g> : null}
    </g>} />
  );
};

const Linea = ({ t, d, p, cam, id }) => {
  const eventos = lista(p.eventos).slice(0, 5);
  const ev = eventos.length ? eventos : [{ etiqueta: 'Antes', emoji: '🦖' }, { etiqueta: 'Hoy', emoji: '🏙️' }];
  const n = ev.length;
  const avance = clave(t, [[0.2, 0], [Math.max(0.6, d - 0.3), n - 1]]);
  return (
    <Capas cam={{ ...cam, x: cam.x + avance * 520 }} capas={[
      [0.15, <g><rect x="-1500" y="-1500" width="6000" height="4920" fill="#0f1730" /><Estrellas t={t} n={60} y1={2000} /></g>],
      [1, <g>
        <line x1="-200" x2={540 + (n - 1) * 520 + 700} y1="1100" y2="1100" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="14" />
        <line x1="-200" x2={540 + avance * 520} y1="1100" y2="1100" stroke={p.color || '#ffd23f'} strokeWidth="14" />
        {ev.map((o, i) => {
          const x = 540 + i * 520; const cerca = 1 - lim(Math.abs(avance - i));
          return <g key={i}>
            <circle cx={x} cy="1100" r={26 + cerca * 14} fill={cerca > 0.5 ? (p.color || '#ffd23f') : '#fff'} />
            <Emoji e={o.emoji || '📅'} x={x} y={830} tam={150 + cerca * 110} />
            <T x={x} y={1230} fontSize={56 + cerca * 20} fill="#fff">{String(o.etiqueta || '').slice(0, 14)}</T>
          </g>;
        })}
      </g>],
    ]} />
  );
};

const Alerta = ({ t, d, p, cam, id }) => {
  const pulso = 0.5 + 0.5 * Math.sin(t * 8);
  return (
    <Capas cam={cam} capas={[
      [0.1, <g><rect x="-1500" y="-1500" width="4080" height="4920" fill="#2a0508" />
        {Array.from({ length: 24 }, (_, i) => <rect key={i} x={-1500 + i * 180 + ((t * 120) % 180)} y="-1500" width="80" height="4920" fill="#ffcc00" opacity="0.06" transform="rotate(25 540 960)" />)}
        <Resplandor id={`al-${id}`} x={540} y={980} r={900} color="#ff2a2a" opacidad={0.35 + 0.3 * pulso} /></g>],
      [1, <g>
        <Emoji e={p.emoji || '⚠️'} x={540} y={950} tam={460} escala={pop(t, 0) * (1 + 0.05 * pulso)} />
        {p.texto_alerta ? <g transform={`translate(540 1330) scale(${pop(t, 0.3)})`}>
          <rect x={-470} y={-70} width="940" height="140" rx="70" fill="#ff2a2a" />
          <T x={0} y={20} fontSize={Math.min(66, 1500 / Math.max(12, String(p.texto_alerta).length))} fill="#fff">{String(p.texto_alerta).slice(0, 30)}</T>
        </g> : null}
      </g>],
    ]} />
  );
};

const Pregunta = ({ t, d, p, cam, id }) => {
  const palabras = String(p.texto || '¿Sabías esto?').split(/\s+/).slice(0, 14);
  const total = palabras.join(' ').length;
  const ancho = total > 40 ? 17 : total > 24 ? 15 : 12;
  const tam = total > 40 ? 84 : total > 24 ? 96 : 116;
  const lineas = [[]]; let largo = 0;
  palabras.forEach((w) => { if (largo + w.length > ancho && lineas[lineas.length - 1].length) { lineas.push([]); largo = 0; } lineas[lineas.length - 1].push(w); largo += w.length + 1; });
  let k = 0;
  return (
    <Escenario t={t} id={id} color={p.color || '#7b5cff'} cam={cam} hijos={<g>
      {p.emoji ? <Emoji e={p.emoji} x={540} y={1060 - (lineas.length / 2) * tam * 1.15 - 170 + Math.sin(t * 2) * 15} tam={230} escala={pop(t, 0)} /> : null}
      {lineas.map((ln, li) => (
        <T key={li} x={540} y={1060 + (li - (lineas.length - 1) / 2) * tam * 1.15} fontSize={tam} fill="#fff" stroke="#000" strokeWidth="6" paintOrder="stroke">
          {ln.map((w) => { const e = Math.min(1, pop(t, 0.1 + 0.12 * k++, 0.3)); return <tspan key={k} opacity={e} fill={/[?¿!¡]/.test(w) ? '#ffd23f' : '#fff'}>{w + ' '}</tspan>; })}
        </T>
      ))}
    </g>} />
  );
};

const PersonajeEscena = ({ t, d, p, cam, id, pj }) => {
  const persona = <g>
    <Personaje t={t} x={p.objeto ? 470 : 540} y={1650} s={1.05} expresion={p.expresion || 'feliz'} accion={p.accion || 'hablar'} colores={pj} objeto={p.objeto || ''} mira={num(p.mira, 0)} />
    {p.globo ? <g transform={`translate(800 760) scale(${pop(t, 0.3)})`}>
      <ellipse rx="190" ry="130" fill="#fff" /><path d="M -80 100 L -150 200 L -20 120 Z" fill="#fff" />
      <Emoji e={p.globo} x={0} y={0} tam={150} sombra={false} />
    </g> : null}
  </g>;
  const lugar = p.lugar || 'sala';
  if (LUGARES[lugar]) return <Interior t={t} p={{ ...p, lugar }} cam={cam} id={id} hijos={persona} />;
  const fondo = lugar === 'ciudad' ? <Ciudad t={t} p={{ hora: p.hora }} cam={cam} id={id} /> : <Naturaleza t={t} p={{ bioma: lugar, hora: p.hora }} cam={cam} id={id} />;
  return <g>{fondo}<Parallax camX={cam.x} camY={cam.y} zoom={cam.zoom} capas={[{ prof: 1.05, contenido: persona }]} /></g>;
};

const Cierre = ({ t, d, p, cam, id }) => (
  <Escenario t={t} id={id} color={p.color || '#ff3b5c'} cam={cam} hijos={<g>
    <Emoji e={p.emoji || '🔔'} x={540} y={820 + Math.sin(t * 3) * 20} tam={300} escala={pop(t, 0)} rot={Math.sin(t * 10) * 8} />
  </g>} />
);

export const ESCENAS = {
  espacio: Espacio, ciudad: Ciudad, naturaleza: Naturaleza, oceano: Oceano, interior: Interior, micro: Micro, cuerpo: Cuerpo,
  objeto: Objeto, objetos: Objetos, dato: Dato, comparacion: Comparacion, grafico: Grafico, lista: Lista, pantalla: Pantalla,
  linea_tiempo: Linea, alerta: Alerta, pregunta: Pregunta, personaje: PersonajeEscena, cierre: Cierre,
};
