import { ARCHETYPES, RULES } from '../data/rules';
import { WORLD, isMoonLink } from '../map/world';
import { allied, atWar, hasTech } from './query';
import { GameState } from './types';

/** Armies may walk on unclaimed ground, their own, their allies' and their enemies'. */
export function canEnter(game: GameState, id: string, prov: number): boolean {
  const owner = game.owner[prov];
  if (owner === null || owner === id) return true;
  return allied(game, owner, id) || atWar(game, owner, id);
}

export function canStep(game: GameState, id: string, from: number, to: number): boolean {
  if (isMoonLink(from, to) && !hasTech(game.countries[id], 'curtain')) return false;
  return canEnter(game, id, to);
}

export function stepDays(game: GameState, id: string, from: number, to: number): number {
  if (isMoonLink(from, to)) return RULES.moonClimbDays;
  const country = game.countries[id];
  const a = WORLD.provinces[from];
  const b = WORLD.provinces[to];
  const rule = ARCHETYPES[country.archetype];
  let speed = b.zone === 'rug' ? rule.speedRug : rule.speedOak;
  if (b.zone === 'dungeon') speed *= 0.6;
  if (hasTech(country, 'logistics')) speed *= 1.25;
  return Math.max(1, Math.hypot(a.x - b.x, a.z - b.z) / speed);
}

export interface Routes {
  days: Float64Array;
  prev: Int32Array;
}

/**
 * Dijkstra over the province graph. The Dungeon of Doom is heavily penalised so that
 * routes only go under the bed when the destination itself is there.
 */
export function routesFrom(game: GameState, id: string, from: number): Routes {
  const n = WORLD.provinces.length;
  const days = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const done = new Uint8Array(n);
  days[from] = 0;
  for (;;) {
    let cur = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!done[i] && days[i] < best) {
        best = days[i];
        cur = i;
      }
    }
    if (cur < 0) break;
    done[cur] = 1;
    for (const next of WORLD.provinces[cur].neighbors) {
      if (done[next] || !canStep(game, id, cur, next)) continue;
      let cost = stepDays(game, id, cur, next);
      if (WORLD.provinces[next].zone === 'dungeon') cost *= 6;
      if (best + cost < days[next]) {
        days[next] = best + cost;
        prev[next] = cur;
      }
    }
  }
  return { days, prev };
}

export function pathTo(routes: Routes, to: number): number[] | null {
  if (!Number.isFinite(routes.days[to])) return null;
  const path: number[] = [];
  for (let cur = to; routes.prev[cur] >= 0; cur = routes.prev[cur]) path.unshift(cur);
  return path;
}

export function findPath(game: GameState, id: string, from: number, to: number): number[] | null {
  if (from === to) return [];
  return pathTo(routesFrom(game, id, from), to);
}

/** Real travel time along a path, without the routing penalty for the dungeon. */
export function pathDays(game: GameState, id: string, from: number, path: number[]): number {
  let total = 0;
  let cur = from;
  for (const next of path) {
    total += stepDays(game, id, cur, next);
    cur = next;
  }
  return total;
}
