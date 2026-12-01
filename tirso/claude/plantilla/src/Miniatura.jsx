// Miniatura (portada) del video. Claude la reemplaza según el concepto elegido en produccion.json.
// Por defecto: congela el video en el segundo `datos.miniatura_segundo` (o a la mitad) sin subtítulos.
import React from 'react';
import { AbsoluteFill, Freeze } from 'remotion';
import { Video } from './Video';
import datos from './datos.json';

export const Miniatura = () => {
  const segundo = datos.miniatura_segundo ?? datos.duracion / 2;
  return (
    <AbsoluteFill>
      <Freeze frame={Math.round(segundo * 30)}><Video sinSubs /></Freeze>
    </AbsoluteFill>
  );
};
