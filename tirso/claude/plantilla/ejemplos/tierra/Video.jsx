import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Capa } from './Capa';
import { BotonSeguir, Fuentes, FUENTE } from './Paneles';
import { Subtitulos } from './Subs';
import { Ciudad } from './Ciudad';
import { DiaAnio, Espacio, Oceanos, Quieta } from './Planeta';
import { Sofa, Telefono } from './Cierre';
import { clave, lim, miles, pop, prog } from './util';

// Velocímetro doble: SUELO y TÚ (el hilo de la historia).
const Velocimetro = ({ t }) => {
  const e = clave(t, [[5.75, 0], [6.2, 1], [24.1, 1], [24.5, 0]]);
  if (e <= 0) return null;
  const sube = clave(t, [[6.0, 0], [8.1, 1670]]);
  const suelo = t < 9.66 ? sube : clave(t, [[9.66, 1670], [10.0, 0]]);
  const tu = sube;
  const caja = (x, nombre, v, color, alerta) => (
    <div style={{ position: 'absolute', left: x, top: 0, width: 440, height: 190, borderRadius: 30, background: 'rgba(8,12,26,0.88)',
      border: `4px solid ${alerta ? '#e9364f' : color}`, textAlign: 'center', boxShadow: alerta ? '0 0 40px rgba(233,54,79,0.6)' : 'none' }}>
      <div style={{ fontFamily: FUENTE, fontWeight: 700, fontSize: 34, color, marginTop: 18, letterSpacing: 4 }}>{nombre}</div>
      <div style={{ fontFamily: FUENTE, fontWeight: 700, fontSize: 76, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>
        {miles(v)}<span style={{ fontSize: 34, color: '#8fa7c9' }}> km/h</span></div>
    </div>
  );
  return (
    <div style={{ position: 'absolute', left: 80, top: 1630, width: 920, height: 190, opacity: e, transform: `translateY(${(1 - e) * 120}px)` }}>
      {caja(0, 'SUELO', suelo, '#8fdcff', false)}
      {caja(480, 'TÚ', tu, '#ff8a3d', t > 9.8 && Math.sin(t * 10) > 0)}
    </div>
  );
};

// Barras: récord de viento vs. el viento sin giro.
const BarrasViento = ({ t }) => {
  const e = clave(t, [[19.55, 0], [19.9, 1], [23.9, 1], [24.3, 0]]);
  if (e <= 0) return null;
  const a = prog(t, 19.7, 20.3); const b = prog(t, 20.0, 21.0);
  const fila = (y, nombre, v, ancho, color) => (
    <div style={{ position: 'absolute', left: 40, top: y, width: 860 }}>
      <div style={{ fontFamily: FUENTE, fontWeight: 700, fontSize: 34, color: '#cfd8ea' }}>{nombre}</div>
      <div style={{ marginTop: 8, height: 64, width: Math.max(30, ancho), borderRadius: 32, background: color, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 20,
        fontFamily: FUENTE, fontWeight: 700, fontSize: 38, color: '#fff', whiteSpace: 'nowrap', boxSizing: 'border-box' }}>{v}</div>
    </div>
  );
  return (
    <div style={{ position: 'absolute', left: 60, top: 590, width: 960, height: 330, borderRadius: 34, background: 'rgba(8,12,26,0.9)', opacity: e, transform: `scale(${0.9 + 0.1 * e})` }}>
      {fila(30, 'Récord de viento', '408 km/h', 210 * a, '#8e9ab3')}
      {fila(160, 'Sin giro', '1.670 km/h', 860 * b, '#e9364f')}
      {b >= 1 ? <div style={{ position: 'absolute', right: 30, top: 18, fontFamily: FUENTE, fontWeight: 700, fontSize: 64, color: '#ffd23f',
        transform: `scale(${pop(t, 21.0, 0.35)})` }}>×4</div> : null}
    </div>
  );
};

const temblor = (t) => {
  let s = 0;
  for (const [a, f] of [[9.66, 26], [22.4, 14], [27.4, 18], [28.4, 22]]) if (t > a && t < a + 0.8) s += Math.sin(t * 95) * f * (1 - (t - a) / 0.8);
  return s;
};

export const Video = ({ sinSubs = false }) => {
  const t = useCurrentFrame() / 30;
  const sh = temblor(t);
  const ola = t > 28.95 && t < 29.6 ? 1 - prog(t, 29.15, 29.6) : 0;
  const sonidos = [
    ['viento', 0.0, 0.18], ['whoosh', 0.3, 0.3], ['tic', 2.3, 0.4], ['boom', 2.6, 0.9], ['temblor', 2.6, 0.5],
    ['whoosh', 3.4, 0.45], ['pop', 5.8, 0.3], ...[...Array(7)].map((_, i) => ['tic', 6.0 + i * 0.3, 0.22]), ['ding', 8.1, 0.35],
    ['boom', 9.66, 1.0], ['temblor', 9.66, 0.7], ['clic', 9.7, 0.6], ['whoosh', 11.56, 0.6], ['pop', 11.6, 0.3],
    ['viento', 12.6, 0.6], ['rugido', 14.1, 0.6], ['whoosh', 16.0, 0.4], ['whoosh', 16.6, 0.4], ['whoosh', 17.2, 0.4], ['whoosh', 17.8, 0.4],
    ['pop', 18.45, 0.4], ['viento', 18.6, 0.5], ['pop', 19.7, 0.3], ['ding', 21.0, 0.4], ['boom', 22.4, 0.7], ['temblor', 22.4, 0.6], ['viento', 23.0, 0.5],
    ['rugido', 24.8, 0.8], ['rugido', 26.8, 0.9], ['boom', 27.4, 0.6], ['boom', 28.6, 1.0], ['whoosh', 29.0, 0.5],
    ['tic', 32.5, 0.25], ['tic', 33.0, 0.25], ['tic', 33.5, 0.25], ['tic', 34.0, 0.25], ['ding', 34.4, 0.35], ['whoosh', 34.75, 0.35], ['pop', 35.2, 0.3],
    ['whoosh', 36.45, 0.4], ['viento', 36.5, 0.45], ['pop', 36.6, 0.3], ['whoosh', 38.6, 0.35], ['pop', 39.9, 0.3], ['rugido', 41.8, 0.5],
    ['pop', 44.0, 0.35], ['pop', 44.5, 0.35], ['ding', 47.1, 0.4], ['whoosh', 49.6, 0.35], ['ding', 51.0, 0.4],
    ['whoosh', 52.2, 0.35], ['clic', 52.9, 0.4], ...[...Array(4)].map((_, i) => ['tic', 53.4 + i * 0.3, 0.22]), ['ding', 54.6, 0.35],
    ['whoosh', 55.7, 0.35], ['pop', 57.4, 0.4], ['pop', 59.0, 0.4], ['clic', 59.7, 0.7],
  ];
  return (
    <AbsoluteFill style={{ background: '#02040c', overflow: 'hidden' }}>
      <Fuentes />
      <AbsoluteFill style={{ transform: `translate(${sh}px, ${sh * 0.5}px)` }}>
        <Capa t={t} sale={{ a: 3.35, b: 4.3, K: 9, px: 540, py: 1160 }}><Espacio t={t} /></Capa>
        <Capa t={t} entra={{ a: 3.35, b: 4.3, K: 9 }} sale={{ a: 29.0, b: 29.7, K: 0.25, px: 540, py: 1150 }}><Ciudad t={t} /></Capa>
        <Capa t={t} entra={{ a: 29.0, b: 29.7, K: 0.25 }} sale={{ a: 32.0, b: 32.7, K: 0.3, px: 540, py: 1150 }}><Quieta t={t} /></Capa>
        <Capa t={t} entra={{ a: 32.0, b: 32.7, K: 0.3 }} sale={{ a: 38.6, b: 39.3, K: 0.3, px: 540, py: 1150 }}><DiaAnio t={t} /></Capa>
        <Capa t={t} entra={{ a: 38.6, b: 39.3, K: 0.3 }} sale={{ a: 52.2, b: 52.9, K: 0.3, px: 540, py: 1150 }}><Oceanos t={t} /></Capa>
        <Capa t={t} entra={{ a: 52.2, b: 52.9, K: 0.3 }} sale={{ a: 55.7, b: 56.3, K: 0.3, px: 540, py: 1150 }}><Telefono t={t} /></Capa>
        <Capa t={t} entra={{ a: 55.7, b: 56.3, K: 0.3 }}><Sofa t={t} /></Capa>
        {ola > 0 ? <AbsoluteFill style={{ background: '#bfe6ff', opacity: ola }} /> : null}
      </AbsoluteFill>
      <Velocimetro t={t} />
      <BarrasViento t={t} />
      <BotonSeguir t={t} desde={58.95} toque={59.7} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.42) 22%, rgba(0,0,0,0) 34%)' }} />
      <Img src={staticFile('grano.png')} style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, opacity: 0.06, mixBlendMode: 'overlay' }} />
      {sinSubs ? null : <Subtitulos t={t} />}
      <Audio src={staticFile('voz.mp3')} />
      {sonidos.map(([n, en, vol], i) => (
        <Sequence key={i} from={Math.round(en * 30)} durationInFrames={n === 'viento' || n === 'rugido' ? 180 : 75}>
          <Audio src={staticFile(`${n}.mp3`)} volume={vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
