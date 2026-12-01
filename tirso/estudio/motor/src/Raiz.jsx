import React from 'react';
import { Composition } from 'remotion';
import { Video } from './Video';

const FPS = 30;
export const Raiz = () => (
  <Composition
    id="Estudio"
    component={Video}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={300}
    defaultProps={{ plan: null }}
    calculateMetadata={({ props }) => {
      const plan = props.plan || {};
      const vertical = (plan.formato || '9:16') === '9:16';
      return {
        durationInFrames: Math.max(30, Math.ceil((plan.duracion || 10) * FPS)),
        width: vertical ? 1080 : 1920,
        height: vertical ? 1920 : 1080,
      };
    }}
  />
);
