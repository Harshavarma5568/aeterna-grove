import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';

const rnd = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

function Leaf({ i }: { i: number }) {
  const ref = useRef<THREE.Mesh>(null!);
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.bezierCurveTo(0.45, 0.3, 0.45, 0.95, 0, 1.5); s.bezierCurveTo(-0.45, 0.95, -0.45, 0.3, 0, 0);
    return new THREE.ShapeGeometry(s);
  }, []);
  useFrame((_, dt) => { ref.current.rotation.z += dt * (0.15 + rnd(i, 1) * 0.3); ref.current.rotation.y += dt * 0.4; });
  const side = i % 2 === 0 ? -1 : 1;
  return (
    <Float speed={1 + rnd(i, 2)} floatIntensity={1.4} rotationIntensity={0.6}>
      <mesh ref={ref} geometry={geo} position={[side * (1.6 + rnd(i, 3) * 2.4), (rnd(i, 4) - 0.5) * 4.2, -1 + rnd(i, 5) * 1.5]} scale={0.25 + rnd(i, 6) * 0.3}>
        <meshStandardMaterial color={i % 3 === 0 ? '#E6B94F' : '#13864B'} side={THREE.DoubleSide} roughness={0.6} />
      </mesh>
    </Float>
  );
}

export default function Leaves({ count = 10 }: { count?: number }) {
  return <>{Array.from({ length: count }, (_, i) => <Leaf key={i} i={i} />)}</>;
}
