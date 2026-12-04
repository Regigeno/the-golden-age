export type Archetype =
  | 'plastic'
  | 'shell'
  | 'car'
  | 'raider'
  | 'animal'
  | 'plush'
  | 'kaiju'
  | 'prosthetic'
  | 'junk';

export interface Ruler {
  name: string;
  title: string;
  age: number;
  martial: number;
  diplomacy: number;
  intrigue: number;
  traits: string[];
}

export interface Country {
  id: string;
  name: string;
  color: string;
  archetype: Archetype;
  ruler: Ruler;
  heir: Ruler | null;
  buttons: number;
  science: number;
  stability: number;
  nukes: number;
  techs: string[];
  research: string | null;
  researchProgress: number;
  /** Region index of the capital. */
  capital: number;
  alive: boolean;
  /** 0 (never attacks) to 1 (attacks whenever it can). */
  aggression: number;
  /** Never leaves its home (Junk Cars, the Farm). */
  isolationist: boolean;
  blurb: string;
  lastSettleDay: number;
  lastWarDay: number;
}

export interface Army {
  id: number;
  owner: string;
  prov: number;
  troops: number;
  /** Remaining provinces to walk through; path[0] is the next one. */
  path: number[];
  /** 0..1 progress toward path[0]. */
  progress: number;
  inBattle: boolean;
  /** Troops when the current battle began; the army breaks at half of this. */
  battleStart: number;
  retreating: boolean;
}

export interface War {
  a: string;
  b: string;
  startDay: number;
  /** Seats taken by a from b, and by b from a. */
  gainsA: number;
  gainsB: number;
}

export interface Truce {
  a: string;
  b: string;
  until: number;
}

export interface Siege {
  by: string;
  days: number;
  needed: number;
}

export interface Plot {
  by: string;
  target: string;
  daysLeft: number;
  chance: number;
}

export type LogKind = 'war' | 'peace' | 'diplomacy' | 'intrigue' | 'nuke' | 'story' | 'realm';

export interface LogEntry {
  id: number;
  day: number;
  text: string;
  kind: LogKind;
  /** Province to jump to when the entry is clicked. */
  prov?: number;
}

export interface EventOption {
  label: string;
  hint: string;
  run: (game: GameState) => void;
}

export interface ActiveEvent {
  id: string;
  title: string;
  kicker: string;
  body: string;
  options: EventOption[];
}

export interface NukeFlash {
  prov: number;
  /** Counter so the scene can animate each blast exactly once. */
  serial: number;
}

export interface GameState {
  scenarioId: string;
  playerId: string;
  /** Days since the scenario's start date. */
  day: number;
  startDate: [number, number, number];
  seed: number;
  owner: (string | null)[];
  /** Per province: day until which the province is scorched ash. */
  ashUntil: number[];
  /** Per region fort level 0..3. */
  forts: number[];
  sieges: Record<number, Siege>;
  countries: Record<string, Country>;
  armies: Army[];
  wars: War[];
  truces: Truce[];
  alliances: [string, string][];
  relations: Record<string, number>;
  plots: Plot[];
  log: LogEntry[];
  fired: Record<string, boolean>;
  flags: Record<string, number>;
  eventQueue: ActiveEvent[];
  nextId: number;
  /** Bumped whenever province ownership changes, so the map can recolour. */
  ownerVersion: number;
  lastNuke: NukeFlash | null;
  outcome: null | { kind: 'victory' | 'defeat'; text: string };
  victoryAcknowledged: boolean;
}
