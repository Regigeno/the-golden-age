import * as THREE from 'three';
import { RUG } from '../map/layout';
import { Province, WORLD } from '../map/world';
import { allied, atWar, hasTruce, isAsh } from '../sim/query';
import { GameState } from '../sim/types';
import { MapMode } from '../store/gameStore';

function jitter(id: number): number {
  const x = Math.sin(id * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
}

const OAK_A = new THREE.Color('#c39763');
const OAK_B = new THREE.Color('#a87c4b');
const RUG_BLUE = new THREE.Color('#6f8fb3');
const RUG_GREEN = new THREE.Color('#5f9478');
const RUG_FADE = new THREE.Color('#a8a593');
const DUNGEON = new THREE.Color('#2c2735');
const SLOT = new THREE.Color('#77707f');
const MOON = new THREE.Color('#ece9df');
const ASH = new THREE.Color('#7d7b78');
const NEUTRAL = new THREE.Color('#8e8778');

const TERRAIN: THREE.Color[] = WORLD.provinces.map((p: Province) => {
  const j = jitter(p.id);
  switch (p.zone) {
    case 'rug': {
      const d = Math.hypot((p.x - RUG.cx) / RUG.rx, (p.z - RUG.cz) / RUG.rz);
      const ring = Math.min(4, Math.floor(d * 5));
      const base = (ring % 2 === 0 ? RUG_BLUE : RUG_GREEN).clone();
      return base.lerp(RUG_FADE, 0.12 + ring * 0.06 + j * 0.1);
    }
    case 'dungeon':
      return DUNGEON.clone().offsetHSL(0, 0, j * 0.04);
    case 'slot':
      return SLOT.clone().offsetHSL(0, 0, (j - 0.5) * 0.06);
    case 'moon':
      return MOON.clone().offsetHSL(0, 0, -j * 0.05);
    default:
      return OAK_A.clone().lerp(OAK_B, j);
  }
});

const cache = new Map<string, THREE.Color>();
function countryColor(hex: string): THREE.Color {
  let c = cache.get(hex);
  if (!c) {
    c = new THREE.Color(hex);
    cache.set(hex, c);
  }
  return c;
}

const DIPLO = {
  self: new THREE.Color('#4cc26a'),
  ally: new THREE.Color('#4a8fe0'),
  enemy: new THREE.Color('#d9453a'),
  truce: new THREE.Color('#d9b84a'),
  other: NEUTRAL,
};

/** Writes the display colour of a province into `out`. */
export function provinceColor(game: GameState, prov: number, mode: MapMode, out: THREE.Color): THREE.Color {
  out.copy(TERRAIN[prov]);
  const ash = isAsh(game, prov);
  if (ash) out.lerp(ASH, 0.75);
  const owner = game.owner[prov];
  if (mode === 'terrain' || !owner) return out;
  if (mode === 'political') {
    return out.lerp(countryColor(game.countries[owner].color), ash ? 0.45 : 0.8);
  }
  const me = game.playerId;
  const tint =
    owner === me
      ? DIPLO.self
      : atWar(game, me, owner)
        ? DIPLO.enemy
        : allied(game, me, owner)
          ? DIPLO.ally
          : hasTruce(game, me, owner)
            ? DIPLO.truce
            : DIPLO.other;
  return out.lerp(tint, 0.8);
}
