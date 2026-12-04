import { Line } from '@react-three/drei';
import { ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { WORLD } from '../map/world';
import { launchNuke, orderMove } from '../sim/actions';
import { useStore } from '../store/gameStore';
import { provinceColor } from './colors';

const LIFT = 0.03;

interface Built {
  geometry: THREE.BufferGeometry;
  /** Province index of each triangle. */
  faceProvince: Int32Array;
  /** First vertex index of each province. */
  vertexStart: Int32Array;
  thin: THREE.BufferGeometry;
  regionSegments: [number, number, number][];
  outerSegments: [number, number, number][];
}

function build(): Built {
  const positions: number[] = [];
  const faces: number[] = [];
  const vertexStart = new Int32Array(WORLD.provinces.length + 1);
  for (const p of WORLD.provinces) {
    vertexStart[p.id] = positions.length / 3;
    for (let i = 1; i < p.poly.length - 1; i++) {
      for (const k of [0, i, i + 1]) positions.push(p.poly[k][0], p.y + LIFT, p.poly[k][1]);
      faces.push(p.id);
    }
  }
  vertexStart[WORLD.provinces.length] = positions.length / 3;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(positions.length), 3));
  const normals = new Float32Array(positions.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.computeBoundingSphere();

  const thinPositions: number[] = [];
  const regionSegments: [number, number, number][] = [];
  const outerSegments: [number, number, number][] = [];
  for (const e of WORLD.edges) {
    const y = e.y + LIFT;
    if (e.b < 0) {
      outerSegments.push([e.x1, y + 0.03, e.z1], [e.x2, y + 0.03, e.z2]);
      continue;
    }
    thinPositions.push(e.x1, y + 0.02, e.z1, e.x2, y + 0.02, e.z2);
    if (WORLD.provinces[e.a].region !== WORLD.provinces[e.b].region) {
      regionSegments.push([e.x1, y + 0.03, e.z1], [e.x2, y + 0.03, e.z2]);
    }
  }
  const thin = new THREE.BufferGeometry();
  thin.setAttribute('position', new THREE.Float32BufferAttribute(thinPositions, 3));
  return { geometry, faceProvince: Int32Array.from(faces), vertexStart, thin, regionSegments, outerSegments };
}

const BUILT = build();

export function ProvinceMap() {
  const game = useStore((s) => s.game)!;
  useStore((s) => s.version);
  const mapMode = useStore((s) => s.mapMode);
  const hover = useStore((s) => s.hoverProv);
  const selected = useStore((s) => s.selectedProv);
  const clickMode = useStore((s) => s.clickMode);
  const version = useStore((s) => s.version);
  const scratch = useRef(new THREE.Color());
  const ownerVersion = game.ownerVersion;

  useEffect(() => {
    const attr = BUILT.geometry.getAttribute('color') as THREE.BufferAttribute;
    const color = scratch.current;
    for (const p of WORLD.provinces) {
      provinceColor(game, p.id, mapMode, color);
      if (p.id === hover) color.offsetHSL(0, 0, 0.09);
      for (let v = BUILT.vertexStart[p.id]; v < BUILT.vertexStart[p.id + 1]; v++) attr.setXYZ(v, color.r, color.g, color.b);
    }
    attr.needsUpdate = true;
  }, [game, version, mapMode, hover]);

  const countrySegments = useMemo(() => {
    const out: [number, number, number][] = [];
    for (const e of WORLD.edges) {
      if (e.b < 0 || game.owner[e.a] === game.owner[e.b]) continue;
      const y = e.y + LIFT + 0.05;
      out.push([e.x1, y, e.z1], [e.x2, y, e.z2]);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, ownerVersion]);

  const selectedOutline = useMemo(() => {
    if (selected === null) return null;
    const p = WORLD.provinces[selected];
    const pts = p.poly.map(([x, z]) => [x, p.y + LIFT + 0.08, z] as [number, number, number]);
    pts.push(pts[0]);
    return pts;
  }, [selected]);

  const provinceAt = (e: ThreeEvent<MouseEvent>) => (e.faceIndex === undefined || e.faceIndex === null ? null : BUILT.faceProvince[e.faceIndex]);

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 5) return;
    const prov = provinceAt(e);
    if (prov === null) return;
    e.stopPropagation();
    const store = useStore.getState();
    if (store.clickMode === 'march' && store.selectedArmy !== null) {
      march(prov);
      return;
    }
    if (store.clickMode === 'nuke') {
      const ok = store.act((g) => launchNuke(g, g.playerId, prov));
      store.setClickMode('select');
      if (!ok) store.notify('No device is ready to launch.');
      return;
    }
    store.selectProvince(prov);
  };

  const march = (prov: number) => {
    const store = useStore.getState();
    const army = store.game?.armies.find((a) => a.id === store.selectedArmy);
    if (!army || army.owner !== store.game!.playerId) return;
    const ok = store.act((g) => orderMove(g, army, prov));
    if (!ok) store.notify(army.retreating ? 'This army is retreating and will not take orders.' : 'No route. You cannot cross neutral land, and the Moon needs the Curtain Climb.');
    if (store.clickMode === 'march') store.setClickMode('select');
  };

  const onContextMenu = (e: ThreeEvent<MouseEvent>) => {
    const prov = provinceAt(e);
    if (prov === null) return;
    e.stopPropagation();
    e.nativeEvent.preventDefault();
    const store = useStore.getState();
    if (store.clickMode === 'nuke') {
      store.setClickMode('select');
      return;
    }
    if (store.selectedArmy !== null) march(prov);
  };

  return (
    <group>
      <mesh
        geometry={BUILT.geometry}
        onClick={onClick}
        onContextMenu={onContextMenu}
        onPointerMove={(e) => {
          const prov = provinceAt(e);
          if (prov !== null) useStore.getState().setHover(prov);
        }}
        onPointerLeave={() => useStore.getState().setHover(null)}
      >
        <meshStandardMaterial vertexColors roughness={0.95} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      <lineSegments geometry={BUILT.thin} raycast={() => null}>
        <lineBasicMaterial color="#1c140c" transparent opacity={0.22} />
      </lineSegments>
      <Line points={BUILT.regionSegments} segments color="#1c140c" lineWidth={1.4} transparent opacity={0.5} raycast={() => null} />
      <Line points={BUILT.outerSegments} segments color="#120d08" lineWidth={2} raycast={() => null} />
      {countrySegments.length > 0 && <Line points={countrySegments} segments color="#0e0a07" lineWidth={3.2} raycast={() => null} />}
      {selectedOutline && <Line points={selectedOutline} color={clickMode === 'nuke' ? '#ff5a3c' : '#ffffff'} lineWidth={3.5} raycast={() => null} />}
    </group>
  );
}
