import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { WORLD } from '../map/world';
import { useStore } from '../store/gameStore';
import { Armies } from './Armies';
import { CameraRig } from './CameraRig';
import { Labels } from './Labels';
import { ProvinceMap } from './ProvinceMap';
import { Room } from './Room';
import { Seats } from './Seats';

function NukeBlast() {
  const game = useStore((s) => s.game)!;
  useStore((s) => s.version);
  const mesh = useRef<THREE.Mesh>(null);
  const started = useRef(-1);
  const seen = useRef(game.lastNuke?.serial ?? 0);
  const serial = game.lastNuke?.serial ?? 0;

  useEffect(() => {
    if (serial !== seen.current) {
      seen.current = serial;
      started.current = performance.now();
    }
  }, [serial]);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const t = started.current < 0 ? 2 : (performance.now() - started.current) / 1600;
    if (t >= 1 || !game.lastNuke) {
      m.visible = false;
      return;
    }
    const p = WORLD.provinces[game.lastNuke.prov];
    m.visible = true;
    m.position.set(p.x, p.y + 0.5, p.z);
    m.scale.setScalar(1 + t * 9);
    (m.material as THREE.MeshBasicMaterial).opacity = 1 - t;
  });

  return (
    <mesh ref={mesh} visible={false} raycast={() => null}>
      <sphereGeometry args={[1, 24, 16]} />
      <meshBasicMaterial color="#ffffff" transparent depthWrite={false} />
    </mesh>
  );
}

export function GameScene() {
  return (
    <div className="absolute inset-0" onContextMenu={(e) => e.preventDefault()}>
      <Canvas
        camera={{ position: [-4, 58, 44], fov: 38, near: 0.5, far: 400 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ camera }) => camera.lookAt(-4, 0, 2)}
      >
        <color attach="background" args={['#15120f']} />
        <ambientLight intensity={1.15} />
        <hemisphereLight args={['#fff6e0', '#5b4a3a', 0.7]} />
        <directionalLight position={[-20, 60, -30]} intensity={1.3} color="#fff1d6" />
        <directionalLight position={[30, 40, 40]} intensity={0.45} />
        <Room />
        <ProvinceMap />
        <Seats />
        <Labels />
        <Armies />
        <NukeBlast />
        <CameraRig />
      </Canvas>
    </div>
  );
}
