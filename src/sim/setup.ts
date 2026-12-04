import { COUNTRY_DEFS, CountryDef } from '../data/countries';
import { SCENARIO_BY_ID, ScenarioCountry } from '../data/scenarios';
import { WORLD } from '../map/world';
import { expelStrays, makeRegent, newArmy } from './actions';
import { log, pairKey } from './query';
import { Country, GameState, Ruler } from './types';

function makeCountry(game: GameState, def: CountryDef, overrides: Partial<ScenarioCountry> = {}): Country {
  const country: Country = {
    id: def.id,
    name: overrides.name ?? def.name,
    color: def.color,
    archetype: def.archetype,
    ruler: { ...def.ruler, traits: [...def.ruler.traits], ...(overrides.ruler ?? {}) },
    heir: null,
    buttons: overrides.buttons ?? 80,
    science: 0,
    stability: overrides.stability ?? 60,
    nukes: overrides.nukes ?? 0,
    techs: [...(overrides.techs ?? [])],
    research: null,
    researchProgress: 0,
    capital: 0,
    alive: true,
    aggression: def.aggression,
    isolationist: def.isolationist ?? false,
    blurb: def.blurb,
    lastSettleDay: -9999,
    lastWarDay: -9999,
  };
  if (def.heir === undefined) {
    country.heir = makeRegent(game, country);
    country.heir.title = 'Heir';
  } else if (def.heir) {
    country.heir = { ...def.heir, traits: [...def.heir.traits] };
  }
  return country;
}

export function createGame(scenarioId: string, playerId: string, seed = 1987): GameState {
  const scenario = SCENARIO_BY_ID[scenarioId];
  const game: GameState = {
    scenarioId,
    playerId,
    day: 0,
    startDate: scenario.start,
    seed,
    owner: WORLD.provinces.map(() => null),
    ashUntil: WORLD.provinces.map(() => 0),
    forts: WORLD.regions.map(() => 0),
    sieges: {},
    countries: {},
    armies: [],
    wars: [],
    truces: [],
    alliances: scenario.alliances.map(([a, b]) => [a, b]),
    relations: {},
    plots: [],
    log: [],
    fired: {},
    flags: {},
    eventQueue: [],
    nextId: 1,
    ownerVersion: 0,
    lastNuke: null,
    outcome: null,
    victoryAcknowledged: false,
  };

  for (const entry of scenario.countries) {
    const country = makeCountry(game, COUNTRY_DEFS[entry.id], entry);
    game.countries[entry.id] = country;
    country.capital = WORLD.regionByKey[entry.regions[0]];
    for (const key of entry.regions) {
      for (const p of WORLD.regions[WORLD.regionByKey[key]].provinces) game.owner[p] = entry.id;
    }
    for (const [key, troops] of entry.armies) {
      newArmy(game, entry.id, WORLD.regions[WORLD.regionByKey[key]].seat, troops);
    }
  }
  for (const [a, b] of scenario.wars) {
    game.wars.push({ a, b, startDay: 0, gainsA: 0, gainsB: 0 });
    log(game, `${game.countries[a].name} and ${game.countries[b].name} are already at war.`, 'war', WORLD.regions[game.countries[b].capital].seat);
  }
  for (const [a, b, value] of scenario.relations) game.relations[pairKey(a, b)] = value;
  for (const [key, level] of Object.entries(scenario.forts)) game.forts[WORLD.regionByKey[key]] = level;
  for (const key of scenario.ash) {
    const seat = WORLD.regions[WORLD.regionByKey[key]].seat;
    for (const n of WORLD.provinces[seat].neighbors) {
      if (!WORLD.provinces[n].isSeat && WORLD.provinces[n].zone !== 'moon') game.ashUntil[n] = 500;
    }
  }
  return game;
}

export interface SpawnOptions {
  regions: string[];
  troops: number;
  /** 'unowned' only takes empty regions; 'force' also takes regions from AI countries (never capitals, never the player). */
  mode: 'unowned' | 'force';
  name?: string;
  ruler?: Ruler;
  stability?: number;
  buttons?: number;
}

/** Brings a country onto the map mid-game. Returns false if it could not get any land. */
export function spawnCountry(game: GameState, id: string, options: SpawnOptions): boolean {
  if (game.countries[id]?.alive) return false;
  const granted: number[] = [];
  for (const key of options.regions) {
    const region = WORLD.regions[WORLD.regionByKey[key]];
    const holder = game.owner[region.seat];
    if (holder === null) granted.push(region.id);
    else if (options.mode === 'force' && holder !== game.playerId && game.countries[holder].capital !== region.id) granted.push(region.id);
  }
  if (granted.length === 0) return false;

  const country = makeCountry(game, COUNTRY_DEFS[id], { name: options.name, stability: options.stability ?? 65, buttons: options.buttons ?? 100 });
  if (options.ruler) country.ruler = { ...options.ruler, traits: [...options.ruler.traits] };
  country.capital = granted[0];
  game.countries[id] = country;
  // A reborn country starts with a clean slate.
  for (const key of Object.keys(game.relations)) if (key.split('|').includes(id)) delete game.relations[key];

  for (const regionId of granted) {
    const region = WORLD.regions[regionId];
    const holder = game.owner[region.seat];
    for (const p of region.provinces) {
      if (game.owner[p] === holder || game.owner[p] === null) game.owner[p] = id;
    }
    delete game.sieges[region.seat];
  }
  game.ownerVersion++;
  newArmy(game, id, WORLD.regions[granted[0]].seat, options.troops);
  expelStrays(game);
  return true;
}
