import React from 'react';
import { AbsoluteFill } from 'remotion';
import { suave, lim } from './util';

export const CX = 540;
export const CY = 1150;

// Un "nivel" del mundo. Entra creciendo desde dentro del nivel anterior (zoom
// continuo) y sale ampliando un punto suyo hasta que el siguiente nivel lo llena.
export const Capa = ({ t, entra, sale, children }) => {
  const desde = entra ? entra.a : -1;
  const hasta = sale ? sale.b : 9999;
  if (t < desde || t > hasta) return null;
  let s = 1; let tx = 0; let ty = 0; let op = 1; let ox = CX; let oy = CY; let mascara = null;
  if (entra && t < entra.b) {
    const p = suave(lim((t - entra.a) / (entra.b - entra.a)));
    s = Math.pow(entra.K, p - 1);
    ox = entra.ox ?? CX; oy = entra.oy ?? CY;
    op = lim(p / 0.25);
    const r = 120 + p * 2400;
    mascara = `radial-gradient(circle at ${ox}px ${oy}px, black ${r}px, transparent ${r + 260}px)`;
  } else if (sale && t > sale.a) {
    const p = suave(lim((t - sale.a) / (sale.b - sale.a)));
    s = Math.pow(sale.K, p);
    ox = sale.px; oy = sale.py;
    tx = ((sale.cx ?? CX) - sale.px) * p; ty = ((sale.cy ?? CY) - sale.py) * p;
  }
  const vida = lim((t - desde) / Math.max(1, Math.min(hasta, desde + 12) - desde));
  const deriva = 1 + 0.035 * vida;
  const M = 2000;
  if (mascara) {
    const r = 120 + suave(lim((t - entra.a) / (entra.b - entra.a))) * 2400;
    mascara = `radial-gradient(circle at ${ox + M}px ${oy + M}px, black ${r}px, transparent ${r + 300}px)`;
  }
  return (
    <div style={{ position: 'absolute', left: -M, top: -M, width: 1080 + 2 * M, height: 1920 + 2 * M, opacity: op,
      transform: `translate(${tx}px, ${ty}px) scale(${s})`, transformOrigin: `${ox + M}px ${oy + M}px`,
      WebkitMaskImage: mascara || undefined, maskImage: mascara || undefined }}>
      <div style={{ position: 'absolute', left: M, top: M, width: 1080, height: 1920, transform: `scale(${deriva})`, transformOrigin: `${CX}px ${CY}px` }}>
        {children}
      </div>
    </div>
  );
};

export const Lienzo = ({ children, style }) => (
  <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', ...style }}>{children}</svg>
);
