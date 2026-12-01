import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Capa } from './Capa';
import { Calle, EnVivo, Final, Noticiero, Planeta, SEG } from './Mundo';
import { BotonSeguir, FUENTE } from './Paneles';
import { Subtitulos } from './Subs';
import { clave } from './util';

export const Video = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const camX = clave(t, [[10.4, SEG(0)], [13.85, SEG(0)], [14.2, SEG(1)], [16.75, SEG(1)], [17.1, SEG(2)], [20.3, SEG(2)], [20.7, SEG(3)],
    [23.3, SEG(3)], [23.7, SEG(4)], [27.75, SEG(4)], [28.15, SEG(5)], [30.65, SEG(5)], [31.0, SEG(6)], [35.6, SEG(6)], [36.0, SEG(7)]]);
  const pasos = [...Array(Math.floor(6.4 / 0.35))].map((_, i) => ['tic', 0.15 + i * 0.35, 0.15]);
  const sonidos = [
    ...pasos, ['whoosh', 4.3, 0.35], ['pop', 4.6, 0.3],
    ['temblor', 7.41, 0.6], ['alerta', 7.45, 0.35], ['temblor', 8.7, 0.5], ['whoosh', 9.9, 0.4],
    ['ding', 12.9, 0.35], ['pop', 13.2, 0.2], ['pop', 13.5, 0.2],
    ...[13.85, 16.75, 20.3, 23.3, 27.75, 30.65, 35.6].map((x) => ['whoosh', x, 0.35]),
    ['alerta', 14.1, 0.25], ['clic', 15.75, 0.5],
    ['pop', 18.6, 0.35], ['ding', 19.27, 0.3],
    ['temblor', 21.6, 0.35], ['pop', 21.9, 0.4],
    ['tic', 24.9, 0.3], ['tic', 25.2, 0.3], ['tic', 25.5, 0.3], ['whoosh', 26.4, 0.5], ['ding', 27.05, 0.4],
    ['pop', 29.6, 0.3],
    ['tic', 32.0, 0.2], ['tic', 33.0, 0.2], ['ding', 34.8, 0.45], ['pop', 34.9, 0.3],
    ['pop', 38.1, 0.3],
    ['whoosh', 39.4, 0.45], ['whoosh', 40.4, 0.35], ['pop', 42.6, 0.4], ['ding', 45.6, 0.35],
    ['whoosh', 48.4, 0.35], ['alerta', 49.35, 0.25], ['pop', 50.75, 0.4], ['clic', 51.5, 0.7],
  ];
  return (
    <AbsoluteFill style={{ background: '#3f8fe8', overflow: 'hidden' }}>
      <style>{`@font-face { font-family: '${FUENTE}'; src: url('${staticFile('BeVietnamPro-Medium.ttf')}'); font-weight: 500 600; }
@font-face { font-family: '${FUENTE}'; src: url('${staticFile('BeVietnamPro-Bold.ttf')}'); font-weight: 700; }`}</style>
      <Capa t={t} sale={{ a: 9.9, b: 10.8, K: 0.3, px: 540, py: 1150 }}><Planeta t={t} /></Capa>
      <Capa t={t} entra={{ a: 9.9, b: 10.8, K: 0.3 }} sale={{ a: 39.4, b: 40.1, K: 0.3, px: 540, py: 1150 }}><Calle t={t} camX={camX} /></Capa>
      <Capa t={t} entra={{ a: 39.4, b: 40.1, K: 0.3 }}><Final t={t} /></Capa>
      <Noticiero t={t} />
      <BotonSeguir t={t} desde={50.75} toque={51.5} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(5,10,25,0.7) 0%, rgba(5,10,25,0.4) 22%, rgba(5,10,25,0) 34%)' }} />
      <EnVivo t={t} />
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
