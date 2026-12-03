export type BookmarkId = '1989_rise' | '1994_world_war' | '2004_after_dust';

export type MapMode = 'political' | 'terrain' | 'diplomacy';

export type TerrainType =
  | 'wool_rug'
  | 'oak_planks'
  | 'citadel'
  | 'scorched'
  | 'bedskirt_dark'
  | 'moon_shelf';

export type UnitArchetype =
  | 'plastic_infantry'
  | 'armored_shell'
  | 'diecast_car'
  | 'bandit_raider'
  | 'plush_guard'
  | 'kaiju_giant'
  | 'prosthetic_swarm'
  | 'junk_car';

export type RulerTrait =
  | 'Lawgiver'
  | 'Watchful'
  | 'Ruthless'
  | 'Steady'
  | 'Virtuous'
  | 'Paranoid'
  | 'Disciplined'
  | 'Feral'
  | 'Pacifist'
  | 'Beloved'
  | 'Indifferent'
  | 'Silent';

export interface Ruler {
  id: string;
  name: string;
  title: string;
  age: number;
  maxAge: number;
  traits: RulerTrait[];
  martial: number; // 1-10
  diplomacy: number; // 1-10
  intrigue: number; // 1-10
  science: number; // 1-10
  heirName?: string;
  heirTraits?: RulerTrait[];
}

export interface ProvinceDef {
  id: string;
  name: string;
  region: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  terrain: TerrainType;
  baseIncome: number; // Buttons & pennies per month
  baseParts: number; // Plastic/parts per month
  baseScience: number; // Science per month
  adjacent: string[];
  isMoon?: boolean;
  isDungeonBorder?: boolean;
  lore: string;
}

export interface ProvinceState {
  id: string;
  ownerId: string | null;
  fortLevel: number; // 0-3
  nuked: boolean;
  scorched: boolean;
  hasBonfire?: boolean;
  isCapital?: boolean;
}

export interface Army {
  id: string;
  factionId: string;
  provinceId: string;
  strength: number; // soldiers / units
  archetype: UnitArchetype;
  targetProvinceId: string | null;
  moveProgress: number; // 0 to 100
  inBattle: boolean;
}

export interface Plot {
  id: string;
  type: 'assassinate' | 'incite_rebellion';
  initiatorId: string;
  targetFactionId: string;
  progress: number; // 0 to 100
  chance: number; // 0.1 to 0.9
}

export interface Faction {
  id: string;
  name: string;
  shortName: string;
  color: string;
  accentColor: string;
  archetype: UnitArchetype;
  ruler: Ruler;
  treasury: number; // Buttons & pennies
  parts: number; // Plastic & spare parts
  science: number; // Accumulated science points
  stability: number; // 0-100
  nukes: number;
  unlockedTechs: string[];
  researchingTechId: string | null;
  researchProgress: number;
  allies: string[];
  atWarWith: string[];
  isNeutralPacifist?: boolean;
  isEliminated?: boolean;
  description: string;
}

export interface TechNode {
  id: string;
  name: string;
  cost: number;
  prerequisite: string | null;
  category: 'military' | 'logistics' | 'science';
  effectSummary: string;
  lore: string;
}

export interface EventChoice {
  id: string;
  label: string;
  tooltip: string;
  effect: (state: GameState) => void;
}

export interface GameEvent {
  id: string;
  title: string;
  year: number;
  subtitle: string;
  body: string;
  choices: EventChoice[];
}

export interface ChronicleEntry {
  id: string;
  dateLabel: string;
  text: string;
  kind: 'war' | 'diplomacy' | 'intrigue' | 'nuke' | 'story' | 'tech';
}

export interface GameDate {
  year: number;
  month: number; // 1-12
  week: number; // 1-4
}

export interface GameState {
  screen: 'title' | 'playing';
  bookmarkId: BookmarkId;
  playerFactionId: string;
  date: GameDate;
  paused: boolean;
  speed: 1 | 2 | 4;
  mapMode: MapMode;
  selectedProvinceId: string | null;
  selectedArmyId: string | null;
  activeTab: 'province' | 'diplomacy' | 'tech';
  nukeTargetingMode: boolean;
  provinces: Record<string, ProvinceState>;
  factions: Record<string, Faction>;
  armies: Army[];
  plots: Plot[];
  activeEvent: GameEvent | null;
  triggeredEvents: string[];
  chronicle: ChronicleEntry[];
  lastNukeFlashAt: number;
  lastNukePos: [number, number, number] | null;
  dungeonExpeditionCooldown: number;
  victoryMessage: string | null;
}
