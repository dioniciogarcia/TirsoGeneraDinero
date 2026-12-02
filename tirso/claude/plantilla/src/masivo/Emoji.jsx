// Emojis vectoriales a color (Noto Emoji en SVG, licencia Apache 2.0). Se ven nítidos a cualquier tamaño
// e iguales en cualquier PC. El programa enlaza la carpeta public/emoji/svg/ (no se copia en cada video).
import React from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import disponibles from './emojis.json';

const HAY = new Set(disponibles);
const listos = new Set();
const cargas = {};

export const codigo = (e) => Array.from(String(e || '')).map((c) => c.codePointAt(0).toString(16)).filter((h) => h !== 'fe0f').join('-');

const archivo = (e) => {
  const c = codigo(e);
  if (HAY.has(c)) return staticFile(`emoji/svg/${c}.svg`);
  const primero = c.split('-')[0];
  return HAY.has(primero) ? staticFile(`emoji/svg/${primero}.svg`) : null;
};

const cargar = (url) => {
  if (!cargas[url]) {
    cargas[url] = new Promise((listo) => {
      const img = new Image();
      img.onload = () => { listos.add(url); listo(); };
      img.onerror = () => { listos.add(url); listo(); };
      img.src = url;
    });
  }
  return cargas[url];
};

// Se mantiene por compatibilidad: los emojis ya no necesitan una fuente.
export const FuenteEmoji = () => null;
export const EMOJI = "'Noto Color Emoji', 'Segoe UI Emoji', 'Apple Color Emoji'";

// Emoji dentro de un SVG: (x, y) es el centro; tam es el alto aproximado en px.
export const Emoji = ({ e, x, y, tam = 200, rot = 0, escala = 1, opacidad = 1, sombra = true, style }) => {
  const url = archivo(e);
  const [espera] = React.useState(() => (url && !listos.has(url) ? delayRender(`Emoji ${e}`) : null));
  React.useEffect(() => {
    if (espera !== null) cargar(url).then(() => continueRender(espera));
  }, [espera, url]);
  const estilo = { transform: `rotate(${rot}deg) scale(${escala})`, transformOrigin: `${x}px ${y}px`, transformBox: 'view-box',
    filter: sombra ? 'drop-shadow(0 14px 18px rgba(0,0,0,0.35))' : undefined, ...style };
  if (!url) {
    return (
      <text x={x} y={y} fontSize={tam} textAnchor="middle" dominantBaseline="central" fontFamily={EMOJI} opacity={opacidad}
        style={estilo}>{e}</text>
    );
  }
  const lado = tam * 1.05;
  return <image href={url} x={x - lado / 2} y={y - lado / 2} width={lado} height={lado} opacity={opacidad} style={estilo} />;
};
