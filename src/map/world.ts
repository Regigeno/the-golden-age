import { Delaunay } from 'd3-delaunay';
import {
  BED,
  BLOCKED_RECTS,
  CURTAIN_FOOT,
  HAMPER,
  MOON,
  REGION_SEEDS,
  ROOM,
  RUG,
  Rect,
  SLOT,
  Zone,
  zoneAt,
} from './layout';
import { makeRng } from './rng';

export type Point = [number, number];

export interface Province {
  id: number;
  name: string;
  region: number;
  zone: Zone;
  /** Polygon outline in (x, z), not closed. */
  poly: Point[];
  x: number;
  z: number;
  /** Height above the floor: 0 everywhere except on the Moon shelf. */
  y: number;
  area: number;
  neighbors: number[];
  isSeat: boolean;
}

export interface Region {
  id: number;
  key: string;
  name: string;
  seatName: string;
  zone: Zone;
  lore: string;
  provinces: number[];
  seat: number;
  x: number;
  z: number;
}

export interface BorderEdge {
  a: number;
  /** -1 when the edge faces a wall, furniture or the shelf rim. */
  b: number;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  y: number;
}

export interface World {
  provinces: Province[];
  regions: Region[];
  edges: BorderEdge[];
  regionByKey: Record<string, number>;
  moonLink: { floor: number; moon: number };
  /** Seats that can be owned (everything except the Dungeon of Doom). */
  ownableSeats: number[];
}

const PAIR_SPACING = 2.7;
const FILL_RADIUS = 2.75;
const MIN_CELL_AREA = 3.2;
const MIN_SHARED_EDGE = 0.6;

function polygonArea(poly: Point[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i];
    const [x2, z2] = poly[(i + 1) % poly.length];
    sum += x1 * z2 - x2 * z1;
  }
  return Math.abs(sum) / 2;
}

function polygonCentroid(poly: Point[]): Point {
  let a = 0;
  let cx = 0;
  let cz = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i];
    const [x2, z2] = poly[(i + 1) % poly.length];
    const cross = x1 * z2 - x2 * z1;
    a += cross;
    cx += (x1 + x2) * cross;
    cz += (z1 + z2) * cross;
  }
  if (Math.abs(a) < 1e-9) return poly[0];
  return [cx / (3 * a), cz / (3 * a)];
}

function openRing(ring: ArrayLike<ArrayLike<number>> | null): Point[] {
  if (!ring) return [];
  const pts: Point[] = [];
  for (let i = 0; i < ring.length - 1; i++) pts.push([ring[i][0], ring[i][1]]);
  return pts;
}

/** Sutherland-Hodgman clip of a polygon against a convex polygon (counter-clockwise). */
function clipConvex(subject: Point[], clip: Point[]): Point[] {
  let output = subject;
  for (let i = 0; i < clip.length; i++) {
    const a = clip[i];
    const b = clip[(i + 1) % clip.length];
    const input = output;
    output = [];
    const inside = (p: Point) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0;
    const intersect = (p: Point, q: Point): Point => {
      const dx = q[0] - p[0];
      const dz = q[1] - p[1];
      const ex = b[0] - a[0];
      const ez = b[1] - a[1];
      const t = (ex * (p[1] - a[1]) - ez * (p[0] - a[0])) / (ez * dx - ex * dz);
      return [p[0] + t * dx, p[1] + t * dz];
    };
    for (let j = 0; j < input.length; j++) {
      const cur = input[j];
      const prev = input[(j + input.length - 1) % input.length];
      if (inside(cur)) {
        if (!inside(prev)) output.push(intersect(prev, cur));
        output.push(cur);
      } else if (inside(prev)) {
        output.push(intersect(prev, cur));
      }
    }
    if (output.length === 0) break;
  }
  return output;
}

function buildSites(): Point[] {
  const sites: Point[] = [];
  const add = (x: number, z: number, minDist: number) => {
    if (x < ROOM.x0 + 0.25 || x > ROOM.x1 - 0.25 || z < ROOM.z0 + 0.25 || z > ROOM.z1 - 0.25) return;
    for (const s of sites) if (Math.hypot(s[0] - x, s[1] - z) < minDist) return;
    sites.push([x, z]);
  };

  // Mirrored pairs straddling an edge make the Voronoi boundary run exactly along it,
  // so province borders follow furniture, the bedskirt and the rug's hem.
  const pairsAlong = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number, d: number) => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / PAIR_SPACING));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      add(px - nx * d, pz - nz * d, 1.6);
      add(px + nx * d, pz + nz * d, 1.6);
    }
  };
  const rectPairs = (r: Rect) => {
    const d = Math.min(1.3, Math.min(r.x1 - r.x0, r.z1 - r.z0) / 4);
    if (r.z0 > ROOM.z0) pairsAlong(r.x0, r.z0, r.x1, r.z0, 0, -1, d);
    if (r.z1 < ROOM.z1) pairsAlong(r.x0, r.z1, r.x1, r.z1, 0, 1, d);
    if (r.x0 > ROOM.x0) pairsAlong(r.x0, r.z0, r.x0, r.z1, -1, 0, d);
    if (r.x1 < ROOM.x1) pairsAlong(r.x1, r.z0, r.x1, r.z1, 1, 0, d);
  };
  for (const r of [...BLOCKED_RECTS, SLOT, BED]) rectPairs(r);

  // Hamper: a ring of pairs around the wicker.
  add(HAMPER.cx, HAMPER.cz, 0.5);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3;
    add(HAMPER.cx + Math.cos(a) * (HAMPER.r - 0.9), HAMPER.cz + Math.sin(a) * (HAMPER.r - 0.9), 1.0);
    add(HAMPER.cx + Math.cos(a) * (HAMPER.r + 0.9), HAMPER.cz + Math.sin(a) * (HAMPER.r + 0.9), 1.6);
  }

  // Rug hem: pairs spaced evenly by arc length.
  const samples: Point[] = [];
  const cumulative: number[] = [0];
  const STEPS = 720;
  for (let i = 0; i <= STEPS; i++) {
    const a = (i / STEPS) * Math.PI * 2;
    samples.push([RUG.cx + Math.cos(a) * RUG.rx, RUG.cz + Math.sin(a) * RUG.rz]);
    if (i > 0) {
      const prev = samples[i - 1];
      cumulative.push(cumulative[i - 1] + Math.hypot(samples[i][0] - prev[0], samples[i][1] - prev[1]));
    }
  }
  const perimeter = cumulative[STEPS];
  const count = Math.round(perimeter / PAIR_SPACING);
  let cursor = 0;
  for (let k = 0; k < count; k++) {
    const target = ((k + 0.5) / count) * perimeter;
    while (cumulative[cursor + 1] < target) cursor++;
    const [px, pz] = samples[cursor];
    let nx = (px - RUG.cx) / (RUG.rx * RUG.rx);
    let nz = (pz - RUG.cz) / (RUG.rz * RUG.rz);
    const nl = Math.hypot(nx, nz);
    nx /= nl;
    nz /= nl;
    add(px - nx * 1.3, pz - nz * 1.3, 1.7);
    add(px + nx * 1.3, pz + nz * 1.3, 1.7);
  }

  for (const seed of REGION_SEEDS) {
    if (seed.zone !== 'moon') add(seed.x, seed.z, 1.8);
  }

  const rng = makeRng(1987);
  for (let attempt = 0; attempt < 40000; attempt++) {
    const x = ROOM.x0 + rng() * (ROOM.x1 - ROOM.x0);
    const z = ROOM.z0 + rng() * (ROOM.z1 - ROOM.z0);
    add(x, z, FILL_RADIUS);
  }
  return sites;
}

interface RawCell {
  poly: Point[];
  zone: Zone;
  y: number;
  site: Point;
}

function floorCells(): RawCell[] {
  let sites = buildSites();
  const bounds: [number, number, number, number] = [ROOM.x0, ROOM.z0, ROOM.x1, ROOM.z1];
  // Drop sliver cells one at a time so their neighbours absorb the space.
  for (let pass = 0; pass < 80; pass++) {
    const voronoi = Delaunay.from(sites).voronoi(bounds);
    let worst = -1;
    let worstArea = MIN_CELL_AREA;
    for (let i = 0; i < sites.length; i++) {
      if (zoneAt(sites[i][0], sites[i][1]) === 'blocked') continue;
      const area = polygonArea(openRing(voronoi.cellPolygon(i)));
      if (area < worstArea) {
        worstArea = area;
        worst = i;
      }
    }
    if (worst < 0) break;
    sites = sites.filter((_, i) => i !== worst);
  }

  const voronoi = Delaunay.from(sites).voronoi(bounds);
  const cells: RawCell[] = [];
  for (let i = 0; i < sites.length; i++) {
    const zone = zoneAt(sites[i][0], sites[i][1]);
    if (zone === 'blocked') continue;
    const poly = openRing(voronoi.cellPolygon(i));
    if (poly.length < 3) continue;
    cells.push({ poly, zone, y: 0, site: sites[i] });
  }
  return cells;
}

function moonCells(): RawCell[] {
  const local: Point[] = [[0, 0]];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.25;
    local.push([Math.cos(a) * 2.9, Math.sin(a) * 2.9]);
  }
  const rim: Point[] = [];
  for (let k = 0; k < 28; k++) {
    const a = (k / 28) * Math.PI * 2;
    rim.push([Math.cos(a) * MOON.r, Math.sin(a) * MOON.r]);
  }
  const voronoi = Delaunay.from(local).voronoi([-6, -6, 6, 6]);
  const cells: RawCell[] = [];
  for (let i = 0; i < local.length; i++) {
    const clipped = clipConvex(openRing(voronoi.cellPolygon(i)), rim);
    cells.push({
      poly: clipped.map(([x, z]) => [x + MOON.cx, z + MOON.cz] as Point),
      zone: 'moon',
      y: MOON.y,
      site: [local[i][0] + MOON.cx, local[i][1] + MOON.cz],
    });
  }
  return cells;
}

const NAME_PARTS: Record<Zone, [string[], string[]]> = {
  oak: [
    ['Seam', 'Plank', 'Knot', 'Grain', 'Varnish', 'Splinter', 'Dust', 'Draft', 'Nail', 'Board', 'Amber', 'Lint', 'Penny', 'Button', 'Thimble', 'Marble', 'Crumb', 'Domino'],
    ['Crossing', 'Reach', 'Hollow', 'Watch', 'Camp', 'Flats', 'Bend', 'Mile', 'Rest', 'Gap', 'Post', 'Landing', 'Run', 'Corner', 'Field', 'Ford'],
  ],
  rug: [
    ['Braid', 'Loop', 'Tuft', 'Yarn', 'Fringe', 'Weft', 'Stitch', 'Thread', 'Wool', 'Pile', 'Slate', 'Pine', 'Hem', 'Warp'],
    ['Fields', 'Rise', 'Hollow', 'Ring', 'Meadow', 'Downs', 'Furrow', 'Knoll', 'Vale', 'Heath', 'Coil', 'Steps'],
  ],
  dungeon: [
    ['Lint', 'Spring', 'Marble', 'Rope', 'Slat', 'Cobweb', 'Shadow', 'Snare', 'Trap', 'Gloom'],
    ['Drift', 'Maze', 'Pit', 'Coil', 'Slope', 'Tomb', 'Den', 'Warren', 'Rib', 'Reach'],
  ],
  slot: [
    ['Dust-Bunny', 'Bookmark', 'Plaster', 'Cobweb', 'Lost Page', 'Spine'],
    ['Trench', 'Narrows', 'Gap', 'Hollow', 'Shadow', 'Crawl'],
  ],
  moon: [
    ['Chalk', 'Silver', 'Plaster', 'Coaster', 'Frame', 'Draft'],
    ['Plain', 'Rim', 'Shore', 'Stack', 'Lean', 'Ledge'],
  ],
};

function buildWorld(): World {
  const raw = [...floorCells(), ...moonCells()];

  // Shared polygon edges give both adjacency and the border segments to draw.
  const edgeMap = new Map<string, { cells: number[]; pts: [Point, Point] }>();
  const keyOf = (p: Point) => `${Math.round(p[0] * 1000)},${Math.round(p[1] * 1000)}`;
  raw.forEach((cell, index) => {
    for (let i = 0; i < cell.poly.length; i++) {
      const p = cell.poly[i];
      const q = cell.poly[(i + 1) % cell.poly.length];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-4) continue;
      const kp = keyOf(p);
      const kq = keyOf(q);
      const key = `${cell.y}|${kp < kq ? `${kp}|${kq}` : `${kq}|${kp}`}`;
      const entry = edgeMap.get(key);
      if (entry) entry.cells.push(index);
      else edgeMap.set(key, { cells: [index], pts: [p, q] });
    }
  });

  const adjacency: Set<number>[] = raw.map(() => new Set<number>());
  for (const { cells, pts } of edgeMap.values()) {
    if (cells.length !== 2) continue;
    if (Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]) < MIN_SHARED_EDGE) continue;
    adjacency[cells[0]].add(cells[1]);
    adjacency[cells[1]].add(cells[0]);
  }

  // Keep only floor cells reachable from the dresser, plus the whole Moon.
  const nearest = (x: number, z: number, filter: (i: number) => boolean) => {
    let best = -1;
    let bestDist = Infinity;
    raw.forEach((cell, i) => {
      if (!filter(i)) return;
      const d = Math.hypot(cell.site[0] - x, cell.site[1] - z);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  };
  const start = nearest(-21, 0, (i) => raw[i].zone === 'oak');
  const reachable = new Set<number>([start]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.pop()!;
    for (const n of adjacency[cur]) {
      if (!reachable.has(n)) {
        reachable.add(n);
        queue.push(n);
      }
    }
  }
  const keep = raw.map((cell, i) => cell.zone === 'moon' || reachable.has(i));
  const remap = new Map<number, number>();
  raw.forEach((_, i) => {
    if (keep[i]) remap.set(i, remap.size);
  });

  const provinces: Province[] = [];
  raw.forEach((cell, i) => {
    if (!keep[i]) return;
    const [cx, cz] = polygonCentroid(cell.poly);
    provinces.push({
      id: remap.get(i)!,
      name: '',
      region: -1,
      zone: cell.zone,
      poly: cell.poly,
      x: cx,
      z: cz,
      y: cell.y,
      area: polygonArea(cell.poly),
      neighbors: [...adjacency[i]].filter((n) => keep[n]).map((n) => remap.get(n)!),
      isSeat: false,
    });
  });

  // Regions: nearest seed of the same zone, then force each region to be contiguous.
  const regions: Region[] = REGION_SEEDS.map((seed, id) => ({
    id,
    key: seed.key,
    name: seed.name,
    seatName: seed.seatName,
    zone: seed.zone,
    lore: seed.lore,
    provinces: [],
    seat: -1,
    x: seed.x,
    z: seed.z,
  }));
  for (const p of provinces) {
    let best = -1;
    let bestDist = Infinity;
    for (const r of regions) {
      if (r.zone !== p.zone) continue;
      const d = Math.hypot(r.x - p.x, r.z - p.z);
      if (d < bestDist) {
        bestDist = d;
        best = r.id;
      }
    }
    p.region = best;
  }
  for (const r of regions) {
    let seat = -1;
    let seatDist = Infinity;
    for (const p of provinces) {
      if (p.region !== r.id) continue;
      const d = Math.hypot(r.x - p.x, r.z - p.z);
      if (d < seatDist) {
        seatDist = d;
        seat = p.id;
      }
    }
    r.seat = seat;
  }
  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    for (const r of regions) {
      const connected = new Set<number>([r.seat]);
      const stack = [r.seat];
      while (stack.length) {
        const cur = stack.pop()!;
        for (const n of provinces[cur].neighbors) {
          if (provinces[n].region === r.id && !connected.has(n)) {
            connected.add(n);
            stack.push(n);
          }
        }
      }
      for (const p of provinces) {
        if (p.region !== r.id || connected.has(p.id)) continue;
        const votes = new Map<number, number>();
        for (const n of p.neighbors) {
          const other = provinces[n].region;
          if (other !== r.id && provinces[n].zone === p.zone) votes.set(other, (votes.get(other) ?? 0) + 1);
        }
        const winner = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
        if (winner) {
          p.region = winner[0];
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  const nameRng = makeRng(2004);
  const used = new Set<string>();
  for (const r of regions) {
    r.provinces = provinces.filter((p) => p.region === r.id).map((p) => p.id);
    provinces[r.seat].isSeat = true;
    provinces[r.seat].name = r.seatName;
    used.add(r.seatName);
  }
  for (const p of provinces) {
    if (p.name) continue;
    const [first, second] = NAME_PARTS[p.zone];
    let name = '';
    for (let attempt = 0; attempt < 200; attempt++) {
      name = `${first[Math.floor(nameRng() * first.length)]} ${second[Math.floor(nameRng() * second.length)]}`;
      if (!used.has(name)) break;
    }
    used.add(name);
    p.name = name;
  }

  const edges: BorderEdge[] = [];
  for (const { cells, pts } of edgeMap.values()) {
    const kept = cells.filter((c) => keep[c]).map((c) => remap.get(c)!);
    if (kept.length === 0) continue;
    edges.push({
      a: kept[0],
      b: kept.length > 1 ? kept[1] : -1,
      x1: pts[0][0],
      z1: pts[0][1],
      x2: pts[1][0],
      z2: pts[1][1],
      y: provinces[kept[0]].y,
    });
  }

  const closest = (x: number, z: number, zone: (z: Zone) => boolean) => {
    let best = provinces[0];
    let bestDist = Infinity;
    for (const p of provinces) {
      if (!zone(p.zone)) continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  };
  const floorEnd = closest(CURTAIN_FOOT.x, CURTAIN_FOOT.z, (z) => z === 'oak');
  const moonEnd = closest(CURTAIN_FOOT.x, CURTAIN_FOOT.z, (z) => z === 'moon');
  floorEnd.neighbors.push(moonEnd.id);
  moonEnd.neighbors.push(floorEnd.id);

  const regionByKey: Record<string, number> = {};
  for (const r of regions) regionByKey[r.key] = r.id;

  return {
    provinces,
    regions,
    edges,
    regionByKey,
    moonLink: { floor: floorEnd.id, moon: moonEnd.id },
    ownableSeats: regions.filter((r) => r.zone !== 'dungeon').map((r) => r.seat),
  };
}

export const WORLD: World = buildWorld();

export function isMoonLink(a: number, b: number): boolean {
  const { floor, moon } = WORLD.moonLink;
  return (a === floor && b === moon) || (a === moon && b === floor);
}

export function regionOf(province: number): Region {
  return WORLD.regions[WORLD.provinces[province].region];
}
