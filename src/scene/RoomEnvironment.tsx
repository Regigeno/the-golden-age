import { useMemo } from 'react';
import * as THREE from 'three';

export function RoomEnvironment() {
  // Generate glow-in-the-dark plastic stars scattered overhead
  const stars = useMemo(() => {
    const arr: [number, number, number, number][] = [];
    for (let i = 0; i < 42; i++) {
      const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const z = (Math.sin(i * 78.233) * 43758.5453) % 1;
      arr.push([
        (Math.abs(x) - 0.5) * 26,
        9.5 + (i % 3) * 0.4,
        (Math.abs(z) - 0.5) * 22,
        0.12 + (i % 4) * 0.04,
      ]);
    }
    return arr;
  }, []);

  return (
    <group>
      {/* Varnished Oak Floorboards */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[26, 22]} />
        <meshStandardMaterial color="#7c5332" roughness={0.65} metalness={0.08} />
      </mesh>

      {/* Subtle Oak Plank Seam Lines */}
      {Array.from({ length: 13 }).map((_, idx) => (
        <mesh key={idx} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, -9 + idx * 1.5]}>
          <planeGeometry args={[26, 0.03]} />
          <meshBasicMaterial color="#4a2f1a" transparent opacity={0.45} />
        </mesh>
      ))}

      {/* Braided Oval Wool Rug (Slate Blue & Pine Green concentric rings) */}
      <group position={[0, -0.02, 0.2]} scale={[1.18, 1, 1.0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[5.1, 48]} />
          <meshStandardMaterial color="#2f4f4f" roughness={0.95} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow>
          <circleGeometry args={[3.9, 48]} />
          <meshStandardMaterial color="#3b5978" roughness={0.95} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]} receiveShadow>
          <circleGeometry args={[2.5, 48]} />
          <meshStandardMaterial color="#2b5245" roughness={0.95} />
        </mesh>
      </group>

      {/* WEST: Walnut Dresser Cliff + Brass Drawer Pulls */}
      <group position={[-9.6, 2.4, 1.2]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.6, 4.8, 7.2]} />
          <meshStandardMaterial color="#422616" roughness={0.6} />
        </mesh>
        {[-1.2, 0, 1.2].map((yOff, i) => (
          <group key={i} position={[1.34, yOff, 0]}>
            <mesh position={[0, 0, -1.6]}>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 1.6]}>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.25} />
            </mesh>
          </group>
        ))}
      </group>

      {/* NORTHWEST: White-Painted Wooden Toy Chest */}
      <group position={[-9.0, 1.15, -4.4]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.2, 2.3, 3.2]} />
          <meshStandardMaterial color="#e7e5e4" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[2.35, 0.2, 3.35]} />
          <meshStandardMaterial color="#d6d3d1" roughness={0.7} />
        </mesh>
      </group>

      {/* NORTH: Cast-Iron Radiator */}
      <group position={[0.9, 1.35, -8.3]}>
        {Array.from({ length: 12 }).map((_, i) => (
          <mesh key={i} position={[-2.75 + i * 0.5, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.26, 2.6, 0.9]} />
            <meshStandardMaterial color="#52525b" metalness={0.65} roughness={0.45} />
          </mesh>
        ))}
        <mesh position={[0, 1.1, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 6.2, 12]} />
          <meshStandardMaterial color="#3f3f46" metalness={0.7} roughness={0.4} />
        </mesh>
      </group>

      {/* NORTH-WEST UPPER: Window Frame + The Moon Pedestal Shelf */}
      <group position={[-4.2, 4.0, -7.4]}>
        {/* Pedestal Shelf */}
        <mesh castShadow receiveShadow position={[0, -0.15, 0]}>
          <cylinderGeometry args={[1.9, 1.7, 0.25, 32]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
        </mesh>
        {/* Heavy Globe-Lamp Base on the Moon */}
        <mesh position={[-0.9, 0.45, -0.7]} castShadow>
          <cylinderGeometry args={[0.35, 0.5, 0.9, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
        </mesh>
        {/* Curtain Rope / Ladder leading down to Morning Blinds Strip */}
        <mesh position={[0.4, -2.0, 0.8]} rotation={[0.35, 0, -0.08]}>
          <cylinderGeometry args={[0.04, 0.04, 4.4, 8]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.9} />
        </mesh>
      </group>

      {/* EAST: Low Bookcase with Picture Books & Encyclopedias */}
      <group position={[9.8, 1.75, 1.4]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.8, 3.5, 6.4]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.7} />
        </mesh>
        {['#b91c1c', '#1d4ed8', '#15803d', '#a16207', '#6d28d9', '#0f766e'].map((col, idx) => (
          <mesh key={idx} position={[-0.75, 0.6, -2.0 + idx * 0.78]} castShadow>
            <boxGeometry args={[0.5, 1.25, 0.55]} />
            <meshStandardMaterial color={col} roughness={0.8} />
          </mesh>
        ))}
      </group>

      {/* NORTHEAST: White Closet Door Frame */}
      <group position={[8.6, 2.8, -5.2]} rotation={[0, -0.35, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.3, 5.6, 3.0]} />
          <meshStandardMaterial color="#f5f5f4" roughness={0.75} />
        </mesh>
      </group>

      {/* SOUTHEAST: Small Wooden School Desk */}
      <group position={[7.4, 1.4, 6.9]}>
        <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 0.25, 2.1]} />
          <meshStandardMaterial color="#92623a" roughness={0.65} />
        </mesh>
        {[
          [-1.2, 0, -0.85],
          [1.2, 0, -0.85],
          [-1.2, 0, 0.85],
          [1.2, 0, 0.85],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]} castShadow>
            <boxGeometry args={[0.18, 2.4, 0.18]} />
            <meshStandardMaterial color="#6b4423" roughness={0.7} />
          </mesh>
        ))}
      </group>

      {/* SOUTH: Twin Bed & Plaid Dust-Ruffle (The Dungeon of Doom) */}
      <group position={[-0.2, 1.6, 8.9]}>
        {/* Mattress & Frame */}
        <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[8.8, 1.2, 3.4]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
        </mesh>
        {/* Plaid Dust-Ruffle sealing off the dark */}
        <mesh position={[0, -0.55, -1.65]} castShadow>
          <boxGeometry args={[8.8, 1.65, 0.12]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.95} />
        </mesh>
        {/* Dark void beneath bed */}
        <mesh position={[0, -0.9, 0]}>
          <boxGeometry args={[8.5, 1.2, 3.0]} />
          <meshBasicMaterial color="#090707" />
        </mesh>
        {/* Glowing Red T-Rex Eyes peering out from the Dungeon of Doom */}
        <mesh position={[-0.35, -1.25, -1.72]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <mesh position={[-0.12, -1.25, -1.72]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        {/* Bedposts */}
        {[-4.3, 4.3].map((bx, i) => (
          <mesh key={i} position={[bx, 0.8, -1.6]} castShadow>
            <cylinderGeometry args={[0.18, 0.2, 4.2, 12]} />
            <meshStandardMaterial color="#5c3a21" roughness={0.6} />
          </mesh>
        ))}
      </group>

      {/* Pale Green Glow-in-the-Dark Ceiling Stars */}
      {stars.map(([sx, sy, sz, size], idx) => (
        <mesh key={idx} position={[sx, sy, sz]} rotation={[Math.PI / 2, 0, idx]}>
          <circleGeometry args={[size, 5]} />
          <meshBasicMaterial color="#bef264" transparent opacity={0.75} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}
