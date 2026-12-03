import { useState } from 'react';
import { Html, Line } from '@react-three/drei';
import { PROVINCE_DEFS, PROVINCE_MAP, TERRAIN_MODIFIERS } from '../data/mapProvinces';
import { canEnterProvince } from '../sim/engine';
import { useGameStore } from '../store/gameStore';

export function ProvinceLayer() {
  const provinces = useGameStore((s) => s.provinces);
  const factions = useGameStore((s) => s.factions);
  const playerFactionId = useGameStore((s) => s.playerFactionId);
  const mapMode = useGameStore((s) => s.mapMode);
  const selectedProvinceId = useGameStore((s) => s.selectedProvinceId);
  const selectedArmyId = useGameStore((s) => s.selectedArmyId);
  const armies = useGameStore((s) => s.armies);
  const nukeTargetingMode = useGameStore((s) => s.nukeTargetingMode);
  const selectProvince = useGameStore((s) => s.selectProvince);
  const detonateNuke = useGameStore((s) => s.detonateNuke);

  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const player = factions[playerFactionId];
  const selectedArmy = selectedArmyId ? armies.find((a) => a.id === selectedArmyId) : null;
  const movableTargets =
    selectedArmy && player
      ? PROVINCE_MAP[selectedArmy.provinceId].adjacent.filter((nid) =>
          canEnterProvince(player, nid)
        )
      : [];

  return (
    <group>
      {/* Adjacency Network Lines */}
      {PROVINCE_DEFS.map((def) =>
        def.adjacent.map((adjId) => {
          if (def.id > adjId) return null;
          const other = PROVINCE_MAP[adjId];
          if (!other) return null;
          const isHighlighted =
            selectedProvinceId === def.id ||
            selectedProvinceId === adjId ||
            (selectedArmy &&
              ((selectedArmy.provinceId === def.id && movableTargets.includes(adjId)) ||
                (selectedArmy.provinceId === adjId && movableTargets.includes(def.id))));

          return (
            <Line
              key={`${def.id}-${adjId}`}
              points={[
                [def.x, def.y + 0.08, def.z],
                [other.x, other.y + 0.08, other.z],
              ]}
              color={isHighlighted ? '#fbbf24' : '#a8a29e'}
              lineWidth={isHighlighted ? 2.4 : 0.8}
              transparent
              opacity={isHighlighted ? 0.85 : 0.22}
            />
          );
        })
      )}

      {/* 3D Province Territory Tiles */}
      {PROVINCE_DEFS.map((def) => {
        const pState = provinces[def.id];
        if (!pState) return null;
        const owner = pState.ownerId ? factions[pState.ownerId] : null;
        const isSelected = selectedProvinceId === def.id;
        const isHovered = hoveredId === def.id;
        const isMovableTarget = movableTargets.includes(def.id);

        let tileColor = '#57534e';
        if (mapMode === 'political') {
          tileColor = owner ? owner.color : '#57534e';
        } else if (mapMode === 'terrain') {
          tileColor = TERRAIN_MODIFIERS[def.terrain].color;
        } else if (mapMode === 'diplomacy' && player) {
          if (!owner) tileColor = '#44403c';
          else if (owner.id === player.id) tileColor = '#2563eb';
          else if (player.allies.includes(owner.id)) tileColor = '#16a34a';
          else if (player.atWarWith.includes(owner.id)) tileColor = '#dc2626';
          else tileColor = '#78716c';
        }

        if (pState.nuked) {
          tileColor = '#292524';
        }

        return (
          <group key={def.id} position={[def.x, def.y, def.z]}>
            {/* Clickable Territory Disc */}
            <mesh
              receiveShadow
              castShadow
              onClick={(e) => {
                e.stopPropagation();
                if (nukeTargetingMode) {
                  detonateNuke(def.id);
                } else {
                  selectProvince(def.id);
                }
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredId(def.id);
                document.body.style.cursor = nukeTargetingMode ? 'crosshair' : 'pointer';
              }}
              onPointerOut={() => {
                setHoveredId((prev) => (prev === def.id ? null : prev));
                document.body.style.cursor = 'auto';
              }}
            >
              <cylinderGeometry args={[def.radius * 0.82, def.radius * 0.88, 0.12, 6]} />
              <meshStandardMaterial
                color={tileColor}
                roughness={pState.nuked ? 0.98 : 0.72}
                metalness={0.1}
                emissive={
                  nukeTargetingMode && isHovered
                    ? '#ef4444'
                    : isMovableTarget
                    ? '#f59e0b'
                    : isSelected
                    ? '#fbbf24'
                    : '#000000'
                }
                emissiveIntensity={
                  nukeTargetingMode && isHovered ? 0.65 : isMovableTarget ? 0.45 : isSelected ? 0.35 : 0
                }
              />
            </mesh>

            {/* Selection / Movable Target Ring */}
            {(isSelected || isHovered || isMovableTarget) && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
                <ringGeometry args={[def.radius * 0.85, def.radius * 0.96, 24]} />
                <meshBasicMaterial
                  color={
                    nukeTargetingMode && isHovered
                      ? '#ef4444'
                      : isMovableTarget
                      ? '#fbbf24'
                      : isSelected
                      ? '#fef08a'
                      : '#e7e5e4'
                  }
                />
              </mesh>
            )}

            {/* Capital Citadel (Stacked Encyclopedia / Block Fortress) */}
            {pState.isCapital && owner && !pState.nuked && (
              <group position={[0.42, 0.16, -0.35]}>
                <mesh castShadow>
                  <boxGeometry args={[0.42, 0.24, 0.34]} />
                  <meshStandardMaterial color={owner.accentColor} roughness={0.6} />
                </mesh>
                <mesh position={[0, 0.22, 0]} castShadow>
                  <boxGeometry args={[0.26, 0.22, 0.24]} />
                  <meshStandardMaterial color={owner.color} roughness={0.5} />
                </mesh>
              </group>
            )}

            {/* Block Fortification Markers */}
            {pState.fortLevel > 0 && !pState.nuked && (
              <mesh position={[-0.48, 0.14, 0.38]} castShadow>
                <boxGeometry args={[0.28, 0.16 + pState.fortLevel * 0.08, 0.28]} />
                <meshStandardMaterial color="#d6d3d1" roughness={0.7} />
              </mesh>
            )}

            {/* 1994 Bonfire Glow */}
            {pState.hasBonfire && (
              <group position={[0, 0.16, 0]}>
                <mesh>
                  <coneGeometry args={[0.28, 0.55, 8]} />
                  <meshBasicMaterial color="#f97316" />
                </mesh>
                <pointLight color="#fb923c" intensity={2.2} distance={5} />
              </group>
            )}

            {/* Scorched Nuclear Crater Ring */}
            {pState.nuked && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.075, 0]}>
                <ringGeometry args={[0.35, 0.85, 20]} />
                <meshBasicMaterial color="#a8a29e" transparent opacity={0.65} />
              </mesh>
            )}

            {/* Compact Province Name Label on Hover or Selection */}
            {(isHovered || isSelected || def.isMoon) && (
              <Html position={[0, 0.72, 0]} center distanceFactor={14} style={{ pointerEvents: 'none' }}>
                <div className="px-2 py-0.5 rounded bg-stone-950/90 border border-amber-500/40 text-[11px] font-semibold text-stone-100 whitespace-nowrap shadow-lg">
                  {def.name}
                  {owner && (
                    <span className="ml-1.5 text-[10px] opacity-80" style={{ color: owner.accentColor }}>
                      ({owner.shortName})
                    </span>
                  )}
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}
