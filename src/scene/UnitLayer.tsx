import { Html, Line } from '@react-three/drei';
import { PROVINCE_MAP } from '../data/mapProvinces';
import { Army } from '../sim/types';
import { useGameStore } from '../store/gameStore';

function UnitMesh({ archetype, color, accent }: { archetype: Army['archetype']; color: string; accent: string }) {
  switch (archetype) {
    case 'armored_shell':
      return (
        <group>
          <mesh castShadow position={[0, 0.14, 0]}>
            <sphereGeometry args={[0.28, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={color} roughness={0.4} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.29, 0.29, 0.08, 14]} />
            <meshStandardMaterial color={accent} roughness={0.6} />
          </mesh>
        </group>
      );
    case 'diecast_car':
    case 'junk_car':
      return (
        <group>
          <mesh castShadow position={[0, 0.12, 0]}>
            <boxGeometry args={[0.52, 0.14, 0.28]} />
            <meshStandardMaterial
              color={color}
              roughness={archetype === 'junk_car' ? 0.9 : 0.25}
              metalness={0.55}
            />
          </mesh>
          <mesh castShadow position={[-0.04, 0.23, 0]}>
            <boxGeometry args={[0.24, 0.11, 0.22]} />
            <meshStandardMaterial color={accent} roughness={0.3} />
          </mesh>
        </group>
      );
    case 'kaiju_giant':
      return (
        <group>
          <mesh castShadow position={[0, 0.32, 0]}>
            <coneGeometry args={[0.26, 0.64, 7]} />
            <meshStandardMaterial color={color} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.62, 0.08]}>
            <boxGeometry args={[0.22, 0.18, 0.28]} />
            <meshStandardMaterial color={accent} roughness={0.5} />
          </mesh>
        </group>
      );
    case 'plush_guard':
      return (
        <group>
          <mesh castShadow position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.24, 14, 14]} />
            <meshStandardMaterial color={color} roughness={0.95} />
          </mesh>
          <mesh castShadow position={[0, 0.44, 0]}>
            <sphereGeometry args={[0.16, 12, 12]} />
            <meshStandardMaterial color={accent} roughness={0.95} />
          </mesh>
        </group>
      );
    default:
      // plastic_infantry, bandit_raider, prosthetic_swarm
      return (
        <group>
          <mesh castShadow position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.14, 0.18, 0.42, 10]} />
            <meshStandardMaterial color={color} roughness={0.45} />
          </mesh>
          <mesh castShadow position={[0, 0.49, 0]}>
            <sphereGeometry args={[0.12, 10, 10]} />
            <meshStandardMaterial color={accent} roughness={0.4} />
          </mesh>
        </group>
      );
  }
}

export function UnitLayer() {
  const armies = useGameStore((s) => s.armies);
  const factions = useGameStore((s) => s.factions);
  const playerFactionId = useGameStore((s) => s.playerFactionId);
  const selectedArmyId = useGameStore((s) => s.selectedArmyId);
  const selectArmy = useGameStore((s) => s.selectArmy);
  const selectProvince = useGameStore((s) => s.selectProvince);

  // Offset multiple armies in the same province slightly so they don't overlap
  const provinceCounts: Record<string, number> = {};

  return (
    <group>
      {armies.map((army) => {
        const faction = factions[army.factionId];
        const origin = PROVINCE_MAP[army.provinceId];
        if (!faction || !origin) return null;

        const idxInProv = provinceCounts[army.provinceId] ?? 0;
        provinceCounts[army.provinceId] = idxInProv + 1;
        const offsetAngle = idxInProv * 2.1;
        const offsetDist = idxInProv === 0 ? 0 : 0.45;

        let x = origin.x + Math.cos(offsetAngle) * offsetDist;
        let y = origin.y + 0.08;
        let z = origin.z + Math.sin(offsetAngle) * offsetDist;

        const target = army.targetProvinceId ? PROVINCE_MAP[army.targetProvinceId] : null;
        if (target && army.moveProgress > 0) {
          const t = Math.min(1, army.moveProgress / 100);
          x = origin.x + (target.x - origin.x) * t;
          y = origin.y + 0.08 + (target.y - origin.y) * t;
          z = origin.z + (target.z - origin.z) * t;
        }

        const isSelected = selectedArmyId === army.id;
        const isPlayer = army.factionId === playerFactionId;

        return (
          <group key={army.id}>
            {/* Movement Order Arrow Line */}
            {target && (
              <Line
                points={[
                  [x, y + 0.15, z],
                  [target.x, target.y + 0.22, target.z],
                ]}
                color={isPlayer ? '#fbbf24' : faction.accentColor}
                lineWidth={2.2}
                dashed
                dashSize={0.25}
                gapSize={0.15}
              />
            )}

            <group
              position={[x, y, z]}
              onClick={(e) => {
                e.stopPropagation();
                if (isPlayer) {
                  selectArmy(isSelected ? null : army.id);
                } else {
                  selectProvince(army.provinceId);
                }
              }}
            >
              <UnitMesh
                archetype={army.archetype}
                color={faction.color}
                accent={faction.accentColor}
              />

              {/* Selection / Battle Ring */}
              {(isSelected || army.inBattle) && (
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
                  <ringGeometry args={[0.32, 0.42, 18]} />
                  <meshBasicMaterial color={army.inBattle ? '#ef4444' : '#fde047'} />
                </mesh>
              )}

              {/* Compact Strength Badge */}
              <Html position={[0, 0.72, 0]} center distanceFactor={15} style={{ pointerEvents: 'none' }}>
                <div
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold shadow border whitespace-nowrap ${
                    army.inBattle
                      ? 'bg-red-900/95 border-red-400 text-red-100 animate-pulse'
                      : isSelected
                      ? 'bg-amber-900/95 border-amber-300 text-amber-100'
                      : 'bg-stone-950/85 border-stone-600/70 text-stone-100'
                  }`}
                >
                  <span
                    className="inline-block w-1.5 h-1.5 rounded-full mr-1"
                    style={{ backgroundColor: faction.color }}
                  />
                  {army.strength}
                </div>
              </Html>
            </group>
          </group>
        );
      })}
    </group>
  );
}
