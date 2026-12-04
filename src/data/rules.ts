import { Zone } from '../map/layout';
import { Archetype } from '../sim/types';

export interface ArchetypeRule {
  label: string;
  attack: number;
  defense: number;
  /** Floor units per day. A province is roughly three units across. */
  speedOak: number;
  speedRug: number;
  recruitCost: number;
  note: string;
}

export const ARCHETYPES: Record<Archetype, ArchetypeRule> = {
  plastic: { label: 'Plastic figures', attack: 1, defense: 1, speedOak: 0.7, speedRug: 0.6, recruitCost: 60, note: 'Balanced on any ground.' },
  shell: { label: 'Armored shells', attack: 0.95, defense: 1.25, speedOak: 0.5, speedRug: 0.65, recruitCost: 64, note: 'Slow, hard to break, quicker on wool.' },
  car: { label: 'Die-cast cars', attack: 1.1, defense: 0.95, speedOak: 1.1, speedRug: 0.45, recruitCost: 64, note: 'Very fast on oak, bogged down on the rug.' },
  raider: { label: 'Raiders', attack: 1.2, defense: 0.85, speedOak: 0.75, speedRug: 0.65, recruitCost: 52, note: 'Hit hard, fold quickly.' },
  animal: { label: 'Farm animals', attack: 0.85, defense: 1.15, speedOak: 0.6, speedRug: 0.6, recruitCost: 56, note: 'Stubborn defenders.' },
  plush: { label: 'Plush legions', attack: 0.95, defense: 1.2, speedOak: 0.6, speedRug: 0.75, recruitCost: 60, note: 'Soak up blows, silent on wool.' },
  kaiju: { label: 'Vinyl kaiju', attack: 1.3, defense: 1.05, speedOak: 0.55, speedRug: 0.45, recruitCost: 80, note: 'Towering, slow, expensive.' },
  prosthetic: { label: 'Prosthetic walkers', attack: 0.95, defense: 0.95, speedOak: 0.7, speedRug: 0.6, recruitCost: 44, note: 'Cheap to raise from spare parts.' },
  junk: { label: 'Junk cars', attack: 1.05, defense: 1.2, speedOak: 0.4, speedRug: 0.3, recruitCost: 60, note: 'Barely roll, but patient.' },
};

export const ZONE_RULES: Record<Zone, { label: string; defense: number; income: number; note: string }> = {
  oak: { label: 'Oak planks', defense: 0, income: 1, note: 'Open ground.' },
  rug: { label: 'Braided wool', defense: 0.1, income: 1, note: 'Slows wheels, favours the defender.' },
  slot: { label: 'Cobwebbed slot', defense: 0.3, income: 0.5, note: 'A cramped hideout that is hard to assault.' },
  dungeon: { label: 'Dungeon of Doom', defense: 0, income: 0, note: 'Cannot be owned. Armies here are picked off daily.' },
  moon: { label: 'Moon shelf', defense: 0.25, income: 1.5, note: 'Reached only by climbing the curtain.' },
};

export const TRAITS: Record<string, { text: string; income?: number; attack?: number; defense?: number; stability?: number }> = {
  Lawgiver: { text: '+10% income, +0.5 stability a month', income: 0.1, stability: 0.5 },
  Steady: { text: '+0.5 stability a month', stability: 0.5 },
  Watchful: { text: '+5% defense', defense: 0.05 },
  Disciplined: { text: '+10% defense', defense: 0.1 },
  Ruthless: { text: '+10% attack', attack: 0.1 },
  Virtuous: { text: '+1 stability a month', stability: 1 },
  Jealous: { text: '+5% attack, -0.5 stability a month', attack: 0.05, stability: -0.5 },
  Afflicted: { text: '-1.5 stability a month', stability: -1.5 },
  Feral: { text: '+15% attack, -10% income', attack: 0.15, income: -0.1 },
  Pacifist: { text: '+15% income', income: 0.15 },
  Beloved: { text: '+1 stability a month', stability: 1 },
  Indifferent: { text: '-15% income', income: -0.15 },
  Silent: { text: '+10% defense', defense: 0.1 },
  Tyrant: { text: '+10% attack, -0.5 stability a month', attack: 0.1, stability: -0.5 },
  Slaver: { text: '+20% income, -1 stability a month', income: 0.2, stability: -1 },
  Patient: { text: '+10% defense', defense: 0.1 },
  Proud: { text: '+5% attack', attack: 0.05 },
};

export interface Tech {
  id: string;
  name: string;
  cost: number;
  requires: string | null;
  effect: string;
  lore: string;
}

export const TECHS: Tech[] = [
  { id: 'ramparts', name: 'Encyclopedia Ramparts', cost: 200, requires: null, effect: 'Forts can reach level 3 and defenders in your forts fight 15% harder.', lore: 'Walls squared to the edge of the furniture.' },
  { id: 'logistics', name: 'Axle & String Logistics', cost: 240, requires: null, effect: 'Armies march 25% faster.', lore: 'Axle grease, weighted string-lines and tidy convoys.' },
  { id: 'ledgers', name: 'Lined-Paper Ledgers', cost: 320, requires: 'logistics', effect: '+20% income and +300 troop capacity.', lore: 'Rations and borders recorded on torn slips of school paper.' },
  { id: 'drycell', name: 'Dry-Cell Science', cost: 480, requires: 'ramparts', effect: '+60% science.', lore: 'Leaking batteries, copper coils and cracked magnifying lenses.' },
  { id: 'nuclear', name: 'Copper-Wire Device', cost: 900, requires: 'drycell', effect: 'Lets you build nuclear devices.', lore: 'Small dense cylinders that make the floorboards hum.' },
  { id: 'curtain', name: 'Curtain Climb', cost: 360, requires: 'logistics', effect: 'Armies can climb the curtain to the Moon.', lore: 'Shoelaces, rubber bands and ruler-bridges lashed together.' },
];

export const TECH_BY_ID: Record<string, Tech> = Object.fromEntries(TECHS.map((t) => [t.id, t]));

export const RULES = {
  recruitSize: 100,
  baseTroopCap: 300,
  troopCapPerSeat: 150,
  troopCapPerProvince: 4,
  upkeepPer100: 3,
  seatIncome: 4,
  capitalIncome: 6,
  seatScience: 2,
  capitalScience: 4,
  fortCost: [100, 200, 300],
  nukeCost: 400,
  giftCost: 50,
  giftRelation: 15,
  allianceRelation: 30,
  unionRelation: 70,
  plotCost: 100,
  plotDays: 90,
  truceDays: 730,
  /** Share of the enemy's strength dealt as damage each day. */
  battleRate: 0.04,
  siegeBaseDays: 20,
  siegeDaysPerFort: 15,
  settleDays: 30,
  settleCostPerSeat: 40,
  ashDays: 365 * 4,
  dungeonAttrition: 0.05,
  ashAttrition: 0.02,
  moonClimbDays: 14,
  minSettleTroops: 100,
  victoryShare: 0.6,
};
