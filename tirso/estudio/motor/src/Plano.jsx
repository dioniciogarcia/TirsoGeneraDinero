// Estilo 2D: colores planos, contornos gruesos, rebotes con "squash & stretch" y gráficos de datos.
import React from 'react';
import { AbsoluteFill, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

const FUENTE = 'TirsoFuente';
const TINTA = '#1d1d2b';

export const PALETAS_2D = {
  calida: { fondo: '#ffb84d', forma: '#ff9a3c', acento: '#ff4f5e', claro: '#fff1d6' },
  noche: { fondo: '#2b2d6e', forma: '#3d3f94', acento: '#ffd23f', claro: '#e6e8ff' },
  neon: { fondo: '#7b4dff', forma: '#9468ff', acento: '#ffe14d', claro: '#efe6ff' },
  fria: { fondo: '#3ec6ff', forma: '#6ad4ff', acento: '#ff5d8f', claro: '#e3f7ff' },
  verde: { fondo: '#3ddc84', forma: '#62e69c', acento: '#ffdf3d', claro: '#e4fbef' },
};

const seg = (s, fps) => Math.round(s * fps);

// Fondo plano con rayos que giran, círculos y puntos (nada de desenfoques "3D").
export const FondoPlano = ({ paleta = 'calida', semilla = 1 }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const p = PALETAS_2D[paleta] || PALETAS_2D.calida;
  const cx = width / 2;
  const cy = height * 0.58;
  const rayos = new Array(16).fill(0).map((_, i) => {
    const a = (i / 16) * Math.PI * 2 + f / 240;
    const b = a + Math.PI / 16;
    const r = height * 1.2;
    return <path key={i} d={`M ${cx} ${cy} L ${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r} L ${cx + Math.cos(b) * r} ${cy + Math.sin(b) * r} Z`}
      fill={p.forma} opacity={0.55} />;
  });
  const circulos = new Array(9).fill(0).map((_, i) => {
    const x = random(`px${semilla}${i}`) * width;
    const y = (random(`py${semilla}${i}`) * height + f * (0.6 + random(`pv${i}`))) % (height + 200) - 100;
    const r = 14 + random(`pr${semilla}${i}`) * 40;
    return <circle key={i} cx={x} cy={y} r={r} fill="none" stroke={p.claro} strokeWidth={6} opacity={0.5} />;
  });
  return (
    <AbsoluteFill style={{ background: p.fondo }}>
      <svg width={width} height={height} style={{ position: 'absolute' }}>
        {rayos}
        {circulos}
        <circle cx={cx} cy={cy} r={Math.min(width, height) * 0.34} fill={p.claro} opacity={0.35} />
      </svg>
    </AbsoluteFill>
  );
};

// Objeto 2D: entra con rebote elástico y luego hace su "acción".
export const Objeto2D = ({ src, accion = 'rebote', tam = 0.66, x = 0.5, y = 0.6, duracion = 90, variante = 'normal' }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const entra = spring({ frame: f, fps, config: { damping: 9, mass: 0.6, stiffness: 140 } });
  const lado = Math.min(width, height) * tam;
  let dx = 0, dy = 0, rot = 0, sx = 1, sy = 1;
  const t = f / fps;
  if (accion === 'rebote') { const s = Math.abs(Math.sin(t * 4.2)); dy = -s * 40; sx = 1 + (1 - s) * 0.07; sy = 1 - (1 - s) * 0.07; }
  if (accion === 'girar') rot = f * 2.2;
  if (accion === 'temblar') { dx = Math.sin(f * 1.9) * 9; rot = Math.sin(f * 1.3) * 4; }
  if (accion === 'latido') { const l = 1 + Math.max(0, Math.sin(t * 7)) * 0.08; sx = l; sy = l; }
  if (accion === 'cruzar') dx = interpolate(f, [0, duracion], [-width * 0.25, width * 0.25]);
  if (accion === 'caer') { const c = spring({ frame: f, fps, config: { damping: 7, mass: 0.9 } }); dy = (1 - c) * -height * 0.6; }
  if (accion === 'flotar') dy = Math.sin(t * 2) * 18;
  const estirar = interpolate(entra, [0, 0.6, 1], [0.6, 1.12, 1]);
  const filtro = { gris: 'grayscale(1)', apagado: 'grayscale(0.8) brightness(0.6)', dorado: 'sepia(1) saturate(3) hue-rotate(-12deg)', recuerdo: 'sepia(0.6)' }[variante] || 'none';
  return (
    <div style={{
      position: 'absolute', left: width * x - lado / 2 + dx, top: height * y - lado / 2 + dy, width: lado, height: lado,
      transform: `rotate(${rot}deg) scale(${estirar * sx}, ${(2 - estirar) * sy})`, transformOrigin: '50% 90%',
    }}>
      <div style={{ position: 'absolute', left: '18%', right: '18%', bottom: '1%', height: '7%', borderRadius: '50%', background: 'rgba(29,29,43,0.25)' }} />
      <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'contain', filter: `${filtro} drop-shadow(0 0 0 ${TINTA}) drop-shadow(5px 6px 0 rgba(29,29,43,0.9))` }} />
    </div>
  );
};

// Estrellitas y líneas de movimiento alrededor del objeto (efecto "estrellas").
export const Estrellas = ({ y = 0.6 }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <svg width={width} height={height} style={{ position: 'absolute' }}>
      {new Array(7).fill(0).map((_, i) => {
        const a = (i / 7) * Math.PI * 2 + f / 50;
        const r = width * (0.36 + 0.03 * Math.sin(f / 9 + i));
        const x = width / 2 + Math.cos(a) * r;
        const yy = height * y + Math.sin(a) * r * 0.8;
        const s = 0.6 + 0.5 * Math.abs(Math.sin(f / 7 + i));
        return (
          <g key={i} transform={`translate(${x} ${yy}) scale(${s}) rotate(${f * 3})`}>
            <path d="M 0 -26 L 7 -7 L 26 0 L 7 7 L 0 26 L -7 7 L -26 0 L -7 -7 Z" fill="#fff" stroke={TINTA} strokeWidth="4" strokeLinejoin="round" />
          </g>
        );
      })}
    </svg>
  );
};

// Comparación: dos objetos con "VS" en el medio.
export const Comparacion = ({ izquierda, derecha, etiquetas = [], y = 0.58 }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const a = spring({ frame: f, fps, config: { damping: 10 } });
  const b = spring({ frame: f - 8, fps, config: { damping: 10 } });
  const vs = spring({ frame: f - 14, fps, config: { damping: 7 } });
  const lado = width * 0.42;
  const tarjeta = (src, x, e, texto) => (
    <div style={{ position: 'absolute', left: width * x - lado / 2, top: height * y - lado / 2, width: lado, height: lado * 1.25,
      transform: `translateY(${(1 - e) * 200}px) rotate(${(x < 0.5 ? -4 : 4) * e}deg)`, opacity: Math.min(1, e * 1.5) }}>
      <div style={{ width: lado, height: lado, borderRadius: 36, background: '#fff', border: `7px solid ${TINTA}`, boxShadow: `10px 12px 0 ${TINTA}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {src ? <Img src={staticFile(src)} style={{ width: '82%', height: '82%', objectFit: 'contain' }} /> : null}
      </div>
      {texto ? <div style={{ marginTop: 26, textAlign: 'center', fontFamily: FUENTE, fontWeight: 700, fontSize: 50, color: '#fff',
        WebkitTextStroke: `3px ${TINTA}`, paintOrder: 'stroke' }}>{texto}</div> : null}
    </div>
  );
  return (
    <AbsoluteFill>
      {tarjeta(izquierda, 0.27, a, etiquetas[0])}
      {tarjeta(derecha, 0.73, b, etiquetas[1])}
      <div style={{ position: 'absolute', left: width / 2 - 85, top: height * y - 85, width: 170, height: 170, borderRadius: '50%',
        background: '#ff4f5e', border: `8px solid ${TINTA}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
        transform: `scale(${vs}) rotate(${(1 - vs) * 90}deg)`, fontFamily: FUENTE, fontWeight: 700, fontSize: 78, color: '#fff' }}>VS</div>
    </AbsoluteFill>
  );
};

// Lista: renglones con palomita que aparecen cuando la voz dice cada uno.
export const Lista = ({ items = [], y = 0.42, inicio = 0 }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  return (
    <div style={{ position: 'absolute', top: height * y, left: width * 0.1, width: width * 0.8, display: 'flex', flexDirection: 'column', gap: 34 }}>
      {items.map((it, i) => {
        const e = spring({ frame: f - seg((it.en || 0) - inicio, fps), fps, config: { damping: 11 } });
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 28, transform: `translateX(${(1 - e) * -width}px) rotate(${(1 - e) * -6}deg)` }}>
            <div style={{ width: 104, height: 104, flex: '0 0 104px', borderRadius: 28, background: '#3ddc84', border: `7px solid ${TINTA}`,
              boxShadow: `6px 7px 0 ${TINTA}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="58" height="58" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" stroke={TINTA} strokeWidth="3.6" fill="none" strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray="30" strokeDashoffset={30 - 30 * Math.min(1, Math.max(0, e * 1.3 - 0.3))} /></svg>
            </div>
            <div style={{ flex: 1, padding: '20px 30px', borderRadius: 26, background: '#fff', border: `7px solid ${TINTA}`, boxShadow: `6px 7px 0 ${TINTA}`,
              fontFamily: FUENTE, fontWeight: 700, fontSize: 54, color: TINTA, lineHeight: 1.1 }}>{it.texto}</div>
          </div>
        );
      })}
    </div>
  );
};

// Barras: gráfico que crece con números reales del guion.
export const Barras = ({ datos = [], sufijo = '', y = 0.36, idioma = 'es' }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const maximo = Math.max(1, ...datos.map((d) => d.valor));
  const alto = height * 0.38;
  const ancho = (width * 0.8) / Math.max(1, datos.length);
  const colores = ['#ff4f5e', '#ffd23f', '#3ec6ff', '#3ddc84', '#9468ff'];
  return (
    <div style={{ position: 'absolute', top: height * y, left: width * 0.1, width: width * 0.8, height: alto + 140, display: 'flex', alignItems: 'flex-end' }}>
      {datos.map((d, i) => {
        const e = spring({ frame: f - 6 - i * 8, fps, config: { damping: 14 } });
        const h = (d.valor / maximo) * alto * e;
        const texto = Math.round(d.valor * e).toLocaleString(idioma === 'en' ? 'en-US' : 'es-ES');
        return (
          <div key={i} style={{ width: ancho, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            <div style={{ fontFamily: FUENTE, fontWeight: 700, fontSize: 52, color: '#fff', WebkitTextStroke: `3px ${TINTA}`, paintOrder: 'stroke', marginBottom: 10 }}>
              {texto}{sufijo}</div>
            <div style={{ width: ancho * 0.66, height: h, background: colores[i % colores.length], border: `7px solid ${TINTA}`, borderRadius: '18px 18px 0 0',
              boxShadow: `6px 0 0 ${TINTA}` }} />
            <div style={{ marginTop: 14, fontFamily: FUENTE, fontWeight: 700, fontSize: 40, color: TINTA, textAlign: 'center', maxWidth: ancho * 0.95 }}>{d.etiqueta}</div>
          </div>
        );
      })}
    </div>
  );
};

// Impacto: una palabra gigante que cae y sacude la pantalla.
export const Impacto = ({ texto, y = 0.55 }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const e = spring({ frame: f, fps, config: { damping: 8, mass: 0.7, stiffness: 160 } });
  const sacude = f > 4 && f < 14 ? Math.sin(f * 3) * (14 - f) * 1.4 : 0;
  const largo = String(texto || '').length;
  const tam = Math.max(90, Math.min(190, 1500 / Math.max(5, largo)));
  return (
    <div style={{ position: 'absolute', top: height * y - tam, width, padding: '0 60px', boxSizing: 'border-box', textAlign: 'center',
      transform: `translate(${sacude}px, ${sacude * 0.6}px) scale(${interpolate(e, [0, 1], [2.6, 1])}) rotate(-3deg)`, opacity: Math.min(1, e * 2) }}>
      <span style={{ fontFamily: FUENTE, fontWeight: 700, fontSize: tam, lineHeight: 1.02, color: '#ffe14d', WebkitTextStroke: `10px ${TINTA}`,
        paintOrder: 'stroke', textShadow: `10px 12px 0 ${TINTA}`, textTransform: 'uppercase' }}>{texto}</span>
    </div>
  );
};

// Cortina circular para pasar de una escena a otra (en vez del fundido "3D").
export const Cortina = ({ color = '#1d1d2b' }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const r = interpolate(f, [0, 10], [0, Math.hypot(width, height) * 0.6], { extrapolateRight: 'clamp' });
  return (
    <svg width={width} height={height} style={{ position: 'absolute' }}>
      <defs><mask id="corte"><rect width={width} height={height} fill="#fff" /><circle cx={width / 2} cy={height * 0.58} r={r} fill="#000" /></mask></defs>
      {f < 10 ? <rect width={width} height={height} fill={color} mask="url(#corte)" /> : null}
    </svg>
  );
};

export { TINTA };
