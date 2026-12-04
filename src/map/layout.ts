// Physical layout of the bedroom. One unit is roughly the height of a toy soldier.
// x runs west (-) to east (+); z runs north (-) to south (+).

export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export const ROOM: Rect = { x0: -30, x1: 30, z0: -24, z1: 24 };
export const RUG = { cx: 1, cz: 0, rx: 17, rz: 12 };

export const DRESSER: Rect = { x0: -30, x1: -25, z0: -8, z1: 8 };
export const TOY_CHEST: Rect = { x0: -30, x1: -24, z0: -24, z1: -13 };
export const RADIATOR: Rect = { x0: -8, x1: 10, z0: -24, z1: -22 };
export const BOOKCASE: Rect = { x0: 24.5, x1: 28, z0: -4, z1: 12 };
export const BED: Rect = { x0: -15, x1: 13, z0: 14, z1: 24 };
export const SLOT: Rect = { x0: 28, x1: 30, z0: -4, z1: 12 };
export const HAMPER = { cx: 16, cz: -21, r: 2.4 };
export const DESK: Rect = { x0: 19, x1: 29, z0: 15, z1: 23 };

export const BLOCKED_RECTS: Rect[] = [DRESSER, TOY_CHEST, RADIATOR, BOOKCASE];

export const MOON = { cx: -14, cz: -19.5, y: 20, r: 4.5 };
// Where the curtain meets the floor: the only road to the Moon.
export const CURTAIN_FOOT = { x: -9.5, z: -22.5 };

export type Zone = 'oak' | 'rug' | 'dungeon' | 'slot' | 'moon';

export interface RegionSeed {
  key: string;
  name: string;
  seatName: string;
  zone: Zone;
  x: number;
  z: number;
  lore: string;
}

export const REGION_SEEDS: RegionSeed[] = [
  // Oak floorboards
  { key: 'toy_chest', name: 'Toy Chest Lee', seatName: 'Brass Hinge Camp', zone: 'oak', x: -20.5, z: -17.5, lore: 'The shadowed lee of the white toy chest with its chipped corners and heavy brass hinges.' },
  { key: 'morning_light', name: 'Morning Light', seatName: 'Sunbar Enclave', zone: 'oak', x: -13, z: -17, lore: 'A bright patch near the window where the blinds lay amber bars across the planks.' },
  { key: 'radiator_pipes', name: 'Radiator Pipes', seatName: 'Radiator Keep', zone: 'oak', x: -3.5, z: -18, lore: 'Cool oak beneath the cast-iron radiator, ticking and sighing through winter like an old lung.' },
  { key: 'cold_valves', name: 'Cold Valves', seatName: 'Valve Watch', zone: 'oak', x: 6.5, z: -18, lore: 'The eastern valves of the radiator, where the floorboards stay cold beneath the window.' },
  { key: 'hamper_nook', name: 'Hamper Nook', seatName: 'Wicker Refuge', zone: 'oak', x: 15.5, z: -15.5, lore: 'A quiet refuge behind the wicker laundry hamper where small folk pray not to be noticed.' },
  { key: 'closet', name: 'Closet Threshold', seatName: 'White Fence Barn', zone: 'oak', x: 24.5, z: -18.5, lore: 'Beside the white closet door, whose threshold lets in thin drafts from an unreachable hall.' },
  { key: 'sneakers', name: 'Sneaker Heels', seatName: 'Heel Village', zone: 'oak', x: 25, z: -9.5, lore: 'Fragile hamlets tucked inside the heels of worn sneakers along the baseboard.' },
  { key: 'amber_seam', name: 'Amber Seam', seatName: 'Varnish Crossing', zone: 'oak', x: 17.5, z: -9.5, lore: 'Amber planks linking the radiator wall to the closet, bright whenever morning sun cuts sideways.' },
  { key: 'paperclip', name: 'Paperclip Border', seatName: 'Bent Paperclip', zone: 'oak', x: -19, z: -9.5, lore: 'A bent paperclip wedged in a floor seam: the first boundary marker the world ever knew.' },
  { key: 'dresser_foot', name: 'Dresser Foot', seatName: "Funkies' Palace", zone: 'oak', x: -21, z: 0, lore: 'The foot of the walnut cliff, where the light falls steady and the dresser guards the back.' },
  { key: 'chalk_seam', name: 'Chalk-Stroke Seam', seatName: 'Chalk Mark', zone: 'oak', x: -18.5, z: 9, lore: "A chalk stroke scraped beside the rug's hem, where the first sentry was found cracked." },
  { key: 'drawer_margin', name: 'Lower Drawer Margin', seatName: 'Drawer Workshop', zone: 'oak', x: -26.5, z: 11, lore: 'Warm planks below the lowest drawer; behind it, tinkerers tear apart dead batteries.' },
  { key: 'doorway', name: 'Doorway Straight', seatName: 'Pit Lane', zone: 'oak', x: -25, z: 18.5, lore: 'Smooth oak running straight from the bedroom door, where the wood runs fast beneath an axle.' },
  { key: 'bedpost_west', name: 'Bedpost West', seatName: 'Bedpost Camp', zone: 'oak', x: -18.5, z: 18.5, lore: 'The drafty margin beneath the western bedpost, climbing into the gloom.' },
  { key: 'picture_books', name: 'Picture-Book Row', seatName: 'Storybook Gate', zone: 'oak', x: 21.3, z: -1.5, lore: 'The foot of the bookcase, packed with picture books and stout encyclopedias.' },
  { key: 'mushroom', name: 'Mushroom Ruins', seatName: 'Charred Half-Moon', zone: 'oak', x: 21.3, z: 7.5, lore: "A dark half-moon stain that never came clean, where Peach's palace burned in 1988." },
  { key: 'desk', name: 'School Desk', seatName: 'Desk Garrison', zone: 'oak', x: 24, z: 19, lore: 'Beneath the small wooden school desk, strewn with pencil shavings and stubs of wax crayon.' },
  { key: 'crayon', name: 'Crayon Flats', seatName: 'Wax Stub Post', zone: 'oak', x: 16.5, z: 18.5, lore: 'Open planks between the bed and the desk, streaked with wax and graphite.' },
  // Behind the bookcase
  { key: 'slot', name: 'Cobwebbed Slot', seatName: 'The Hideout', zone: 'slot', x: 29, z: 4, lore: 'A sunless trench of dust-bunnies, dropped bookmarks and cold plaster behind the bookcase.' },
  // The braided rug
  { key: 'rug_heart', name: 'The Braided Heart', seatName: 'The First Lands', zone: 'rug', x: 1, z: 0, lore: 'The bare center of the carpet. Each side still swears the other began it.' },
  { key: 'rug_north', name: 'Blue Yarn March', seatName: 'Blue Ring Fort', zone: 'rug', x: 1, z: -8, lore: 'Thick slate-blue loops that muffle a carapace shifting camp.' },
  { key: 'rug_ne', name: 'Pine Loops', seatName: 'Pine Knot', zone: 'rug', x: 11.5, z: -4.5, lore: 'Pine-green rings curling toward the closet draft.' },
  { key: 'rug_se', name: 'Soot-Stained Hem', seatName: 'Sootfall', zone: 'rug', x: 11.5, z: 4.5, lore: 'The eastern hem, greyed by smoke that drifted from the Mushroom Palace.' },
  { key: 'rug_south', name: 'Warning Hem', seatName: 'Marker Row', zone: 'rug', x: 1, z: 8, lore: 'The southern hem, lined with warning markers facing the plaid dust-ruffle.' },
  { key: 'rug_sw', name: 'Tread-Worn Fringe', seatName: 'Tread Camp', zone: 'rug', x: -9.5, z: 4.5, lore: 'Wool torn in grey tufts under grinding treads.' },
  { key: 'rug_nw', name: 'Slate Loops', seatName: 'Fringe Cover', zone: 'rug', x: -9.5, z: -4.5, lore: 'The braided fringe that gives cover when the glare turns the open planks blinding.' },
  // Under the bed
  { key: 'dungeon_w', name: 'Jump-Rope Snares', seatName: 'Severed String', zone: 'dungeon', x: -10, z: 19, lore: 'Tangled coils of old jump-rope wait like snares in the dark.' },
  { key: 'dungeon_c', name: 'Marble Slope', seatName: "The T-Rex's Lair", zone: 'dungeon', x: -1, z: 19, lore: 'One careless step sends the marbles rolling like avalanche stones.' },
  { key: 'dungeon_e', name: 'Bedspring Ribs', seatName: 'Lint Tomb', zone: 'dungeon', x: 8, z: 19, lore: 'Loose bedsprings twisted into jagged metal ribs.' },
  // The high shelf
  { key: 'moon', name: 'The Moon', seatName: 'Lamp-Base Canyon', zone: 'moon', x: MOON.cx, z: MOON.cz, lore: 'A pale round shelf beside the upper window frame, bathed in cold silver light and chalk dust.' },
];

export function inRect(r: Rect, x: number, z: number): boolean {
  return x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
}

export function inRug(x: number, z: number): boolean {
  const dx = (x - RUG.cx) / RUG.rx;
  const dz = (z - RUG.cz) / RUG.rz;
  return dx * dx + dz * dz <= 1;
}

export function zoneAt(x: number, z: number): Zone | 'blocked' {
  for (const r of BLOCKED_RECTS) if (inRect(r, x, z)) return 'blocked';
  if (Math.hypot(x - HAMPER.cx, z - HAMPER.cz) <= HAMPER.r) return 'blocked';
  if (inRect(SLOT, x, z)) return 'slot';
  if (inRect(BED, x, z)) return 'dungeon';
  if (inRug(x, z)) return 'rug';
  return 'oak';
}
