import { Html } from '@react-three/drei';
import { memo } from 'react';
import { WORLD } from '../map/world';
import { useStore } from '../store/gameStore';

interface SeatProps {
  x: number;
  y: number;
  z: number;
  color: string | null;
  fort: number;
  capital: boolean;
  ash: boolean;
}

const SeatMarker = memo(function SeatMarker({ x, y, z, color, fort, capital, ash }: SeatProps) {
  const height = 0.7 + fort * 0.4;
  const width = 0.8 + fort * 0.12;
  if (ash) {
    return (
      <group position={[x, y, z]}>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.7, 0.8, 0.24, 10]} />
          <meshStandardMaterial color="#4c4a48" roughness={1} />
        </mesh>
      </group>
    );
  }
  return (
    <group position={[x, y, z]}>
      {capital && (
        <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.95, 1.25, 5]} />
          <meshBasicMaterial color="#f2c94c" />
        </mesh>
      )}
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width, height, width]} />
        <meshStandardMaterial color={color ? '#e9e2cf' : '#9a9282'} roughness={0.8} />
      </mesh>
      <mesh position={[0, height + 0.3, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[width * 0.8, 0.6, 4]} />
        <meshStandardMaterial color={color ?? '#6f695c'} roughness={0.6} />
      </mesh>
      {fort >= 2 &&
        [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([dx, dz], i) => (
          <mesh key={i} position={[dx * width * 0.62, 0.3 + (fort - 2) * 0.15, dz * width * 0.62]}>
            <boxGeometry args={[0.3, 0.6 + (fort - 2) * 0.3, 0.3]} />
            <meshStandardMaterial color="#d5cdb8" />
          </mesh>
        ))}
    </group>
  );
});

export function Seats() {
  const game = useStore((s) => s.game)!;
  useStore((s) => s.version);
  return (
    <group>
      {WORLD.regions.map((region) => {
        const seat = WORLD.provinces[region.seat];
        if (region.zone === 'dungeon') {
          if (region.key !== 'dungeon_c') return null;
          return (
            <group key={region.id} position={[seat.x, 0, seat.z]}>
              <mesh position={[0, 0.45, 0]} rotation={[0, 0, -0.5]}>
                <coneGeometry args={[0.32, 0.9, 6]} />
                <meshStandardMaterial color="#9c1420" emissive="#5a0a10" emissiveIntensity={0.6} />
              </mesh>
              <mesh position={[0.3, 0.75, 0]}>
                <boxGeometry args={[0.42, 0.26, 0.24]} />
                <meshStandardMaterial color="#9c1420" emissive="#5a0a10" emissiveIntensity={0.6} />
              </mesh>
            </group>
          );
        }
        const owner = game.owner[region.seat];
        const siege = game.sieges[region.seat];
        return (
          <group key={region.id}>
            <SeatMarker
              x={seat.x}
              y={seat.y}
              z={seat.z}
              color={owner ? game.countries[owner].color : null}
              fort={game.forts[region.id]}
              capital={owner !== null && game.countries[owner].capital === region.id}
              ash={game.ashUntil[region.seat] > game.day}
            />
            {siege && (
              <Html center position={[seat.x, seat.y + 4.3, seat.z]} zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
                <div className="siege-badge">
                  <span>{owner ? 'Siege' : 'Settling'}</span>
                  <div className="siege-track">
                    <div className="siege-fill" style={{ width: `${Math.min(100, (siege.days / siege.needed) * 100)}%`, background: game.countries[siege.by]?.color }} />
                  </div>
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}
