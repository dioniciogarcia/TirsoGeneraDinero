import React from 'react';
import {
  AbsoluteFill, Audio, Img, Sequence, interpolate, random, spring, staticFile,
  useCurrentFrame, useVideoConfig,
} from 'remotion';
import { Cerebro, Moleculas, Termometro, Vapor, Brillo, Chispas } from './Graficos';
import { Barras, Comparacion, Cortina, Estrellas, FondoPlano, Impacto, Lista, Objeto2D, TINTA } from './Plano';

const FUENTE = 'TirsoFuente';
const ENTRADA = 10; // fotogramas de transición entre escenas

export const PALETAS = {
  calida: { arriba: '#1c120b', abajo: '#4a2f19', luz: 'rgba(232,150,70,0.35)', particula: '#ffcf8a' },
  noche: { arriba: '#04070f', abajo: '#0f1d3d', luz: 'rgba(90,130,255,0.25)', particula: '#cfe0ff' },
  neon: { arriba: '#07041a', abajo: '#1b0f3d', luz: 'rgba(130,90,255,0.35)', particula: '#d9ccff' },
  fria: { arriba: '#0b1118', abajo: '#24323f', luz: 'rgba(140,200,255,0.22)', particula: '#e2f2ff' },
  verde: { arriba: '#06120c', abajo: '#14331f', luz: 'rgba(90,220,140,0.25)', particula: '#d2ffe2' },
};

const FILTROS = {
  normal: 'none',
  dorado: 'sepia(1) saturate(3.2) hue-rotate(-12deg) brightness(1.15)',
  gris: 'grayscale(1) brightness(0.75)',
  apagado: 'brightness(0.35) saturate(0.3)',
  recuerdo: 'sepia(0.65) contrast(0.95) brightness(1.06)',
};

const seg = (s, fps) => Math.round(s * fps);

// ---------------------------------------------------------------------------
// Fondo: degradado, luz central, viñeta y partículas que flotan.
// ---------------------------------------------------------------------------
const Fondo = ({ paleta = 'calida', semilla = 1 }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const p = PALETAS[paleta] || PALETAS.calida;
  const puntos = new Array(38).fill(0).map((_, i) => {
    const x = random(`x${semilla}${i}`) * width;
    const vel = 0.15 + random(`v${semilla}${i}`) * 0.5;
    const y = (random(`y${semilla}${i}`) * height - f * vel * 2 + height * 4) % height;
    const r = 1.5 + random(`r${semilla}${i}`) * 4;
    const o = 0.15 + 0.45 * Math.abs(Math.sin(f / 40 + i));
    return <circle key={i} cx={x} cy={y} r={r} fill={p.particula} opacity={o} />;
  });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${p.arriba} 0%, ${p.abajo} 100%)` }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 58%, ${p.luz} 0%, rgba(0,0,0,0) 55%)` }} />
      <svg width={width} height={height} style={{ position: 'absolute', filter: 'blur(1px)' }}>{puntos}</svg>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)' }} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Objeto ilustrado (PNG recortado) con entrada, acercamiento lento y flotación.
// ---------------------------------------------------------------------------
const Objeto = ({ src, variante = 'normal', tam = 0.7, y = 0.58, x = 0.5, camara = 'acercar', duracion }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const entra = spring({ frame: f, fps, config: { damping: 16, mass: 0.8 } });
  const lento = interpolate(f, [0, duracion], camara === 'alejar' ? [1.08, 1] : [1, 1.08]);
  const flota = Math.sin(f / 22) * 8;
  const lado = Math.min(width, height) * tam;
  return (
    <div style={{
      position: 'absolute', left: width * x - lado / 2, top: height * y - lado / 2 + flota + (1 - entra) * 60,
      width: lado, height: lado, transform: `scale(${(0.88 + 0.12 * entra) * lento})`, opacity: entra,
    }}>
      <div style={{
        position: 'absolute', left: '15%', right: '15%', bottom: '2%', height: '9%', borderRadius: '50%',
        background: 'radial-gradient(ellipse, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 70%)',
      }} />
      <Img src={staticFile(src)} style={{
        width: '100%', height: '100%', objectFit: 'contain', filter: `${FILTROS[variante] || 'none'} drop-shadow(0 30px 40px rgba(0,0,0,0.45))`,
      }} />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Número grande que cuenta hacia arriba, dentro de una cápsula oscura.
// ---------------------------------------------------------------------------
const formatear = (n, decimales, idioma) => {
  const texto = n.toLocaleString(idioma === 'en' ? 'en-US' : 'es-ES', {
    minimumFractionDigits: decimales, maximumFractionDigits: decimales, useGrouping: 'always',
  });
  return texto;
};

const Numero = ({ valor, prefijo = '', sufijo = '', decimales = 0, y = 0.36, idioma = 'es', plano = false }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const entra = spring({ frame: f - 4, fps, config: { damping: 14 } });
  const avance = interpolate(f, [4, 4 + fps * 0.9], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (t) => 1 - Math.pow(1 - t, 3) });
  const llega = 4 + Math.round(fps * 0.9);
  const sacudida = f >= llega && f < llega + 8 ? Math.sin((f - llega) * 2.6) * (8 - (f - llega)) * 1.6 : 0;
  return (
    <div style={{ position: 'absolute', top: height * y, width, display: 'flex', justifyContent: 'center', transform: `translateX(${sacudida}px)` }}>
      <div style={{
        transform: `scale(${0.7 + 0.3 * entra})`, opacity: entra, padding: '10px 34px 16px', borderRadius: 26,
        background: plano ? '#fff' : 'rgba(18,12,8,0.78)', border: plano ? `7px solid ${TINTA}` : '1.5px solid rgba(255,255,255,0.12)',
        boxShadow: plano ? `10px 12px 0 ${TINTA}` : '0 20px 50px rgba(0,0,0,0.45)', color: plano ? TINTA : '#ffe7c7', fontFamily: FUENTE, fontWeight: 700,
        display: 'flex', alignItems: 'baseline', gap: 12, whiteSpace: 'nowrap',
      }}>
        <span style={{ fontSize: 128, letterSpacing: -2 }}>{prefijo}{formatear(valor * avance, decimales, idioma)}</span>
        {sufijo ? <span style={{ fontSize: 58 }}>{sufijo}</span> : null}
      </div>
    </div>
  );
};

// Capa: un segundo objeto que brota encima del principal (por ejemplo, un hongo sobre una hormiga).
const Capa = ({ src, x = 0.5, y = 0.42, tam = 0.35, retraso = 0 }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const crece = spring({ frame: f - retraso, fps, config: { damping: 12, mass: 1.2 } });
  const lado = Math.min(width, height) * tam;
  return (
    <div style={{ position: 'absolute', left: width * x - lado / 2, top: height * y - lado, width: lado, height: lado,
      transformOrigin: '50% 100%', transform: `scale(${crece}) rotate(${Math.sin(f / 18) * 2}deg)`, opacity: Math.min(1, crece * 2) }}>
      <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'contain', filter: 'drop-shadow(0 0 30px rgba(255,150,60,0.55))' }} />
    </div>
  );
};

// Etiqueta con el nombre de un concepto ("Reacción de Maillard").
const Etiqueta = ({ texto, y = 0.33, retraso = 0, plano = false }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const entra = spring({ frame: f - retraso, fps, config: { damping: 13 } });
  return (
    <div style={{ position: 'absolute', top: height * y, width, display: 'flex', justifyContent: 'center' }}>
      <div style={{
        transform: `translateY(${(1 - entra) * 30}px) rotate(${(1 - entra) * -4}deg)`, opacity: entra,
        padding: '12px 30px', borderRadius: 16, background: plano ? '#ffe14d' : 'rgba(40,28,14,0.88)', color: plano ? TINTA : '#ffd38a',
        border: plano ? `6px solid ${TINTA}` : '2px solid rgba(255,200,120,0.55)', fontFamily: FUENTE, fontWeight: 700, fontSize: 54,
        boxShadow: plano ? `8px 9px 0 ${TINTA}` : '0 12px 30px rgba(0,0,0,0.4)', whiteSpace: 'nowrap',
      }}>{texto}</div>
    </div>
  );
};

// Íconos redondos que aparecen cuando la voz dice cada palabra.
const Iconos = ({ items, y = 0.6 }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const n = items.length;
  const lado = Math.min(300, (width * 0.86) / n - 30);
  return (
    <div style={{ position: 'absolute', top: height * y - lado / 2, width, display: 'flex', justifyContent: 'center', gap: 34 }}>
      {items.map((it, i) => {
        const e = spring({ frame: f - seg(it.en || 0, fps), fps, config: { damping: 11, mass: 0.7 } });
        const activo = f >= seg(it.en || 0, fps) && (i === n - 1 || f < seg(items[i + 1].en || 0, fps));
        return (
          <div key={i} style={{
            width: lado, height: lado, borderRadius: '50%', overflow: 'hidden', transform: `scale(${e * (activo ? 1.08 : 0.94)})`,
            opacity: Math.min(1, e * 1.4), background: 'radial-gradient(circle at 50% 40%, #5a3a1f, #1a0f08)',
            border: `6px solid ${activo ? '#ffc970' : 'rgba(255,201,112,0.45)'}`,
            boxShadow: activo ? '0 0 50px rgba(255,190,90,0.55)' : '0 10px 30px rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Img src={staticFile(it.objeto)} style={{ width: '86%', height: '86%', objectFit: 'contain' }} />
          </div>
        );
      })}
    </div>
  );
};

// Pregunta o frase grande en el centro.
const TextoGrande = ({ texto, y = 0.55 }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const e = spring({ frame: f, fps, config: { damping: 15 } });
  return (
    <div style={{ position: 'absolute', top: height * y - 160, width, padding: '0 90px', boxSizing: 'border-box', textAlign: 'center' }}>
      <div style={{ fontFamily: FUENTE, fontWeight: 700, fontSize: 92, lineHeight: 1.12, color: '#fff', opacity: e,
        transform: `scale(${0.9 + 0.1 * e})`, textShadow: '0 8px 40px rgba(0,0,0,0.6)' }}>{texto}</div>
    </div>
  );
};

// Cierre: logo grande, "Sígueme" y crédito de imágenes.
const Cierre = ({ logo, texto = 'Sígueme', subtitulo = '', credito = '' }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const e = spring({ frame: f, fps, config: { damping: 14 } });
  const b = spring({ frame: f - 8, fps, config: { damping: 10 } });
  const lado = Math.min(width, height) * 0.42;
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      {logo ? (
        <div style={{ width: lado, height: lado, transform: `scale(${e}) rotate(${(1 - e) * -20}deg)`, marginTop: height * 0.08,
          filter: 'drop-shadow(0 0 40px rgba(255,255,255,0.25))' }}>
          <Img src={staticFile(logo)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        </div>
      ) : null}
      <div style={{ marginTop: 50, transform: `scale(${b})`, padding: '18px 54px', borderRadius: 60, background: '#ff3b5c',
        color: '#fff', fontFamily: FUENTE, fontWeight: 700, fontSize: 64, boxShadow: '0 15px 40px rgba(255,59,92,0.45)' }}>{texto}</div>
      {subtitulo ? <div style={{ marginTop: 22, opacity: b, color: 'rgba(255,255,255,0.85)', fontFamily: FUENTE, fontSize: 44 }}>{subtitulo}</div> : null}
      {credito ? <div style={{ position: 'absolute', bottom: 60, color: 'rgba(255,255,255,0.45)', fontFamily: FUENTE, fontSize: 26 }}>{credito}</div> : null}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Escena: fondo + contenido. Entra con un fundido y un pequeño zoom.
// ---------------------------------------------------------------------------
const Escena = ({ e, plan, indice }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const duracion = seg(e.fin - e.ini, fps) + ENTRADA;
  const entra = interpolate(f, [0, ENTRADA], [0, 1], { extrapolateRight: 'clamp' });
  // El gancho entra con un zoom rápido; las demás escenas, con uno suave.
  const zoom = indice === 0
    ? interpolate(f, [0, 12], [1.28, 1], { extrapolateRight: 'clamp', easing: (t) => 1 - Math.pow(1 - t, 3) })
    : interpolate(f, [0, ENTRADA], [1.06, 1], { extrapolateRight: 'clamp' });
  // Golpe de cámara en la palabra más fuerte.
  const inicioEscena = indice === 0 ? e.ini : e.ini - ENTRADA / fps;
  const golpeF = e.enfasis_en !== undefined ? seg(e.enfasis_en - inicioEscena, fps) : -999;
  const golpe = interpolate(f, [golpeF, golpeF + 3, golpeF + 16], [1, 1.075, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const flash = indice === 0 ? interpolate(f, [0, 5], [0.85, 0], { extrapolateRight: 'clamp' }) : 0;
  const conNumero = e.numero && e.numero.valor !== undefined;
  const yObjeto = conNumero || e.etiqueta ? 0.62 : 0.58;
  const plano = plan.estilo === '2d';
  const especial = ['comparacion', 'lista', 'barras', 'impacto'].includes(e.tipo);
  return (
    <AbsoluteFill style={{ opacity: indice === 0 || plano ? 1 : entra, transform: `scale(${zoom * golpe})` }}>
      {plano ? <FondoPlano paleta={e.fondo} semilla={indice + 1} /> : <Fondo paleta={e.fondo} semilla={indice + 1} />}
      {e.efecto === 'brillo' ? <Brillo y={yObjeto} /> : null}
      {e.grafico === 'cerebro' && !especial ? <Cerebro resaltar={e.resaltar} duracion={duracion} plano={plano} /> : null}
      {e.grafico === 'termometro' ? <Termometro valor={e.numero ? e.numero.valor : 100} maximo={e.maximo || 250} /> : null}
      {e.objeto && e.tipo !== 'iconos' && !especial ? (plano ? (
        <Objeto2D src={e.objeto} variante={e.variante} accion={e.accion || 'rebote'} duracion={duracion}
          tam={e.grafico === 'termometro' ? 0.5 : (e.tam || 0.66)} x={e.grafico === 'termometro' ? 0.62 : 0.5} y={yObjeto} />
      ) : (
        <Objeto src={e.objeto} variante={e.variante} camara={e.camara} duracion={duracion}
          tam={e.grafico === 'termometro' ? 0.5 : (e.tam || 0.7)} x={e.grafico === 'termometro' ? 0.62 : 0.5} y={yObjeto} />
      )) : null}
      {e.tipo === 'comparacion' ? <Comparacion izquierda={e.izquierda} derecha={e.derecha} etiquetas={e.etiquetas || []} /> : null}
      {e.tipo === 'lista' ? <Lista items={e.items || []} inicio={inicioEscena} /> : null}
      {e.tipo === 'barras' ? <Barras datos={e.datos || []} sufijo={e.sufijo || ''} idioma={plan.idioma} /> : null}
      {e.tipo === 'impacto' ? <Impacto texto={e.texto} /> : null}
      {plano && (e.efecto === 'estrellas' || e.efecto === 'chispas') && !especial ? <Estrellas y={yObjeto} /> : null}
      {e.capa && e.capa.objeto ? <Capa src={e.capa.objeto} x={e.capa.x || 0.5} y={e.capa.y || yObjeto - 0.06} tam={e.capa.tam || 0.34}
        retraso={seg(e.capa.en !== undefined ? e.capa.en - (indice === 0 ? e.ini : e.ini - ENTRADA / fps) : 0.4, fps)} /> : null}
      {e.tipo === 'iconos' ? <Iconos items={(e.iconos || []).map((it) => ({ ...it, en: it.en - e.ini }))} /> : null}
      {e.efecto === 'vapor' ? <Vapor y={yObjeto} /> : null}
      {e.efecto === 'moleculas' || e.grafico === 'moleculas' ? <Moleculas y={yObjeto} /> : null}
      {e.efecto === 'chispas' && !plano ? <Chispas /> : null}
      {e.variante === 'recuerdo' ? <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 55%, rgba(255,210,150,0) 40%, rgba(70,40,10,0.55) 100%)' }} /> : null}
      {conNumero && !especial ? <Numero {...e.numero} idioma={plan.idioma} plano={plano} y={e.grafico === 'termometro' ? 0.3 : 0.36} /> : null}
      {e.etiqueta && !especial ? <Etiqueta texto={e.etiqueta} plano={plano} retraso={seg(e.etiqueta_en ? e.etiqueta_en - inicioEscena : 0.2, fps)} y={conNumero ? 0.47 : 0.36} /> : null}
      {plano && indice > 0 ? <Cortina /> : null}
      {e.tipo === 'texto' ? <TextoGrande texto={e.texto} /> : null}
      {flash > 0 ? <AbsoluteFill style={{ background: '#fff', opacity: flash }} /> : null}
      {e.tipo === 'cierre' ? <Cierre logo={plan.logo && plan.logo.archivo} texto={e.texto || 'Sígueme'} subtitulo={e.subtitulo} credito={plan.credito} /> : null}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Subtítulos: dos líneas arriba; la palabra que suena lleva un recuadro de
// "selección", las dichas van en blanco fuerte y las que vienen, tenues.
// ---------------------------------------------------------------------------
const armarBloques = (palabras, maxLinea = 21) => {
  const bloques = [];
  let actual = null;
  palabras.forEach((p, i) => {
    if (!actual) actual = { desde: i, lineas: [[]], largo: 0 };
    let linea = actual.lineas[actual.lineas.length - 1];
    const largo = linea.reduce((s, k) => s + palabras[k].texto.length + 1, 0);
    if (largo + p.texto.length > maxLinea && linea.length) {
      if (actual.lineas.length === 2) {
        bloques.push(actual);
        actual = { desde: i, lineas: [[]] };
      } else actual.lineas.push([]);
      linea = actual.lineas[actual.lineas.length - 1];
    }
    linea.push(i);
    if (/[.?!:]$/.test(p.texto) && i < palabras.length - 1) {
      bloques.push(actual);
      actual = null;
    }
  });
  if (actual) bloques.push(actual);
  return bloques;
};

const Subtitulos = ({ palabras, y = 0.165, plano = false }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = f / fps;
  const bloques = React.useMemo(() => armarBloques(palabras), [palabras]);
  let b = 0;
  for (let i = 0; i < bloques.length; i++) if (palabras[bloques[i].desde].ini - 0.12 <= t) b = i;
  const bloque = bloques[b];
  if (!bloque) return null;
  const inicioBloque = palabras[bloque.desde].ini - 0.12;
  const entra = interpolate(t, [inicioBloque, inicioBloque + 0.15], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  let actual = -1;
  palabras.forEach((p, i) => { if (p.ini <= t) actual = i; });
  return (
    <div style={{ position: 'absolute', top: height * y, width, textAlign: 'center', opacity: entra, transform: `translateY(${(1 - entra) * 12}px)` }}>
      {bloque.lineas.map((linea, li) => (
        <div key={li} style={{ display: 'flex', justifyContent: 'center', columnGap: 18, marginBottom: 8 }}>
          {linea.map((k) => {
            const p = palabras[k];
            const dicha = k <= actual;
            const suena = k === actual && t <= p.fin + 0.35;
            return (
              <span key={k} style={plano ? {
                position: 'relative', fontFamily: FUENTE, fontSize: 74, lineHeight: 1.2, fontWeight: 700, padding: '0 10px', borderRadius: 14,
                color: suena ? TINTA : '#ffffff', background: suena ? '#ffe14d' : 'transparent',
                WebkitTextStroke: suena ? '0' : `7px ${TINTA}`, paintOrder: 'stroke', opacity: dicha ? 1 : 0.85,
                transform: suena ? 'scale(1.08) rotate(-2deg)' : 'none', display: 'inline-block',
              } : {
                position: 'relative', fontFamily: FUENTE, fontSize: 70, lineHeight: 1.18,
                fontWeight: dicha ? 700 : 500, color: dicha ? '#ffffff' : 'rgba(255,255,255,0.55)',
                textShadow: '0 3px 14px rgba(0,0,0,0.65)', padding: '0 6px',
              }}>
                {p.texto}
                {suena && !plano ? (
                  <span style={{ position: 'absolute', inset: '2px -4px', border: '3px solid #5b8cff', borderRadius: 4 }}>
                    {[[-7, -7], [-7, 'r'], ['b', -7], ['b', 'r']].map(([a, c], z) => (
                      <span key={z} style={{
                        position: 'absolute', width: 11, height: 11, background: '#fff', border: '2px solid #5b8cff', borderRadius: 2,
                        top: a === 'b' ? undefined : a, bottom: a === 'b' ? -7 : undefined,
                        left: c === 'r' ? undefined : c, right: c === 'r' ? -7 : undefined,
                      }} />
                    ))}
                  </span>
                ) : null}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const Marca = ({ logo }) => {
  const { width } = useVideoConfig();
  if (!logo || !logo.archivo) return null;
  const lado = width * (logo.tam || 0.12);
  return (
    <Img src={staticFile(logo.archivo)} style={{
      position: 'absolute', top: 70, left: 56, width: lado * 1.9, height: lado, objectFit: 'contain', objectPosition: 'left center', opacity: logo.opacidad || 0.92,
      filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.5))',
    }} />
  );
};

// Barra fina de progreso abajo.
const Progreso = () => {
  const f = useCurrentFrame();
  const { durationInFrames, width } = useVideoConfig();
  return <div style={{ position: 'absolute', bottom: 0, left: 0, height: 8, width: (f / durationInFrames) * width, background: 'linear-gradient(90deg,#ffb347,#ff3b5c)' }} />;
};

export const Video = ({ plan }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (!plan) return <AbsoluteFill style={{ background: '#000' }} />;
  const escenas = plan.escenas || [];
  const sonidos = plan.sonidos || [];
  const ultima = escenas.length ? escenas[escenas.length - 1] : null;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <style>{`@font-face { font-family: '${FUENTE}'; src: url('${staticFile('BeVietnamPro-Medium.ttf')}'); font-weight: 500; }
@font-face { font-family: '${FUENTE}'; src: url('${staticFile('BeVietnamPro-Bold.ttf')}'); font-weight: 700; }`}</style>
      {escenas.map((e, i) => {
        const desde = Math.max(0, seg(e.ini, fps) - (i === 0 ? 0 : ENTRADA));
        const hasta = i === escenas.length - 1 ? durationInFrames : seg(escenas[i + 1].ini, fps) + 2;
        return (
          <Sequence key={i} from={desde} durationInFrames={Math.max(1, hasta - desde)}>
            <Escena e={e} plan={plan} indice={i} />
          </Sequence>
        );
      })}
      <Sequence from={0} durationInFrames={ultima && ultima.tipo === 'cierre' ? Math.max(1, seg(ultima.ini, fps) - ENTRADA) : durationInFrames}>
        <Marca logo={plan.logo} />
      </Sequence>
      <Subtitulos palabras={plan.palabras || []} plano={plan.estilo === '2d'} />
      <Progreso />
      {plan.audio && plan.audio.voz ? <Audio src={staticFile(plan.audio.voz)} /> : null}
      {plan.audio && plan.audio.musica ? (
        <Audio src={staticFile(plan.audio.musica)} volume={(fr) => interpolate(fr, [0, 20, durationInFrames - 40, durationInFrames], [0, plan.audio.volumen_musica || 0.12, plan.audio.volumen_musica || 0.12, 0], { extrapolateRight: 'clamp' })} />
      ) : null}
      {sonidos.map((s, i) => (
        <Sequence key={`s${i}`} from={Math.max(0, seg(s.en, fps))} durationInFrames={fps * 2}>
          <Audio src={staticFile(s.archivo)} volume={s.volumen || 0.4} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
