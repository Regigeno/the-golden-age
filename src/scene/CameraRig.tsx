import { MapControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { MapControls as MapControlsImpl } from 'three-stdlib';
import { ROOM } from '../map/layout';
import { WORLD } from '../map/world';
import { useStore } from '../store/gameStore';

const PAN_KEYS: Record<string, [number, number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export function CameraRig() {
  const controls = useRef<MapControlsImpl>(null);
  const camera = useThree((s) => s.camera);
  const focus = useStore((s) => s.focus);
  const goal = useRef<THREE.Vector3 | null>(null);
  const keys = useRef(new Set<string>());
  const scratch = useRef(new THREE.Vector3());

  useEffect(() => {
    if (!focus) return;
    const p = WORLD.provinces[focus.prov];
    goal.current = new THREE.Vector3(p.x, p.y, p.z);
  }, [focus]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (PAN_KEYS[e.code]) keys.current.add(e.code);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const blur = () => keys.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  useFrame((_, delta) => {
    const ctl = controls.current;
    if (!ctl) return;
    const move = scratch.current.set(0, 0, 0);

    if (keys.current.size > 0) {
      goal.current = null;
      let dx = 0;
      let dz = 0;
      for (const code of keys.current) {
        dx += PAN_KEYS[code][0];
        dz += PAN_KEYS[code][1];
      }
      const azimuth = ctl.getAzimuthalAngle();
      const speed = camera.position.distanceTo(ctl.target) * 0.9 * delta;
      move.set((dx * Math.cos(azimuth) + dz * Math.sin(azimuth)) * speed, 0, (-dx * Math.sin(azimuth) + dz * Math.cos(azimuth)) * speed);
    } else if (goal.current) {
      move.copy(goal.current).sub(ctl.target);
      if (move.length() < 0.05) goal.current = null;
      else move.multiplyScalar(1 - Math.exp(-delta * 6));
    }

    // Keep the view anchored over the room.
    const tx = ctl.target.x + move.x;
    const tz = ctl.target.z + move.z;
    move.x += Math.max(ROOM.x0 + 6, Math.min(ROOM.x1 - 6, tx)) - tx;
    move.z += Math.max(ROOM.z0 + 4, Math.min(ROOM.z1 - 10, tz)) - tz;
    const ty = ctl.target.y + move.y;
    move.y += Math.max(0, Math.min(21, ty)) - ty;
    if (move.lengthSq() > 0) {
      ctl.target.add(move);
      camera.position.add(move);
    }
  });

  return (
    <MapControls
      ref={controls}
      makeDefault
      target={[-4, 0, 2]}
      enableDamping
      dampingFactor={0.12}
      screenSpacePanning={false}
      zoomToCursor
      minDistance={10}
      maxDistance={105}
      minPolarAngle={0.05}
      maxPolarAngle={1.2}
      zoomSpeed={0.9}
      panSpeed={1.1}
      mouseButtons={{ LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.ROTATE, RIGHT: -1 as unknown as THREE.MOUSE }}
      onStart={() => {
        goal.current = null;
      }}
    />
  );
}
