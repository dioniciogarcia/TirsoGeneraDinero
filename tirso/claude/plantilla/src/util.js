import { Easing, interpolate } from 'remotion';

export const FPS = 30;
export const suave = Easing.bezier(0.45, 0, 0.2, 1);

// Interpola por segundos entre fotogramas clave [[t, valor], ...] con curva suave.
export const clave = (t, puntos) => {
  const ts = puntos.map((p) => p[0]);
  const vs = puntos.map((p) => p[1]);
  return interpolate(t, ts, vs, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: suave });
};

// Rebote de entrada (0 → 1) que empieza en el segundo `desde`.
export const pop = (t, desde, dur = 0.45) => {
  const x = Math.min(1, Math.max(0, (t - desde) / dur));
  if (x <= 0) return 0;
  const c = 1.70158 * 1.4;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};

export const entre = (t, a, b) => t >= a && t < b;
export const fundido = (t, a, b, f = 0.3) =>
  interpolate(t, [a - f, a, b - f, b], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

// Punto de una curva de Bézier cúbica.
export const bezier = (t, p0, p1, p2, p3) => {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
};

export const azar = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Formatea 3000000000 → "3.000.000.000".
export const miles = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const prog = (t, a, b) => lim((t - a) / (b - a));
export const mezcla = (c1, c2, p) => {
  const h = (c) => (c.startsWith('rgb') ? c.replace(/[^\d,]/g, '').split(',').map(Number) : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  const a = h(c1); const b = h(c2);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * p)).join(',')})`;
};
