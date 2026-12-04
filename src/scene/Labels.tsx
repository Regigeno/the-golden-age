import { useMemo } from 'react';
import * as THREE from 'three';
import { ROOM } from '../map/layout';
import { WORLD } from '../map/world';
import { living } from '../sim/query';
import { useStore } from '../store/gameStore';

const textures = new Map<string, THREE.CanvasTexture>();
const W = 1024;
const H = 160;

function labelTexture(name: string): THREE.CanvasTexture {
  let texture = textures.get(name);
  if (texture) return texture;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const text = name.toUpperCase();
  let size = 110;
  const spacing = 0.12;
  const measure = () => {
    ctx.font = `700 ${size}px Georgia, 'Times New Roman', serif`;
    return ctx.measureText(text).width + text.length * size * spacing;
  };
  while (measure() > W - 40 && size > 20) size -= 4;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  let x = (W - measure()) / 2;
  for (const ch of text) {
    const w = ctx.measureText(ch).width;
    ctx.strokeStyle = 'rgba(15,10,6,0.85)';
    ctx.lineWidth = size * 0.16;
    ctx.strokeText(ch, x, H / 2);
    ctx.fillStyle = '#fbf6e9';
    ctx.fillText(ch, x, H / 2);
    x += w + size * spacing;
  }
  texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  textures.set(name, texture);
  return texture;
}

interface Label {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  width: number;
}

/** Country names laid flat across their territory, sized to the land they hold. */
export function Labels() {
  const game = useStore((s) => s.game)!;
  useStore((s) => s.version);
  const ownerVersion = game.ownerVersion;
  const names = living(game)
    .map((c) => c.name)
    .join('|');

  const labels = useMemo(() => {
    const out: Label[] = [];
    for (const c of living(game)) {
      let area = 0;
      let sx = 0;
      let sz = 0;
      let minX = Infinity;
      let maxX = -Infinity;
      for (const p of WORLD.provinces) {
        if (game.owner[p.id] !== c.id) continue;
        area += p.area;
        sx += p.x * p.area;
        sz += p.z * p.area;
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
      }
      if (area === 0) continue;
      const seat = WORLD.provinces[WORLD.regions[c.capital].seat];
      const y = seat.y;
      let x = seat.x;
      let z = seat.z;
      if (game.owner[seat.id] !== c.id) {
        // Capital is lost: put the name on whichever of our provinces is nearest the old centre.
        const cx = sx / area;
        const cz = sz / area;
        let best = Infinity;
        for (const p of WORLD.provinces) {
          if (game.owner[p.id] !== c.id || Math.abs(p.y - y) > 1) continue;
          const d = Math.hypot(p.x - cx, p.z - cz);
          if (d < best) {
            best = d;
            x = p.x;
            z = p.z;
          }
        }
      }
      const span = Math.max(4, maxX - minX);
      const width = Math.max(6, Math.min(13, Math.min(span + 1, 3.2 + Math.sqrt(area) * 0.45)));
      // Slide the name off the furniture and toward open floor, then keep it inside the room.
      const len = Math.hypot(x, z + 2) || 1;
      x -= (x / len) * 2.6;
      z -= ((z + 2) / len) * 1.4;
      x = Math.max(ROOM.x0 + width / 2 + 0.5, Math.min(ROOM.x1 - width / 2 - 0.5, x));
      z = Math.max(ROOM.z0 + 1.5, Math.min(ROOM.z1 - 1.5, z));
      out.push({ id: c.id, name: c.name, x, y, z, width });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, ownerVersion, names]);

  return (
    <group>
      {labels.map((l) => (
        <mesh key={l.id} position={[l.x, l.y + 0.16, l.z + 1.4]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null} renderOrder={5}>
          <planeGeometry args={[l.width, (l.width * H) / W]} />
          <meshBasicMaterial map={labelTexture(l.name)} transparent opacity={0.92} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
