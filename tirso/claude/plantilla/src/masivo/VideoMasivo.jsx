// Video del modo masivo: dibuja src/plan.json (lo escribe el programa con el plan del director)
// plano por plano con la biblioteca de escenas, cámara, transiciones, efectos, textos y sonidos.
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Lienzo } from '../Capa';
import { Particulas, Rayos, Niebla, Resplandor, Vineta, temblor } from '../Cine';
import { BotonSeguir, Fuentes, FUENTE } from '../Paneles';
import { Subtitulos } from '../Subs';
import { lim, pop, suave } from '../util';
import plan from '../plan.json';
import { ESCENAS } from './Escenas';
import { FuenteEmoji } from './Emoji';

const TRANSICION = 0.4;
const SONIDOS = { whoosh: 0.35, pop: 0.45, ding: 0.4, boom: 0.55, clic: 0.5, tic: 0.35, temblor: 0.5, alerta: 0.25, viento: 0.3, rugido: 0.4 };

const CAMARAS = {
  fijo: (u) => ({ x: 0, y: 0, zoom: 1 + 0.05 * u }),
  dolly_in: (u) => ({ x: 0, y: 0, zoom: 1 + 0.24 * u }),
  dolly_out: (u) => ({ x: 0, y: 0, zoom: 1.26 - 0.24 * u }),
  paneo_der: (u) => ({ x: -170 + 340 * u, y: 0, zoom: 1.08 }),
  paneo_izq: (u) => ({ x: 170 - 340 * u, y: 0, zoom: 1.08 }),
  grua_arriba: (u) => ({ x: 0, y: 220 - 400 * u, zoom: 1.1 }),
  grua_abajo: (u) => ({ x: 0, y: -180 + 400 * u, zoom: 1.1 }),
  orbita: (u) => ({ x: -230 + 460 * u, y: Math.sin(u * Math.PI) * -60, zoom: 1.12 + 0.06 * Math.sin(u * Math.PI) }),
  empuje: (u) => ({ x: 0, y: 0, zoom: 1 + 0.5 * u * u }),
  temblor: (u) => ({ x: 0, y: 0, zoom: 1.08 }),
};

const camara = (pl, t) => {
  const d = Math.max(0.3, pl.fin - pl.ini);
  const u = suave(lim(t / d));
  const c = (CAMARAS[pl.camara] || CAMARAS.fijo)(u);
  if (pl.camara === 'temblor' || (pl.efectos || []).includes('temblor')) {
    const [dx, dy] = temblor(t, 0, 22, Math.min(d, 1));
    return { ...c, x: c.x + dx, y: c.y + dy };
  }
  return c;
};

const Efectos = ({ efectos = [], t, id }) => (
  <g>
    {efectos.includes('rayos') ? <Rayos id={`ef-${id}`} t={t} x={860} y={-120} angulo={22} n={7} opacidad={0.2} /> : null}
    {efectos.includes('niebla') ? <Niebla id={`ef-${id}`} t={t} y={1380} alto={600} opacidad={0.4} /> : null}
    {efectos.includes('particulas') ? <Particulas t={t} n={36} color="#ffffff" tam={6} velY={-35} opacidad={0.5} brillo semilla={2} /> : null}
    {efectos.includes('polvo') ? <Particulas t={t} n={40} color="#e9d8b8" tam={4} velX={60} velY={-10} opacidad={0.45} semilla={3} /> : null}
    {efectos.includes('chispas') || efectos.includes('brasas') ? <Particulas t={t} n={34} color="#ffb35c" tam={7} velY={-160} opacidad={0.85} brillo semilla={4} /> : null}
    {efectos.includes('nieve') ? <Particulas t={t} n={70} y0={-100} y1={2000} color="#ffffff" tam={8} velY={170} velX={25} opacidad={0.9} semilla={5} /> : null}
    {efectos.includes('lluvia') ? <Particulas t={t} n={90} y0={-100} y1={2000} color="#cfe0ff" tam={3} velY={1400} velX={-180} opacidad={0.55} semilla={6} /> : null}
    {efectos.includes('burbujas') ? <Particulas t={t} n={26} color="#d9f2ff" tam={14} velY={-170} opacidad={0.45} semilla={7} /> : null}
    {efectos.includes('confeti') ? Array.from({ length: 40 }, (_, i) => {
      const x = (i * 97 + t * 30) % 1080; const y = ((t * (300 + (i % 5) * 60) + i * 131) % 2100) - 100;
      return <rect key={i} x={x} y={y} width="18" height="30" fill={['#ff3b5c', '#ffd23f', '#3fd28a', '#4f86ff', '#b07bff'][i % 5]} transform={`rotate(${t * 300 + i * 40} ${x + 9} ${y + 15})`} />;
    }) : null}
    {efectos.includes('brillo') ? <Resplandor id={`brillo-${id}`} x={540} y={980} r={520} color="#ffffff" opacidad={0.25} /> : null}
    {efectos.includes('humo') ? <Particulas t={t} n={18} y0={900} y1={1900} color="#7d7d86" tam={70} velY={-60} opacidad={0.18} semilla={8} /> : null}
    <Vineta id={`v-${id}`} fuerza={0.5} />
  </g>
);

const TextoPlano = ({ texto, pos = 'abajo', t, color }) => {
  if (!texto) return null;
  const e = pop(t, 0.12, 0.4);
  if (e <= 0) return null;
  const top = pos === 'arriba' ? 560 : pos === 'centro' ? 900 : 1500;
  const largo = String(texto).length;
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top, display: 'flex', justifyContent: 'center',
      transform: `scale(${e})`, transformOrigin: '50% 50%' }}>
      <div style={{ fontFamily: FUENTE, fontWeight: 700, fontSize: largo > 22 ? 64 : 84, lineHeight: 1.1, color: '#fff', textAlign: 'center',
        padding: '18px 38px', borderRadius: 34, background: color || 'rgba(10,14,30,0.72)', boxShadow: '0 18px 50px rgba(0,0,0,0.45)',
        border: '4px solid rgba(255,255,255,0.18)', maxWidth: 960 }}>{texto}</div>
    </div>
  );
};

const Plano = ({ pl, t, pj }) => {
  const Escena = ESCENAS[pl.escena] || ESCENAS.pregunta;
  const cam = camara(pl, t);
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Lienzo>
        <Escena t={t} d={pl.fin - pl.ini} p={pl.p || {}} cam={cam} id={pl.id} pj={pj} />
        <Efectos efectos={pl.efectos || []} t={t} id={pl.id} />
      </Lienzo>
      <TextoPlano texto={pl.texto} pos={pl.texto_pos} t={t} color={pl.texto_color} />
    </AbsoluteFill>
  );
};

const estiloEntrada = (tipo, u) => {
  const e = suave(u);
  if (tipo === 'zoom') return { transform: `scale(${1.35 - 0.35 * e})`, opacity: e };
  if (tipo === 'barrido') return { transform: `translateX(${(1 - e) * 1080}px)`, filter: `blur(${(1 - e) * 14}px)` };
  if (tipo === 'giro') return { transform: `rotate(${(1 - e) * 14}deg) scale(${1.25 - 0.25 * e})`, opacity: e };
  if (tipo === 'fundido') return { opacity: e };
  return {};
};
const estiloSalida = (tipo, u) => {
  const e = suave(u);
  if (tipo === 'zoom') return { transform: `scale(${1 + 0.8 * e})`, opacity: 1 - e };
  if (tipo === 'barrido') return { transform: `translateX(${-e * 1080}px)`, filter: `blur(${e * 14}px)` };
  if (tipo === 'giro') return { transform: `rotate(${-e * 10}deg) scale(${1 + 0.3 * e})`, opacity: 1 - e };
  return {};
};

export const VideoMasivo = ({ sinSubs = false }) => {
  const t = useCurrentFrame() / 30;
  const planos = plan.planos || [];
  let i = planos.findIndex((pl) => t >= pl.ini && t < pl.fin);
  if (i < 0) i = t < (planos[0] ? planos[0].ini : 0) ? 0 : planos.length - 1;
  const pl = planos[i];
  const ant = planos[i - 1];
  const tl = t - pl.ini;
  const tr = pl.transicion || 'corte';
  const enTransicion = ant && tr !== 'corte' && tr !== 'destello' && tl < TRANSICION;
  const u = lim(tl / TRANSICION);
  return (
    <AbsoluteFill style={{ background: '#05070f' }}>
      <Fuentes />
      <FuenteEmoji />
      {enTransicion ? <AbsoluteFill style={{ ...estiloSalida(tr, u) }}><Plano pl={ant} t={t - ant.ini} pj={plan.personaje} /></AbsoluteFill> : null}
      <AbsoluteFill style={enTransicion ? estiloEntrada(tr, u) : {}}><Plano pl={pl} t={tl} pj={plan.personaje} /></AbsoluteFill>
      {(tr === 'destello' || (pl.efectos || []).includes('destello')) && tl < 0.35 ? <AbsoluteFill style={{ background: '#fff', opacity: 1 - tl / 0.35 }} /> : null}
      {plan.cierre_seguir ? <BotonSeguir t={t} desde={plan.cierre_seguir} toque={plan.cierre_seguir + 0.8} /> : null}
      <Img src={staticFile('grano.png')} style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, opacity: 0.05, mixBlendMode: 'overlay' }} />
      {sinSubs ? null : <Subtitulos t={t} />}
      {sinSubs ? null : <Audio src={staticFile('voz.mp3')} />}
      {sinSubs ? null : planos.flatMap((p, k) => {
        const lista = [...(p.sonidos || [])];
        if (k > 0 && ['zoom', 'barrido', 'giro'].includes(p.transicion) && !lista.includes('whoosh')) lista.push('whoosh');
        return lista.filter((n) => SONIDOS[n]).slice(0, 2).map((n, j) => (
          <Sequence key={`${k}-${n}`} from={Math.max(0, Math.round((p.ini - (n === 'whoosh' ? 0.15 : 0) + j * 0.05) * 30))} durationInFrames={90}>
            <Audio src={staticFile(`${n}.mp3`)} volume={SONIDOS[n]} />
          </Sequence>
        ));
      })}
    </AbsoluteFill>
  );
};

// Miniatura: el plano elegido (el programa la dibuja en plan.miniatura.segundo) con el texto grande arriba.
export const MiniaturaMasiva = () => {
  const m = plan.miniatura || {};
  return (
    <AbsoluteFill>
      <VideoMasivo sinSubs />
      {m.texto ? <div style={{ position: 'absolute', top: 230, left: 50, right: 50, textAlign: 'center', fontFamily: FUENTE, fontWeight: 700,
        fontSize: String(m.texto).length > 16 ? 110 : 140, lineHeight: 1.05, color: '#fff', WebkitTextStroke: '10px #000', paintOrder: 'stroke fill',
        textShadow: '0 10px 40px rgba(0,0,0,0.7)' }}>{String(m.texto).toUpperCase()}</div> : null}
    </AbsoluteFill>
  );
};
