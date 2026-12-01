// 3D real con @remotion/three (Three.js): luces, materiales y cámara de verdad.
// Úsalo solo en los planos cuyo rendering_method sea "three". Va como una capa HTML encima o debajo
// de tus <Lienzo> SVG. Todo se anima con `t` (segundos), nunca con relojes propios de Three.js.
//
// Ejemplo de uso dentro de Video.jsx:
//   {entre(t, 30, 36) && <EscenaTres t={t} desde={30} />}
import React from 'react';
import { ThreeCanvas } from '@remotion/three';

export const Tres = ({ children, camara = { position: [0, 0, 6], fov: 40 }, fondo = 'transparent', style }) => (
  <ThreeCanvas width={1080} height={1920} camera={camara}
    style={{ position: 'absolute', inset: 0, background: fondo, ...style }}>
    {children}
  </ThreeCanvas>
);

// Escena de ejemplo: un planeta con luz lateral que gira y un objeto que orbita.
export const EscenaTres = ({ t, desde = 0, color = '#2a7fd4' }) => {
  const s = t - desde;
  return (
    <Tres>
      <ambientLight intensity={0.25} />
      <directionalLight position={[-4, 2, 5]} intensity={2.2} />
      <mesh rotation={[0.3, s * 1.5, 0]} position={[0, -0.4, 0]}>
        <sphereGeometry args={[1.5, 64, 64]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0.1} />
      </mesh>
      <mesh position={[Math.cos(s * 1.2) * 2.4, -0.4 + Math.sin(s * 1.2) * 0.5, Math.sin(s * 1.2) * 2.4]}>
        <sphereGeometry args={[0.25, 32, 32]} />
        <meshStandardMaterial color="#d9d9d9" roughness={0.9} />
      </mesh>
    </Tres>
  );
};
