import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import Pack3D from './Pack3D';
import Leaves from './Leaves';
import SafeCanvas from './SafeCanvas';
import ProductArt from '@/components/ProductArt';
import { categoryColor } from '@/domain/config';
import { useIsMobile, usePrefersReducedMotion } from '@/utils/webgl';

function Rotator({ children, auto = 0.35 }: { children: React.ReactNode; auto?: number }) {
  const g = useRef<THREE.Group>(null!);
  const reduced = usePrefersReducedMotion();
  useFrame((s, dt) => {
    if (!reduced) g.current.rotation.y += dt * auto;
    g.current.position.x += (s.pointer.x * 0.35 - g.current.position.x) * 0.05;
  });
  return <group ref={g}>{children}</group>;
}

function Lights() {
  return (<>
    <ambientLight intensity={0.8} /><directionalLight position={[3, 4, 5]} intensity={2.2} />
    <pointLight position={[-4, 1, 3]} intensity={30} color="#E6B94F" /><pointLight position={[3, -2, -2]} intensity={12} color="#13864B" />
  </>);
}

export function HeroScene({ category = 'groundnut' }: { category?: string }) {
  const mobile = useIsMobile();
  const reduced = usePrefersReducedMotion();
  return (
    <SafeCanvas fallback={<div className="grid h-full place-items-center"><ProductArt category={category} className="h-[70%] drop-shadow-2xl" /></div>}>
      <Lights />
      <Float speed={reduced ? 0 : 1.4} floatIntensity={0.6} rotationIntensity={0.15}><Rotator><Pack3D color={categoryColor(category)} kind="bottle" sub="Cold-Pressed Oil" /></Rotator></Float>
      {!reduced && <Sparkles count={mobile ? 20 : 60} scale={[8, 6, 4]} size={mobile ? 3 : 4} speed={0.4} color="#E6B94F" />}
      <Leaves count={reduced ? 0 : mobile ? 4 : 9} />
    </SafeCanvas>
  );
}

export function ProductViewer({ category, name }: { category: string; name: string }) {
  const reduced = usePrefersReducedMotion();
  return (
    <SafeCanvas fallback={<div className="grid h-full place-items-center"><ProductArt category={category} className="h-[80%] drop-shadow-xl" /></div>} camera={{ position: [0, 0, 6.5], fov: 35 }}>
      <Lights />
      <Float speed={reduced ? 0 : 1.2} floatIntensity={0.4} rotationIntensity={0.1}><Rotator auto={0.6}><Pack3D color={categoryColor(category)} kind="bottle" sub={name.replace('Cold-Pressed ', '')} /></Rotator></Float>
      {!reduced && <Sparkles count={18} scale={[5, 5, 3]} size={3} speed={0.3} color="#E6B94F" />}
    </SafeCanvas>
  );
}
