import { useMemo } from 'react';
import * as THREE from 'three';
import { BED, BOOKCASE, CURTAIN_FOOT, DESK, DRESSER, HAMPER, MOON, RADIATOR, ROOM, Rect, TOY_CHEST } from '../map/layout';

const WALL_H = 34;
const ROOM_W = ROOM.x1 - ROOM.x0;
const ROOM_D = ROOM.z1 - ROOM.z0;

function center(r: Rect): [number, number] {
  return [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
}

function Box({ rect, y0 = 0, y1, color, opacity = 1 }: { rect: Rect; y0?: number; y1: number; color: string; opacity?: number }) {
  const [cx, cz] = center(rect);
  return (
    <mesh position={[cx, (y0 + y1) / 2, cz]} raycast={() => null}>
      <boxGeometry args={[rect.x1 - rect.x0, y1 - y0, rect.z1 - rect.z0]} />
      <meshStandardMaterial color={color} roughness={0.8} transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} />
    </mesh>
  );
}

function plaidTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#7d2a2a';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(20,40,70,0.55)';
  ctx.fillRect(0, 0, 64, 18);
  ctx.fillRect(0, 0, 18, 64);
  ctx.fillStyle = 'rgba(240,230,200,0.45)';
  ctx.fillRect(0, 40, 64, 4);
  ctx.fillRect(40, 0, 4, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function Dresser() {
  const [cx, cz] = center(DRESSER);
  const pulls: [number, number][] = [];
  for (let row = 0; row < 4; row++) for (const dz of [-4.5, 4.5]) pulls.push([4.2 + row * 6, cz + dz]);
  return (
    <group>
      <Box rect={DRESSER} y1={27} color="#553621" />
      <mesh position={[cx, 27.3, cz]} raycast={() => null}>
        <boxGeometry args={[5.8, 0.6, 16.8]} />
        <meshStandardMaterial color="#472c1a" roughness={0.7} />
      </mesh>
      {[1.6, 7.6, 13.6, 19.6].map((y) => (
        <mesh key={y} position={[DRESSER.x1 + 0.06, y + 2.6, cz]} raycast={() => null}>
          <boxGeometry args={[0.12, 5.2, 15]} />
          <meshStandardMaterial color="#63402a" roughness={0.75} />
        </mesh>
      ))}
      {pulls.map(([y, z], i) => (
        <mesh key={i} position={[DRESSER.x1 + 0.35, y, z]} raycast={() => null}>
          <sphereGeometry args={[0.42, 12, 10]} />
          <meshStandardMaterial color="#b5933f" metalness={0.7} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function ToyChest() {
  const [cx, cz] = center(TOY_CHEST);
  return (
    <group>
      <Box rect={TOY_CHEST} y1={6.5} color="#ece7da" />
      <mesh position={[cx, 6.9, cz]} raycast={() => null}>
        <boxGeometry args={[6.5, 0.8, 11.5]} />
        <meshStandardMaterial color="#f4f0e6" roughness={0.6} />
      </mesh>
      {[-3.5, 3.5].map((dz) => (
        <mesh key={dz} position={[TOY_CHEST.x1 + 0.1, 5.6, cz + dz]} raycast={() => null}>
          <boxGeometry args={[0.2, 1.2, 0.8]} />
          <meshStandardMaterial color="#b5933f" metalness={0.7} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function Radiator() {
  const fins = [];
  for (let x = RADIATOR.x0 + 0.5; x < RADIATOR.x1; x += 1) fins.push(x);
  return (
    <group>
      {fins.map((x) => (
        <mesh key={x} position={[x, 3.8, -23]} raycast={() => null}>
          <boxGeometry args={[0.7, 6.6, 1.7]} />
          <meshStandardMaterial color="#8d8f92" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[1, 0.6, -23]} raycast={() => null}>
        <boxGeometry args={[18, 0.5, 1.2]} />
        <meshStandardMaterial color="#6f7174" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  );
}

function Window() {
  const slats = [];
  for (let y = 13; y < 27; y += 1.1) slats.push(y);
  return (
    <group position={[1, 0, ROOM.z0 + 0.15]}>
      <mesh position={[0, 19.5, 0]} raycast={() => null}>
        <planeGeometry args={[19, 15]} />
        <meshBasicMaterial color="#cfe6f5" />
      </mesh>
      {slats.map((y) => (
        <mesh key={y} position={[0, y, 0.15]} raycast={() => null}>
          <boxGeometry args={[19, 0.5, 0.12]} />
          <meshStandardMaterial color="#f6f4ee" roughness={0.6} />
        </mesh>
      ))}
      {[
        [0, 27.4, 20.4, 0.9],
        [0, 11.6, 20.4, 0.9],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.2]} raycast={() => null}>
          <boxGeometry args={[w, h, 0.4]} />
          <meshStandardMaterial color="#e9e4d8" />
        </mesh>
      ))}
      {[-9.9, 9.9].map((x) => (
        <mesh key={x} position={[x, 19.5, 0.2]} raycast={() => null}>
          <boxGeometry args={[0.9, 16.6, 0.4]} />
          <meshStandardMaterial color="#e9e4d8" />
        </mesh>
      ))}
    </group>
  );
}

function CurtainAndMoon() {
  return (
    <group>
      {/* The curtain is the only road from the floor to the shelf. */}
      <mesh position={[CURTAIN_FOOT.x - 0.4, 14, ROOM.z0 + 0.8]} raycast={() => null}>
        <boxGeometry args={[2.6, 28, 0.5]} />
        <meshStandardMaterial color="#9a6f6b" roughness={1} />
      </mesh>
      {[-1, 0, 1].map((k) => (
        <mesh key={k} position={[CURTAIN_FOOT.x - 0.4 + k * 0.8, 14, ROOM.z0 + 1.1]} raycast={() => null}>
          <cylinderGeometry args={[0.28, 0.34, 28, 8]} />
          <meshStandardMaterial color="#a87d77" roughness={1} />
        </mesh>
      ))}
      <mesh position={[MOON.cx, MOON.y - 0.2, MOON.cz]} raycast={() => null}>
        <cylinderGeometry args={[MOON.r + 0.25, MOON.r + 0.1, 0.4, 40]} />
        <meshStandardMaterial color="#f4f1e8" roughness={0.7} />
      </mesh>
      <mesh position={[MOON.cx, MOON.y - 1.6, ROOM.z0 + 1.2]} raycast={() => null}>
        <boxGeometry args={[1, 2.6, 2.4]} />
        <meshStandardMaterial color="#e0dbcf" />
      </mesh>
      <mesh position={[MOON.cx - 2.4, MOON.y + 0.9, MOON.cz - 2.9]} raycast={() => null}>
        <cylinderGeometry args={[0.7, 1, 1.8, 16]} />
        <meshStandardMaterial color="#6d6f73" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[MOON.cx - 2.4, MOON.y + 2.6, MOON.cz - 2.9]} raycast={() => null}>
        <sphereGeometry args={[1.1, 16, 12]} />
        <meshStandardMaterial color="#f7f3df" emissive="#fff4c4" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[MOON.cx + 2.2, MOON.y + 1.3, MOON.cz - 3.6]} rotation={[-0.25, 0, 0]} raycast={() => null}>
        <boxGeometry args={[2.4, 2.6, 0.2]} />
        <meshStandardMaterial color="#7a5a3a" />
      </mesh>
    </group>
  );
}

function Bookcase() {
  const [cx, cz] = center(BOOKCASE);
  const books = useMemo(() => {
    const palette = ['#9c3b34', '#35608f', '#3f7d58', '#c79a3b', '#6a4a86', '#b8673a', '#2f4d5c', '#8a8d52'];
    const out: { y: number; z: number; w: number; h: number; color: string }[] = [];
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (const [y0, tall] of [
      [0.6, 5.2],
      [7.2, 4.6],
      [13.4, 4.6],
    ]) {
      let z = BOOKCASE.z0 + 0.5;
      while (z < BOOKCASE.z1 - 1) {
        const w = 0.5 + rnd() * 0.9;
        out.push({ y: y0, z: z + w / 2, w, h: tall * (0.75 + rnd() * 0.25), color: palette[Math.floor(rnd() * palette.length)] });
        z += w + 0.05;
      }
    }
    return out;
  }, []);
  return (
    <group>
      <Box rect={{ ...BOOKCASE, x0: BOOKCASE.x0 + 0.6 }} y1={20} color="#6b4a2e" />
      {[0.3, 6.6, 12.8, 19.7].map((y) => (
        <mesh key={y} position={[cx, y, cz]} raycast={() => null}>
          <boxGeometry args={[3.6, 0.5, 16.2]} />
          <meshStandardMaterial color="#7a5636" />
        </mesh>
      ))}
      {books.map((b, i) => (
        <mesh key={i} position={[BOOKCASE.x0 + 0.35, b.y + b.h / 2, b.z]} raycast={() => null}>
          <boxGeometry args={[0.7, b.h, b.w]} />
          <meshStandardMaterial color={b.color} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function Hamper() {
  return (
    <group position={[HAMPER.cx, 0, HAMPER.cz]}>
      <mesh position={[0, 3.6, 0]} raycast={() => null}>
        <cylinderGeometry args={[HAMPER.r, HAMPER.r * 0.85, 7.2, 20]} />
        <meshStandardMaterial color="#b89562" roughness={1} />
      </mesh>
      {[1.5, 3.6, 5.7].map((y) => (
        <mesh key={y} position={[0, y, 0]} raycast={() => null}>
          <torusGeometry args={[HAMPER.r * 0.95, 0.12, 6, 24]} />
          <meshStandardMaterial color="#8f6f44" />
        </mesh>
      ))}
    </group>
  );
}

function Desk() {
  const legs: [number, number][] = [
    [DESK.x0 + 0.5, DESK.z0 + 0.5],
    [DESK.x1 - 0.5, DESK.z0 + 0.5],
    [DESK.x0 + 0.5, DESK.z1 - 0.5],
    [DESK.x1 - 0.5, DESK.z1 - 0.5],
  ];
  return (
    <group>
      {legs.map(([x, z], i) => (
        <mesh key={i} position={[x, 5, z]} raycast={() => null}>
          <boxGeometry args={[0.7, 10, 0.7]} />
          <meshStandardMaterial color="#b08a57" />
        </mesh>
      ))}
      {/* The desktop is drawn as a ghost so the provinces beneath stay readable. */}
      <Box rect={DESK} y0={10} y1={10.6} color="#c9a36b" opacity={0.22} />
    </group>
  );
}

function Bed() {
  const plaid = useMemo(() => {
    const t = plaidTexture();
    t.repeat.set(14, 2);
    return t;
  }, []);
  // Posts stand at the far edge of the bed, short enough that they never tower over the rug.
  const posts: [number, number][] = [
    [BED.x0 + 0.4, BED.z1 - 0.6],
    [BED.x1 - 0.4, BED.z1 - 0.6],
  ];
  const [cx, cz] = center(BED);
  return (
    <group>
      {posts.map(([x, z], i) => (
        <mesh key={i} position={[x, 2.2, z]} raycast={() => null}>
          <cylinderGeometry args={[0.45, 0.55, 4.4, 12]} />
          <meshStandardMaterial color="#6b4a2e" />
        </mesh>
      ))}
      {/* Mattress and frame are ghosts: the Dungeon of Doom has to stay visible from above. */}
      <Box rect={BED} y0={5} y1={7.5} color="#d9d3c4" opacity={0.13} />
      <mesh position={[cx, 2.6, BED.z0]} raycast={() => null}>
        <planeGeometry args={[BED.x1 - BED.x0, 4.6]} />
        <meshStandardMaterial map={plaid} transparent opacity={0.5} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {[BED.x0, BED.x1].map((x) => (
        <mesh key={x} position={[x, 2.6, cz]} rotation={[0, Math.PI / 2, 0]} raycast={() => null}>
          <planeGeometry args={[BED.z1 - BED.z0, 4.6]} />
          <meshStandardMaterial color="#7d2a2a" transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function Walls() {
  return (
    <group>
      <mesh position={[0, WALL_H / 2, ROOM.z0 - 0.25]} raycast={() => null}>
        <boxGeometry args={[ROOM_W + 1, WALL_H, 0.5]} />
        <meshStandardMaterial color="#d9d2c3" roughness={1} />
      </mesh>
      {[ROOM.x0 - 0.25, ROOM.x1 + 0.25].map((x) => (
        <mesh key={x} position={[x, WALL_H / 2, 0]} raycast={() => null}>
          <boxGeometry args={[0.5, WALL_H, ROOM_D + 1]} />
          <meshStandardMaterial color="#cfc8b8" roughness={1} />
        </mesh>
      ))}
      {/* Skirting boards */}
      <mesh position={[0, 0.7, ROOM.z0 + 0.08]} raycast={() => null}>
        <boxGeometry args={[ROOM_W, 1.4, 0.16]} />
        <meshStandardMaterial color="#f3efe6" />
      </mesh>
      {[ROOM.x0 + 0.08, ROOM.x1 - 0.08].map((x) => (
        <mesh key={x} position={[x, 0.7, 0]} raycast={() => null}>
          <boxGeometry args={[0.16, 1.4, ROOM_D]} />
          <meshStandardMaterial color="#f3efe6" />
        </mesh>
      ))}
      {/* Closet door (north-east) and bedroom door (south-west) */}
      <mesh position={[ROOM.x1 - 0.05, 12, -18]} raycast={() => null}>
        <boxGeometry args={[0.3, 24, 9]} />
        <meshStandardMaterial color="#f1ede4" />
      </mesh>
      <mesh position={[ROOM.x1 - 0.3, 11, -14.6]} raycast={() => null}>
        <sphereGeometry args={[0.4, 10, 8]} />
        <meshStandardMaterial color="#b5933f" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[ROOM.x0 + 0.05, 12, 18.5]} raycast={() => null}>
        <boxGeometry args={[0.3, 24, 9]} />
        <meshStandardMaterial color="#e8e2d4" />
      </mesh>
      <mesh position={[ROOM.x0 + 0.3, 11, 15]} raycast={() => null}>
        <sphereGeometry args={[0.4, 10, 8]} />
        <meshStandardMaterial color="#b5933f" metalness={0.7} roughness={0.35} />
      </mesh>
    </group>
  );
}

export function Room() {
  return (
    <group>
      <mesh position={[0, -0.25, 0]} raycast={() => null}>
        <boxGeometry args={[ROOM_W + 1, 0.5, ROOM_D + 1]} />
        <meshStandardMaterial color="#8f6a40" roughness={0.9} />
      </mesh>
      <Walls />
      <Window />
      <Radiator />
      <Dresser />
      <ToyChest />
      <Bookcase />
      <Hamper />
      <Desk />
      <Bed />
      <CurtainAndMoon />
    </group>
  );
}
