// NO EDITAR. El programa escribe datos.json (duración y tamaño) antes de cada video.
import React from 'react';
import { Composition } from 'remotion';
import { Video } from './Video';
import { Miniatura } from './Miniatura';
import datos from './datos.json';

export const Raiz = () => (
  <>
    <Composition id="Video" component={Video} fps={30} width={datos.ancho} height={datos.alto}
      durationInFrames={Math.ceil(datos.duracion * 30)} />
    <Composition id="Miniatura" component={Miniatura} fps={30} width={datos.ancho} height={datos.alto}
      durationInFrames={Math.ceil(datos.duracion * 30)} />
  </>
);
