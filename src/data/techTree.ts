import { TechNode } from '../sim/types';

export const TECH_TREE: TechNode[] = [
  {
    id: 'block_fortifications',
    name: 'Encyclopedia Ramparts',
    cost: 40,
    prerequisite: null,
    category: 'military',
    effectSummary: '+20% Defense in owned provinces & cheaper forts',
    lore: 'Squaring heavy pine blocks and hardcover encyclopedias to the furniture edge.',
  },
  {
    id: 'axle_logistics',
    name: 'Axle & String Logistics',
    cost: 45,
    prerequisite: null,
    category: 'logistics',
    effectSummary: '+35% Army movement speed & +20% Parts income',
    lore: 'Salvaged axle grease, weighted string-lines, and organized baseboard convoys.',
  },
  {
    id: 'dry_cell_science',
    name: 'Dry-Cell Science',
    cost: 65,
    prerequisite: 'block_fortifications',
    category: 'science',
    effectSummary: '+50% Science output; unlocks Nuclear Program',
    lore: 'Leaking dry-cell batteries, copper coils from a broken transistor radio, and cracked magnifying lenses.',
  },
  {
    id: 'nuclear_fission',
    name: 'Copper-Wire Nuclear Device',
    cost: 110,
    prerequisite: 'dry_cell_science',
    category: 'science',
    effectSummary: 'Grants +2 Nuclear Devices & unlocks Nuke fabrication',
    lore: 'Dense foil-wrapped cylinders scraped with phosphor dust from fallen ceiling stars.',
  },
  {
    id: 'curtain_exodus',
    name: 'Curtain-Climb Exodus',
    cost: 90,
    prerequisite: 'axle_logistics',
    category: 'logistics',
    effectSummary: 'Unlocks marching armies up the curtain to The Moon',
    lore: 'Shoelaces, rubber bands, and ruler-bridges lashed together to scale the upper window frame.',
  },
];

export const TECH_MAP: Record<string, TechNode> = Object.fromEntries(
  TECH_TREE.map((t) => [t.id, t])
);
