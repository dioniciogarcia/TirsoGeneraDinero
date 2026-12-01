import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Capa } from './Capa';
import { Horno, Rivales } from './Horno';
import { Resumen, TrucoAzucar, TrucoFrio, TrucoMantequilla } from './Trucos';
import { BotonSeguir, FUENTE } from './Paneles';
import { Subtitulos } from './Subs';

export const Video = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const sonidos = [
    ['pop', 1.1, 0.4], ['temblor', 1.62, 0.45], ['clic', 1.65, 0.5], ['pop', 2.7, 0.4], ['pop', 3.2, 0.25], ['whoosh', 3.4, 0.3], ['ding', 3.45, 0.3],
    ['pop', 4.35, 0.35], ...[...Array(4)].map((_, i) => ['tic', 4.5 + i * 0.25, 0.3]),
    ...[5.6, 20.0, 29.0, 38.9, 46.8].map((x) => ['whoosh', x, 0.38]),
    ['ding', 6.3, 0.3], ['whoosh', 8.5, 0.25], ['pop', 11.6, 0.35], ['pop', 11.95, 0.35],
    ['whoosh', 14.1, 0.25], ['ding', 15.3, 0.4], ['pop', 16.5, 0.4], ['whoosh', 17.7, 0.25], ['ding', 18.9, 0.4], ['pop', 19.3, 0.4],
    ['temblor', 20.35, 0.4], ['pop', 21.3, 0.35], ['pop', 22.7, 0.35], ['whoosh', 23.85, 0.35], ['pop', 25.65, 0.35],
    ...[...Array(6)].map((_, i) => ['tic', 25.8 + i * 0.15, 0.2]), ['pop', 26.9, 0.25], ['pop', 27.2, 0.25], ['pop', 27.5, 0.25], ['ding', 28.2, 0.35],
    ['temblor', 29.35, 0.4], ['pop', 30.25, 0.3], ['pop', 31.55, 0.35], ['tic', 32.8, 0.3], ['tic', 33.0, 0.3], ['tic', 33.2, 0.3], ['ding', 33.4, 0.3],
    ['temblor', 34.15, 0.6], ['clic', 34.15, 0.6], ['pop', 35.6, 0.35], ['pop', 37.3, 0.25], ['pop', 37.5, 0.25], ['pop', 37.7, 0.25], ['pop', 38.25, 0.35],
    ['temblor', 39.3, 0.4], ['pop', 39.9, 0.3], ['whoosh', 40.15, 0.3], ['ding', 43.8, 0.4], ['whoosh', 43.9, 0.3], ['clic', 45.1, 0.5],
    ['pop', 47.2, 0.4], ['pop', 49.4, 0.35], ['pop', 50.55, 0.35], ['pop', 52.05, 0.4], ['pop', 53.7, 0.35], ['pop', 54.45, 0.35],
    ['whoosh', 55.95, 0.4], ['pop', 56.5, 0.35], ['alerta', 57.7, 0.2], ['pop', 59.3, 0.4], ['clic', 60.0, 0.7],
  ];
  return (
    <AbsoluteFill style={{ background: '#2a180f', overflow: 'hidden' }}>
      <style>{`@font-face { font-family: '${FUENTE}'; src: url('${staticFile('BeVietnamPro-Medium.ttf')}'); font-weight: 500 600; }
@font-face { font-family: '${FUENTE}'; src: url('${staticFile('BeVietnamPro-Bold.ttf')}'); font-weight: 700; }`}</style>
      <Capa t={t} sale={{ a: 5.6, b: 6.3, K: 0.3, px: 540, py: 1150 }}><Rivales t={t} /></Capa>
      <Capa t={t} entra={{ a: 5.6, b: 6.3, K: 0.3 }} sale={{ a: 20.0, b: 20.6, K: 0.3, px: 540, py: 1150 }}><Horno t={t} /></Capa>
      <Capa t={t} entra={{ a: 20.0, b: 20.6, K: 0.3 }} sale={{ a: 29.0, b: 29.6, K: 0.3, px: 540, py: 1150 }}><TrucoMantequilla t={t} /></Capa>
      <Capa t={t} entra={{ a: 29.0, b: 29.6, K: 0.3 }} sale={{ a: 38.9, b: 39.5, K: 0.3, px: 540, py: 1150 }}><TrucoAzucar t={t} /></Capa>
      <Capa t={t} entra={{ a: 38.9, b: 39.5, K: 0.3 }} sale={{ a: 46.8, b: 47.4, K: 0.3, px: 540, py: 1150 }}><TrucoFrio t={t} /></Capa>
      <Capa t={t} entra={{ a: 46.8, b: 47.4, K: 0.3 }}><Resumen t={t} /></Capa>
      <BotonSeguir t={t} desde={59.3} toque={60.0} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,4,2,0.72) 0%, rgba(10,4,2,0.42) 22%, rgba(10,4,2,0) 34%)' }} />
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
