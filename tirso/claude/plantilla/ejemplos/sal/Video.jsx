import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Capa } from './Capa';
import { Chocolate, Inicio, Masa, Medidor, Papilas, Pizca, Receptores, Receta, Resultado } from './Escenas';
import { BotonSeguir, FUENTE } from './Paneles';
import { Subtitulos } from './Subs';

export const Video = () => {
  const f = useCurrentFrame();
  const t = f / 30;

  const sonidos = [
    ['pop', 0.35, 0.4], ['pop', 0.9, 0.3], ['whoosh', 1.1, 0.3],
    ...[...Array(5)].map((_, i) => ['tic', 1.4 + i * 0.12, 0.25]),
    ['clic', 1.3, 0.4], ['alerta', 2.4, 0.25], ['clic', 3.2, 0.5], ['pop', 3.85, 0.3], ['whoosh', 4.55, 0.35], ['pop', 4.75, 0.4],
    ...[5.75, 6.75, 25.95, 29.85, 33.0, 37.9, 44.1].map((x) => ['whoosh', x, 0.38]),
    ...[...Array(6)].map((_, i) => ['pop', 7.35 + i * 0.08, 0.2]),
    ['ding', 8.68, 0.25], ['ding', 9.36, 0.25], ['ding', 9.89, 0.25],
    ['pop', 13.5, 0.35], ['pop', 14.28, 0.35], ['pop', 14.93, 0.35],
    ['clic', 17.35, 0.5], ['clic', 17.45, 0.5], ['alerta', 17.5, 0.3],
    ['whoosh', 18.9, 0.3], ['temblor', 19.52, 0.4], ['ding', 19.55, 0.3], ['pop', 20.86, 0.35],
    ['clic', 22.0, 0.6], ['clic', 22.1, 0.6], ['pop', 22.7, 0.3], ['pop', 22.8, 0.3],
    ['ding', 24.35, 0.35], ['ding', 24.45, 0.3],
    ['pop', 27.4, 0.3], ['pop', 27.9, 0.35], ['clic', 28.85, 0.6],
    ['whoosh', 30.35, 0.3], ...[...Array(5)].map((_, i) => ['tic', 31.1 + i * 0.09, 0.25]), ['temblor', 32.0, 0.5], ['ding', 32.05, 0.3],
    ...[...Array(5)].map((_, i) => ['tic', 34.25 + i * 0.09, 0.2]), ['whoosh', 34.6, 0.3], ['ding', 35.72, 0.3], ['pop', 36.5, 0.25], ['pop', 36.8, 0.25],
    ['whoosh', 38.9, 0.25], ['tic', 39.5, 0.35], ['ding', 39.8, 0.3],
    ['whoosh', 40.75, 0.3], ...[...Array(9)].map((_, i) => ['tic', 41.1 + i * 0.12, 0.25]), ['alerta', 41.8, 0.35], ['pop', 42.95, 0.45],
    ['whoosh', 45.7, 0.3], ['clic', 46.25, 0.5], ['whoosh', 46.9, 0.4], ['pop', 48.15, 0.4], ['clic', 48.85, 0.7],
  ];

  return (
    <AbsoluteFill style={{ background: '#24101f', overflow: 'hidden' }}>
      <style>{`@font-face { font-family: '${FUENTE}'; src: url('${staticFile('BeVietnamPro-Medium.ttf')}'); font-weight: 500 600; }
@font-face { font-family: '${FUENTE}'; src: url('${staticFile('BeVietnamPro-Bold.ttf')}'); font-weight: 700; }`}</style>

      <Capa t={t} sale={{ a: 5.75, b: 6.6, K: 8, px: 540, py: 1300 }}><Inicio t={t} /></Capa>
      <Capa t={t} entra={{ a: 5.75, b: 6.6, K: 8 }} sale={{ a: 6.75, b: 7.45, K: 9, px: 540, py: 1150 }}><Papilas t={t} /></Capa>
      <Capa t={t} entra={{ a: 6.75, b: 7.45, K: 9 }} sale={{ a: 25.95, b: 26.8, K: 0.3, px: 540, py: 1150 }}><Receptores t={t} /></Capa>
      <Capa t={t} entra={{ a: 25.95, b: 26.8, K: 0.3 }} sale={{ a: 29.85, b: 30.5, K: 7, px: 490, py: 1100 }}><Resultado t={t} /></Capa>
      <Capa t={t} entra={{ a: 29.85, b: 30.5, K: 7 }} sale={{ a: 33.0, b: 33.7, K: 7, px: 540, py: 1160 }}><Chocolate t={t} /></Capa>
      <Capa t={t} entra={{ a: 33.0, b: 33.7, K: 7 }} sale={{ a: 37.9, b: 38.6, K: 0.25, px: 540, py: 1150 }}><Masa t={t} /></Capa>
      <Capa t={t} entra={{ a: 37.9, b: 38.6, K: 0.25 }} sale={{ a: 44.1, b: 44.8, K: 0.3, px: 540, py: 1150 }}><Pizca t={t} /></Capa>
      <Capa t={t} entra={{ a: 44.1, b: 44.8, K: 0.3 }}><Receta t={t} /></Capa>

      <Medidor t={t} />
      <BotonSeguir t={t} desde={48.15} toque={48.85} />

      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,4,6,0.72) 0%, rgba(10,4,6,0.42) 22%, rgba(10,4,6,0) 34%)' }} />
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
