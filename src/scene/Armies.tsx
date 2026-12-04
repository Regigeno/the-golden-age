import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Flag, Swords } from 'lucide-react';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { WORLD } from '../map/world';
import { Archetype, Army, GameState } from '../sim/types';
import { useStore } from '../store/gameStore';

const tmp = new THREE.Vector3();

function armyPosition(army: Army, slot: number, count: number, out: THREE.Vector3): THREE.Vector3 {
  const a = WORLD.provinces[army.prov];
  out.set(a.x, a.y, a.z);
  if (army.path.length > 0 && army.progress > 0) {
    const b = WORLD.provinces[army.path[0]];
    out.lerp(tmp.set(b.x, b.y, b.z), Math.min(1, army.progress));
  } else if (count > 1) {
    const angle = (slot / count) * Math.PI * 2 + 0.6;
    out.x += Math.cos(angle) * 0.85;
    out.z += Math.sin(angle) * 0.85;
  }
  return out;
}

function Figure({ archetype, color }: { archetype: Archetype; color: string }) {
  const mat = <meshStandardMaterial color={color} roughness={0.55} />;
  switch (archetype) {
    case 'shell':
      return (
        <group>
          <mesh position={[0, 0.12, 0]} scale={[1, 0.75, 1]}>
            <sphereGeometry args={[0.62, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {mat}
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.68, 0.68, 0.14, 16]} />
            <meshStandardMaterial color="#f1e9c9" />
          </mesh>
        </group>
      );
    case 'car':
    case 'junk':
      return (
        <group>
          <mesh position={[0, 0.3, 0]}>
            <boxGeometry args={[1.25, 0.32, 0.62]} />
            {mat}
          </mesh>
          <mesh position={[-0.1, 0.56, 0]}>
            <boxGeometry args={[0.55, 0.26, 0.5]} />
            <meshStandardMaterial color={archetype === 'junk' ? '#5c4a3a' : '#1d1f24'} />
          </mesh>
          {[-0.4, 0.4].map((x) =>
            [-0.33, 0.33].map((z) => (
              <mesh key={`${x}${z}`} position={[x, 0.17, z]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.17, 0.17, 0.12, 10]} />
                <meshStandardMaterial color="#15161a" />
              </mesh>
            )),
          )}
        </group>
      );
    case 'plush':
      return (
        <group>
          <mesh position={[0, 0.5, 0]}>
            <sphereGeometry args={[0.5, 14, 12]} />
            {mat}
          </mesh>
          <mesh position={[0, 1.08, 0]}>
            <sphereGeometry args={[0.34, 12, 10]} />
            {mat}
          </mesh>
          {[-0.24, 0.24].map((x) => (
            <mesh key={x} position={[x, 1.38, 0]}>
              <sphereGeometry args={[0.13, 8, 8]} />
              {mat}
            </mesh>
          ))}
        </group>
      );
    case 'kaiju':
      return (
        <group>
          <mesh position={[0, 0.8, 0]}>
            <coneGeometry args={[0.55, 1.6, 8]} />
            {mat}
          </mesh>
          <mesh position={[0, 0.25, -0.6]} rotation={[Math.PI / 2.4, 0, 0]}>
            <coneGeometry args={[0.24, 1, 6]} />
            {mat}
          </mesh>
        </group>
      );
    case 'animal':
      return (
        <group>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[1, 0.5, 0.5]} />
            {mat}
          </mesh>
          <mesh position={[0.55, 0.82, 0]}>
            <boxGeometry args={[0.36, 0.36, 0.36]} />
            {mat}
          </mesh>
          {[-0.35, 0.35].map((x) => (
            <mesh key={x} position={[x, 0.14, 0]}>
              <boxGeometry args={[0.16, 0.28, 0.4]} />
              <meshStandardMaterial color="#3a2c22" />
            </mesh>
          ))}
        </group>
      );
    case 'raider':
      return (
        <group>
          <mesh position={[0, 0.55, 0]}>
            <coneGeometry args={[0.42, 1.1, 6]} />
            {mat}
          </mesh>
          <mesh position={[0, 1.2, 0]}>
            <sphereGeometry args={[0.24, 10, 8]} />
            <meshStandardMaterial color="#c9c4a8" />
          </mesh>
        </group>
      );
    default:
      return (
        <group>
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.46, 0.5, 0.16, 14]} />
            {mat}
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.2, 0.32, 0.95, 12]} />
            {mat}
          </mesh>
          <mesh position={[0, 1.24, 0]}>
            <sphereGeometry args={[0.25, 12, 10]} />
            {archetype === 'prosthetic' ? <meshStandardMaterial color="#d8d2c4" /> : mat}
          </mesh>
        </group>
      );
  }
}

function ArmyToken({ army, game, slot, count, selected }: { army: Army; game: GameState; slot: number; count: number; selected: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const mounted = useRef(false);
  const target = useRef(new THREE.Vector3());
  const country = game.countries[army.owner];
  const mine = army.owner === game.playerId;

  useFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;
    armyPosition(army, slot, count, target.current);
    if (!mounted.current) {
      group.position.copy(target.current);
      mounted.current = true;
    } else {
      group.position.lerp(target.current, 1 - Math.exp(-delta * 7));
    }
  });

  return (
    <group ref={ref}>
      <Figure archetype={country.archetype} color={country.color} />
      {selected && (
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.95, 1.15, 28]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      )}
      <Html center position={[0, 2.5, 0]} zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
        <button
          type="button"
          className={`army-badge ${selected ? 'army-badge-selected' : ''} ${mine ? 'army-badge-mine' : ''}`}
          style={{ background: country.color }}
          onClick={(e) => {
            e.stopPropagation();
            useStore.getState().selectArmy(army.id);
          }}
          onContextMenu={(e) => e.preventDefault()}
          title={`${country.name}: ${Math.round(army.troops)} troops`}
        >
          {army.inBattle && <Swords size={12} strokeWidth={2.5} />}
          {army.retreating && <Flag size={12} strokeWidth={2.5} />}
          <span>{Math.round(army.troops)}</span>
        </button>
      </Html>
    </group>
  );
}

export function Armies() {
  const game = useStore((s) => s.game)!;
  useStore((s) => s.version);
  const selectedId = useStore((s) => s.selectedArmy);

  const slots = new Map<number, number>();
  const counts = new Map<number, number>();
  for (const a of game.armies) counts.set(a.prov, (counts.get(a.prov) ?? 0) + 1);

  const selected = game.armies.find((a) => a.id === selectedId);
  const route = useMemo(() => {
    if (!selected || selected.path.length === 0) return null;
    const pts: [number, number, number][] = [];
    const start = armyPosition(selected, 0, 1, new THREE.Vector3());
    pts.push([start.x, start.y + 0.25, start.z]);
    for (const p of selected.path) {
      const prov = WORLD.provinces[p];
      pts.push([prov.x, prov.y + 0.25, prov.z]);
    }
    return pts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, selected?.path.length, selected?.path[selected.path.length - 1], selected?.prov]);

  return (
    <group>
      {game.armies.map((army) => {
        const slot = slots.get(army.prov) ?? 0;
        slots.set(army.prov, slot + 1);
        return <ArmyToken key={army.id} army={army} game={game} slot={slot} count={counts.get(army.prov) ?? 1} selected={army.id === selectedId} />;
      })}
      {route && route.length > 1 && <Line points={route} color="#f2c94c" lineWidth={4} raycast={() => null} />}
      {route && (
        <mesh position={[route[route.length - 1][0], route[route.length - 1][1], route[route.length - 1][2]]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <ringGeometry args={[0.5, 0.75, 24]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      )}
    </group>
  );
}
