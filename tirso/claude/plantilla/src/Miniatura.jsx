// Miniatura (portada) del video. Claude la reemplaza según el concepto elegido en produccion.json.
// El programa la dibuja en el segundo `miniatura_segundo` de datos.json (o a la mitad del video).
// Por defecto: el video en ese momento, sin subtítulos.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Video } from './Video';

export const Miniatura = () => (
  <AbsoluteFill>
    <Video sinSubs />
  </AbsoluteFill>
);
