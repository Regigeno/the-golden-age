import { Ruler } from '../sim/types';

export interface ScenarioCountry {
  id: string;
  /** Overrides the default name (tribes that have not yet become empires). */
  name?: string;
  ruler?: Partial<Ruler>;
  /** Region keys; the first is the capital. */
  regions: string[];
  /** [region key, troops] */
  armies: [string, number][];
  buttons?: number;
  stability?: number;
  techs?: string[];
  nukes?: number;
  playable?: boolean;
  /** One line shown on the country picker. */
  pitch?: string;
}

export interface Scenario {
  id: string;
  year: string;
  title: string;
  subtitle: string;
  description: string;
  intro: string;
  start: [number, number, number];
  recommended: string;
  countries: ScenarioCountry[];
  alliances: [string, string][];
  wars: [string, string][];
  relations: [string, string, number][];
  /** Region keys with forts at the start. */
  forts: Record<string, number>;
  /** Region keys that still carry old burn scars around their seat at the start. */
  ash: string[];
}

export const SCENARIOS: Scenario[] = [
  {
    id: '1989',
    year: '1989',
    title: 'Rise of Empires',
    subtitle: 'Out of the ash of the Mushroom Palace',
    description:
      'The First Lands are rubble and the Mushroom Kingdom is a scorch mark. At the foot of the dresser a knockoff raises the first empire, while the Shells and Cars nurse their exile along the walls and Mario waits in the east.',
    intro:
      'It is 1989. Most of the floor is empty: the braided rug was ruined by the war of 1987, and nobody remembers who began it. Settle the open regions, find allies, and be ready. Mario has not finished with this room.',
    start: [1989, 3, 1],
    recommended: 'funky',
    countries: [
      { id: 'funky', regions: ['dresser_foot', 'paperclip', 'drawer_margin'], armies: [['dresser_foot', 500], ['paperclip', 300]], buttons: 120, stability: 75, playable: true, pitch: 'Recommended. A lawful founder with room to grow and an alliance on offer.' },
      { id: 'shell', name: 'Shell Tribe', regions: ['radiator_pipes', 'cold_valves'], armies: [['radiator_pipes', 450], ['cold_valves', 200]], buttons: 90, stability: 65, playable: true, pitch: 'Slow, sturdy defenders. Lakitu will forge an empire in 1990.' },
      { id: 'car', name: 'Car Tribe', regions: ['doorway', 'bedpost_west'], armies: [['doorway', 500]], buttons: 90, stability: 60, techs: ['logistics'], playable: true, pitch: 'The fastest armies on oak. Old grudges with the Shells.' },
      { id: 'mario', name: "Mario's Exiles", regions: ['slot', 'mushroom'], armies: [['slot', 450]], buttons: 150, stability: 55, playable: true, pitch: 'Hard mode. A hidden assassin with a fortress of cobwebs and many enemies.' },
      { id: 'mushroom', regions: ['desk'], armies: [['desk', 150]], buttons: 40, stability: 45 },
      { id: 'sneaker', regions: ['sneakers'], armies: [['sneakers', 150]], buttons: 40, stability: 60 },
      { id: 'junk', regions: ['moon'], armies: [['moon', 700]], buttons: 100, stability: 90 },
    ],
    alliances: [],
    wars: [],
    relations: [
      ['funky', 'shell', 35],
      ['shell', 'car', -45],
      ['funky', 'mario', -30],
      ['mario', 'mushroom', -80],
      ['funky', 'car', 10],
    ],
    forts: { dresser_foot: 1, radiator_pipes: 1, slot: 1, moon: 2 },
    ash: ['mushroom'],
  },
  {
    id: '1994',
    year: '1994',
    title: 'The World War',
    subtitle: 'The bonfire, the Unicorn, and the white flash',
    description:
      'Four upstart powers lit a bonfire in the middle of the rug. Before it burned down, the Unicorn of the Angels was dead and the Bus Driver had ordered the attack. Every banner in the bedroom is marching, save one.',
    intro:
      'It is May 1994. The Angel Empire has collapsed and the World War has begun. The Japanese strike from the desk and the Bandits pour out of the toy chest, both aimed at the Funkies. Behind the lowest dresser drawer, tinkerers are pulling apart dead batteries.',
    start: [1994, 5, 1],
    recommended: 'funky',
    countries: [
      { id: 'funky', regions: ['dresser_foot', 'paperclip', 'drawer_margin', 'chalk_seam', 'rug_nw'], armies: [['dresser_foot', 700], ['paperclip', 500], ['rug_nw', 400]], buttons: 150, stability: 70, techs: ['ramparts'], playable: true, pitch: 'Recommended. Outnumbered on two fronts, with science as the way out.' },
      { id: 'shell', ruler: { age: 57 }, regions: ['radiator_pipes', 'cold_valves', 'rug_north'], armies: [['radiator_pipes', 700], ['rug_north', 400]], buttons: 120, stability: 70, playable: true, pitch: 'Bound by treaty to the Funkies. Strike the Bandits in the flank.' },
      { id: 'car', ruler: { age: 45 }, regions: ['doorway', 'bedpost_west', 'rug_sw'], armies: [['doorway', 600], ['rug_sw', 400]], buttons: 110, stability: 65, techs: ['logistics'], playable: true, pitch: 'Fast battalions drawn into the furnace. A union may follow the war.' },
      { id: 'japanese', regions: ['desk', 'crayon', 'rug_se'], armies: [['desk', 600], ['crayon', 500], ['rug_se', 500]], buttons: 150, stability: 75, techs: ['ramparts'], playable: true, pitch: 'Disciplined and relentless. Break the dresser before the tinkerers finish.' },
      { id: 'bandit', regions: ['toy_chest', 'morning_light'], armies: [['toy_chest', 600], ['morning_light', 500]], buttons: 80, stability: 55, playable: true, pitch: 'A horde that must loot or starve. Hit hard and fast.' },
      { id: 'farm', regions: ['closet'], armies: [['closet', 400]], buttons: 150, stability: 95 },
      { id: 'sneaker', regions: ['sneakers'], armies: [['sneakers', 150]], buttons: 40, stability: 60 },
      { id: 'hamper', regions: ['hamper_nook'], armies: [['hamper_nook', 150]], buttons: 40, stability: 60 },
      { id: 'junk', regions: ['moon'], armies: [['moon', 700]], buttons: 100, stability: 90 },
    ],
    alliances: [['funky', 'shell']],
    wars: [
      ['japanese', 'funky'],
      ['bandit', 'funky'],
      ['shell', 'japanese'],
      ['shell', 'bandit'],
      ['car', 'japanese'],
      ['car', 'bandit'],
    ],
    relations: [
      ['funky', 'shell', 70],
      ['funky', 'car', 45],
      ['shell', 'car', -35],
      ['bandit', 'japanese', 40],
    ],
    forts: { dresser_foot: 2, radiator_pipes: 1, desk: 1, doorway: 1, closet: 2, moon: 2 },
    ash: [],
  },
  {
    id: '2004',
    year: '2004',
    title: 'After the Dust',
    subtitle: 'Plush against Kaiju, and seven nations in the margins',
    description:
      'Four years after the silence on the Moon, the floor has recovered enough to bleed again. Soft legions hold the rug, vinyl giants hold the oak, and the Prosthetic Empire harries them both, while rumoured nations gather along the walls.',
    intro:
      'It is 2004. The Plush and Kaiju Empires are locked in a revolutionary war across the recovering carpet, with the Prosthetic legions rattling at both their flanks. Seven smaller nations wait in the margins to carve up the room.',
    start: [2004, 2, 1],
    recommended: 'plush',
    countries: [
      { id: 'plush', regions: ['rug_heart', 'rug_north', 'rug_nw', 'rug_sw', 'rug_south'], armies: [['rug_heart', 800], ['rug_north', 400], ['rug_south', 400]], buttons: 150, stability: 65, playable: true, pitch: 'Recommended. Tough defenders holding the centre of the world.' },
      { id: 'kaiju', regions: ['picture_books', 'mushroom', 'amber_seam', 'rug_ne', 'rug_se'], armies: [['picture_books', 700], ['rug_ne', 400], ['rug_se', 400]], buttons: 150, stability: 60, techs: ['ramparts'], playable: true, pitch: 'Slow, expensive giants that hit harder than anything on the floor.' },
      { id: 'prosthetic', regions: ['toy_chest', 'bedpost_west', 'slot'], armies: [['toy_chest', 500], ['bedpost_west', 400], ['slot', 300]], buttons: 100, stability: 60, techs: ['drycell'], playable: true, pitch: 'Scattered and cheap to raise. At war with both giants.' },
      { id: 'tylonian', regions: ['morning_light'], armies: [['morning_light', 400]], buttons: 120, stability: 90, techs: ['ledgers', 'logistics'], playable: true, pitch: 'One region, a beloved leader, and everything to prove.' },
      { id: 'alaskan', regions: ['radiator_pipes', 'cold_valves', 'hamper_nook'], armies: [['radiator_pipes', 500], ['cold_valves', 300]], buttons: 120, stability: 55, playable: true, pitch: 'A huge, sleepy realm beneath the window.' },
      { id: 'minecraft', regions: ['closet'], armies: [['closet', 450]], buttons: 120, stability: 90, techs: ['ramparts'], playable: true, pitch: 'A stable corner. Sharp edges, simple treaties.' },
      { id: 'nickelodeon', regions: ['dresser_foot', 'paperclip'], armies: [['dresser_foot', 500]], buttons: 140, stability: 50, playable: true, pitch: 'A slave economy at the foot of the dresser.' },
      { id: 'monster', regions: ['doorway', 'drawer_margin'], armies: [['doorway', 500]], buttons: 90, stability: 45, playable: true, pitch: 'Howling raiders by the bedroom door.' },
      { id: 'spider', regions: ['sneakers'], armies: [['sneakers', 400]], buttons: 90, stability: 45, playable: true, pitch: 'A tight web along the east wall.' },
      { id: 'nuks', regions: ['crayon', 'desk'], armies: [['crayon', 500]], buttons: 90, stability: 45, playable: true, pitch: 'A tsardom of terror beneath the desk.' },
      { id: 'junk', ruler: { age: 59 }, regions: ['moon'], armies: [['moon', 800]], buttons: 150, stability: 90 },
    ],
    alliances: [],
    wars: [
      ['plush', 'kaiju'],
      ['prosthetic', 'plush'],
      ['prosthetic', 'kaiju'],
    ],
    relations: [
      ['tylonian', 'minecraft', 40],
      ['tylonian', 'monster', -40],
      ['tylonian', 'nickelodeon', -40],
      ['tylonian', 'spider', -40],
      ['tylonian', 'nuks', -40],
      ['monster', 'nickelodeon', 20],
      ['spider', 'nuks', 20],
    ],
    forts: { rug_heart: 1, picture_books: 1, closet: 2, moon: 2, morning_light: 1 },
    ash: ['toy_chest', 'desk'],
  },
];

export const SCENARIO_BY_ID: Record<string, Scenario> = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));
