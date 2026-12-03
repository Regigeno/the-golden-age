import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useGameStore } from '../store/gameStore';
import { RoomEnvironment } from './RoomEnvironment';
import { ProvinceLayer } from './ProvinceLayer';
import { UnitLayer } from './UnitLayer';

function NukeFlashEffect() {
  const lastNukeFlashAt = useGameStore((s) => s.lastNukeFlashAt);
  const lastNukePos = useGameStore((s) => s.lastNukePos);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!lastNukeFlashAt) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 1200);
    return () => clearTimeout(timer);
  }, [lastNukeFlashAt]);

  if (!visible || !lastNukePos) return null;

  return (
    <group position={lastNukePos}>
      <mesh>
        <sphereGeometry args={[2.2, 20, 20]} />
        <meshBasicMaterial color="#fef9c3" transparent opacity={0.75} />
      </mesh>
      <pointLight color="#ffffff" intensity={18} distance={18} />
    </group>
  );
}

export function BedroomScene() {
  return (
    <div className="w-full h-full">
      <Canvas
        shadows
        camera={{ position: [0, 14.5, 13.5], fov: 44, near: 0.2, far: 80 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={['#141210']} />
        <fog attach="fog" args={['#141210', 22, 48]} />

        {/* Warm afternoon blinds light + cool ceiling star ambient */}
        <ambientLight intensity={0.48} color="#d6e4ff" />
        <directionalLight
          position={[-10, 14, -8]}
          intensity={1.55}
          color="#fde68a"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-14}
          shadow-camera-right={14}
          shadow-camera-top={14}
          shadow-camera-bottom={-14}
        />
        <pointLight position={[-4.2, 6.2, -7.4]} intensity={1.1} color="#e0f2fe" distance={14} />

        <RoomEnvironment />
        <ProvinceLayer />
        <UnitLayer />
        <NukeFlashEffect />

        <OrbitControls
          enableDamping
          dampingFactor={0.08}
          minDistance={6}
          maxDistance={26}
          maxPolarAngle={Math.PI / 2.25}
          minPolarAngle={0.25}
          target={[0, 0.2, 0]}
        />
      </Canvas>
    </div>
  );
}
