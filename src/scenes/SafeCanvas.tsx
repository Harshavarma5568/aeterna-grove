import type { ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import ErrorBoundary from '@/components/ErrorBoundary';
import { useIsMobile, useWebGL } from '@/utils/webgl';

// Renders the 3D canvas, or the fallback when WebGL is missing or the scene throws.
export default function SafeCanvas({ children, fallback, camera, className }: { children: ReactNode; fallback: ReactNode; camera?: { position: [number, number, number]; fov: number }; className?: string }) {
  const ok = useWebGL();
  const mobile = useIsMobile();
  if (!ok) return <>{fallback}</>;
  return (
    <ErrorBoundary fallback={<>{fallback}</>}>
      <Canvas className={className} dpr={mobile ? [1, 1.25] : [1, 1.75]} camera={camera ?? { position: [0, 0, 7], fov: 35 }} gl={{ antialias: !mobile, alpha: true }}>
        {children}
      </Canvas>
    </ErrorBoundary>
  );
}
