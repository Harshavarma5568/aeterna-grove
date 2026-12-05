import { useMemo } from 'react';
import * as THREE from 'three';
export type PackKind = 'bottle' | 'jar' | 'pouch' | 'box';

function labelTexture(sub: string) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#F8F4E9'; g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#073D2B'; g.textAlign = 'center';
  g.font = '600 62px Georgia, serif'; g.fillText('AETERNA', 256, 92);
  g.fillStyle = '#C9972F'; g.fillRect(140, 112, 232, 4);
  g.fillStyle = '#073D2B'; g.font = '500 32px Georgia, serif';
  const words = sub.length > 22 ? sub.slice(0, 22) + '…' : sub;
  g.fillText(words, 256, 166);
  g.font = '400 24px sans-serif'; g.fillText('Cold pressed · Pure', 256, 214);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const BODY: [number, number][] = [[0, 0], [0.62, 0], [0.7, 0.08], [0.72, 0.3], [0.72, 1.5], [0.62, 1.9], [0.3, 2.2], [0.25, 2.5], [0.25, 2.8], [0.3, 2.85], [0, 2.85]];
const LIQ: [number, number][] = [[0, 0.04], [0.66, 0.04], [0.68, 0.3], [0.68, 1.45], [0.58, 1.8], [0.28, 2.05], [0, 2.05]];

export default function Pack3D({ color, kind, sub }: { color: string; kind: PackKind; sub: string }) {
  const tex = useMemo(() => labelTexture(sub), [sub]);
  const body = useMemo(() => new THREE.LatheGeometry(BODY.map(([x, y]) => new THREE.Vector2(x, y)), 48), []);
  const liq = useMemo(() => new THREE.LatheGeometry(LIQ.map(([x, y]) => new THREE.Vector2(x, y)), 48), []);
  const labelArc = (r: number, h: number, y: number) => (
    <mesh position={[0, y, 0]}>
      <cylinderGeometry args={[r, r, h, 48, 1, true, -Math.PI / 3, (2 * Math.PI) / 3]} />
      <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.7} />
    </mesh>
  );

  if (kind === 'bottle') {
    return (
      <group position={[0, -1.4, 0]}>
        <mesh geometry={body}><meshPhysicalMaterial color="#cfe9d8" transparent opacity={0.32} roughness={0.05} clearcoat={1} side={THREE.DoubleSide} /></mesh>
        <mesh geometry={liq}><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} roughness={0.25} /></mesh>
        <mesh position={[0, 2.95, 0]}><cylinderGeometry args={[0.31, 0.31, 0.24, 32]} /><meshStandardMaterial color="#C9972F" metalness={0.8} roughness={0.3} /></mesh>
        {labelArc(0.735, 0.95, 0.85)}
      </group>
    );
  }
  if (kind === 'jar') {
    return (
      <group position={[0, -0.8, 0]}>
        <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.95, 0.95, 1.6, 48]} /><meshPhysicalMaterial color="#d8efe0" transparent opacity={0.3} roughness={0.05} clearcoat={1} /></mesh>
        <mesh position={[0, 0.75, 0]}><cylinderGeometry args={[0.9, 0.9, 1.45, 48]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.28} roughness={0.35} /></mesh>
        <mesh position={[0, 1.7, 0]}><cylinderGeometry args={[0.98, 0.98, 0.22, 48]} /><meshStandardMaterial color="#C9972F" metalness={0.8} roughness={0.3} /></mesh>
        {labelArc(0.97, 0.85, 0.8)}
      </group>
    );
  }
  if (kind === 'pouch') {
    return (
      <group position={[0, -0.2, 0]}>
        <mesh><boxGeometry args={[1.5, 2.2, 0.55]} /><meshStandardMaterial color={color} roughness={0.55} /></mesh>
        <mesh position={[0, 1.08, 0]}><boxGeometry args={[1.52, 0.18, 0.57]} /><meshStandardMaterial color="#073D2B" roughness={0.6} /></mesh>
        <mesh position={[0, -0.1, 0.285]}><planeGeometry args={[1.2, 0.8]} /><meshStandardMaterial map={tex} roughness={0.7} /></mesh>
      </group>
    );
  }
  return (
    <group position={[0, -0.2, 0]}>
      <mesh><boxGeometry args={[1.7, 1.9, 1.1]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh>
      <mesh position={[0, 0, 0.56]}><planeGeometry args={[1.3, 0.85]} /><meshStandardMaterial map={tex} roughness={0.7} /></mesh>
    </group>
  );
}
