import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import SafeCanvas from './SafeCanvas';

type V2 = [number, number];
export interface SceneNode { key: string; x: number; depth: number; parentKey?: string; label: string; color: string; dim: boolean; hidden: number; }

function Branch({ from, to }: { from: V2; to: V2 }) {
  const m = useRef<THREE.Mesh>(null!);
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  useFrame((_, dt) => { const t = Math.min(1, m.current.scale.y + dt * 1.8); m.current.scale.y = t; m.current.position.y = (len * t) / 2; });
  return (
    <group position={[from[0], from[1], 0]} rotation={[0, 0, Math.atan2(-dx, dy)]}>
      <mesh ref={m} scale={[1, 0.001, 1]}><cylinderGeometry args={[0.04, 0.04, len, 8]} /><meshStandardMaterial color="#E6B94F" emissive="#E6B94F" emissiveIntensity={0.3} transparent opacity={0.85} /></mesh>
    </group>
  );
}

function Rig({ cy, dist, zoom }: { cy: number; dist: number; zoom: number }) {
  const { camera, controls } = useThree();
  useEffect(() => {
    camera.position.set(0, cy, dist);
    const c = controls as unknown as { target: THREE.Vector3; update: () => void } | null;
    if (c) { c.target.set(0, cy, 0); c.update(); }
  }, [cy, dist, camera, controls]);
  useFrame(() => { const cam = camera as THREE.PerspectiveCamera; cam.zoom += (zoom - cam.zoom) * 0.12; cam.updateProjectionMatrix(); });
  return null;
}

export interface TreeSceneProps { nodes: SceneNode[]; width: number; maxDepth: number; selectedKey: string | null; highlightKey: string | null; zoom: number; onSelect: (k: string) => void; onHover: (k: string | null) => void; fallback: React.ReactNode; }

export default function TreeScene(p: TreeSceneProps) {
  const pos = useMemo(() => { const m = new Map<string, V2>(); p.nodes.forEach((n) => m.set(n.key, [(n.x - p.width / 2) * 1.7, -n.depth * 1.9])); return m; }, [p.nodes, p.width]);
  const dist = Math.max(9, p.width * 1.25 + 5, p.maxDepth * 1.6);
  return (
    <SafeCanvas fallback={p.fallback} camera={{ position: [0, 0, dist], fov: 50 }}>
      <ambientLight intensity={1} /><directionalLight position={[4, 6, 8]} intensity={2} /><pointLight position={[0, 2, 6]} intensity={20} color="#E6B94F" />
      <OrbitControls makeDefault enableDamping minAzimuthAngle={-0.8} maxAzimuthAngle={0.8} minPolarAngle={Math.PI / 2 - 0.5} maxPolarAngle={Math.PI / 2 + 0.5} screenSpacePanning minDistance={4} maxDistance={70} />
      <Rig cy={(-p.maxDepth * 1.9) / 2} dist={dist} zoom={p.zoom} />
      {p.nodes.map((n) => { const a = n.parentKey ? pos.get(n.parentKey) : undefined; return a ? <Branch key={`b-${n.key}`} from={a} to={pos.get(n.key)!} /> : null; })}
      {p.nodes.map((n) => {
        const [x, y] = pos.get(n.key)!;
        const sel = p.selectedKey === n.key, hl = p.highlightKey === n.key;
        return (
          <group key={n.key} position={[x, y, 0]} scale={sel || hl ? 1.2 : 1}>
            <mesh onClick={(e) => { e.stopPropagation(); p.onSelect(n.key); }} onPointerOver={(e) => { e.stopPropagation(); p.onHover(n.key); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { p.onHover(null); document.body.style.cursor = ''; }}>
              <sphereGeometry args={[0.46, 28, 28]} />
              <meshStandardMaterial color={n.color} roughness={0.35} metalness={0.15} transparent opacity={n.dim ? 0.18 : 1} emissive={hl ? '#E6B94F' : n.color} emissiveIntensity={hl ? 0.9 : 0.12} />
            </mesh>
            {(sel || hl) && <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.66, 0.035, 12, 48]} /><meshBasicMaterial color="#E6B94F" /></mesh>}
            {n.hidden > 0 && <Html center position={[0, -0.85, 0]} pointerEvents="none"><span style={{ background: '#E6B94F', color: '#03271D', fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 99, opacity: n.dim ? 0.3 : 1 }}>+{n.hidden}</span></Html>}
            <Html center pointerEvents="none" zIndexRange={[10, 0]}><span style={{ color: '#fff', fontWeight: 700, fontSize: 12, opacity: n.dim ? 0.3 : 1, textShadow: '0 1px 2px rgba(0,0,0,.5)' }}>{n.label}</span></Html>
          </group>
        );
      })}
    </SafeCanvas>
  );
}
