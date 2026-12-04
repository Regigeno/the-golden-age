import { ARCHETYPES, RULES, TRAITS, ZONE_RULES } from '../data/rules';
import { nextRandom } from '../map/rng';
import { WORLD } from '../map/world';
import { Army, Country, GameState, LogKind, War } from './types';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function dateOf(game: GameState, day = game.day): Date {
  const [y, m, d] = game.startDate;
  return new Date(Date.UTC(y, m - 1, d) + day * 86400000);
}

export function formatDate(game: GameState, day = game.day): string {
  const date = dateOf(game, day);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function shortDate(game: GameState, day = game.day): string {
  const date = dateOf(game, day);
  return `${MONTHS[date.getUTCMonth()].slice(0, 3)} ${date.getUTCFullYear()}`;
}

/** Day index (relative to the scenario start) of a calendar date. */
export function dayOfDate(game: GameState, y: number, m: number, d = 1): number {
  const [sy, sm, sd] = game.startDate;
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(sy, sm - 1, sd)) / 86400000);
}

export function rand(game: GameState): number {
  const [value, next] = nextRandom(game.seed);
  game.seed = next;
  return value;
}

export function log(game: GameState, text: string, kind: LogKind, prov?: number): void {
  game.log.unshift({ id: game.nextId++, day: game.day, text, kind, prov });
  if (game.log.length > 120) game.log.length = 120;
}

export function living(game: GameState): Country[] {
  return Object.values(game.countries).filter((c) => c.alive);
}

export function warBetween(game: GameState, a: string, b: string): War | undefined {
  return game.wars.find((w) => (w.a === a && w.b === b) || (w.a === b && w.b === a));
}

export function atWar(game: GameState, a: string, b: string): boolean {
  if (a === b) return false;
  return warBetween(game, a, b) !== undefined;
}

export function enemiesOf(game: GameState, id: string): string[] {
  const out: string[] = [];
  for (const w of game.wars) {
    if (w.a === id) out.push(w.b);
    else if (w.b === id) out.push(w.a);
  }
  return out;
}

export function allied(game: GameState, a: string, b: string): boolean {
  if (a === b) return true;
  return game.alliances.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

export function alliesOf(game: GameState, id: string): string[] {
  const out: string[] = [];
  for (const [x, y] of game.alliances) {
    if (x === id) out.push(y);
    else if (y === id) out.push(x);
  }
  return out;
}

export function hasTruce(game: GameState, a: string, b: string): boolean {
  return game.truces.some((t) => t.until > game.day && ((t.a === a && t.b === b) || (t.a === b && t.b === a)));
}

export function relation(game: GameState, a: string, b: string): number {
  return game.relations[pairKey(a, b)] ?? 0;
}

export function addRelation(game: GameState, a: string, b: string, delta: number): void {
  if (a === b) return;
  const key = pairKey(a, b);
  game.relations[key] = Math.max(-100, Math.min(100, (game.relations[key] ?? 0) + delta));
}

export function provincesOf(game: GameState, id: string): number[] {
  const out: number[] = [];
  for (let p = 0; p < game.owner.length; p++) if (game.owner[p] === id) out.push(p);
  return out;
}

export function provinceCount(game: GameState, id: string): number {
  let n = 0;
  for (let p = 0; p < game.owner.length; p++) if (game.owner[p] === id) n++;
  return n;
}

/** Region indexes whose seat this country holds. */
export function seatsOf(game: GameState, id: string): number[] {
  return WORLD.regions.filter((r) => game.owner[r.seat] === id).map((r) => r.id);
}

export function armiesOf(game: GameState, id: string): Army[] {
  return game.armies.filter((a) => a.owner === id);
}

export function troopsOf(game: GameState, id: string): number {
  let sum = 0;
  for (const a of game.armies) if (a.owner === id) sum += a.troops;
  return Math.round(sum);
}

export function hasTech(country: Country, tech: string): boolean {
  return country.techs.includes(tech);
}

export function traitSum(country: Country, key: 'income' | 'attack' | 'defense' | 'stability'): number {
  let sum = 0;
  for (const t of country.ruler.traits) sum += TRAITS[t]?.[key] ?? 0;
  return sum;
}

export function troopCap(game: GameState, id: string): number {
  const c = game.countries[id];
  return Math.round(
    RULES.baseTroopCap +
      seatsOf(game, id).length * RULES.troopCapPerSeat +
      provinceCount(game, id) * RULES.troopCapPerProvince +
      (hasTech(c, 'ledgers') ? 300 : 0),
  );
}

export function isAsh(game: GameState, prov: number): boolean {
  return game.ashUntil[prov] > game.day;
}

export interface Budget {
  gross: number;
  upkeep: number;
  net: number;
}

export function budget(game: GameState, id: string): Budget {
  const c = game.countries[id];
  let base = 0;
  for (let p = 0; p < game.owner.length; p++) {
    if (game.owner[p] !== id || isAsh(game, p)) continue;
    const prov = WORLD.provinces[p];
    base += ZONE_RULES[prov.zone].income;
    if (prov.isSeat) base += RULES.seatIncome + (prov.region === c.capital ? RULES.capitalIncome : 0);
  }
  const modifier = 1 + traitSum(c, 'income') + (hasTech(c, 'ledgers') ? 0.2 : 0);
  const gross = base * modifier * (0.5 + c.stability / 200);
  const upkeep = (troopsOf(game, id) / 100) * RULES.upkeepPer100;
  return { gross: Math.round(gross), upkeep: Math.round(upkeep), net: Math.round(gross - upkeep) };
}

export function scienceIncome(game: GameState, id: string): number {
  const c = game.countries[id];
  const seats = seatsOf(game, id);
  if (seats.length === 0) return 0;
  const base = seats.length * RULES.seatScience + (seats.includes(c.capital) ? RULES.capitalScience : 0);
  return Math.round(base * (hasTech(c, 'drycell') ? 1.6 : 1));
}

export function recruitCost(country: Country): number {
  return ARCHETYPES[country.archetype].recruitCost;
}

/** Every region already held makes the next one dearer to settle. */
export function settleCost(game: GameState, id: string): number {
  return Math.max(1, seatsOf(game, id).length) * RULES.settleCostPerSeat;
}

export function maxFort(country: Country): number {
  return hasTech(country, 'ramparts') ? 3 : 2;
}

export function attackPower(country: Country): number {
  return (
    ARCHETYPES[country.archetype].attack *
    (1 + country.ruler.martial * 0.02) *
    (1 + traitSum(country, 'attack')) *
    (0.9 + country.stability / 500)
  );
}

/** How well a country's army soaks damage in a province. Only the side holding the ground gets terrain and fort bonuses. */
export function defensePower(game: GameState, country: Country, prov: number): number {
  let bonus = traitSum(country, 'defense');
  const owner = game.owner[prov];
  if (owner && (owner === country.id || allied(game, owner, country.id))) {
    const p = WORLD.provinces[prov];
    bonus += ZONE_RULES[p.zone].defense;
    if (p.isSeat) {
      const fort = game.forts[p.region];
      bonus += fort * 0.2 + (fort > 0 && hasTech(country, 'ramparts') ? 0.15 : 0);
    }
  }
  return ARCHETYPES[country.archetype].defense * (1 + bonus);
}

export function seatsNeededToWin(): number {
  return Math.ceil(WORLD.ownableSeats.length * RULES.victoryShare);
}

export function armiesIn(game: GameState, prov: number): Army[] {
  return game.armies.filter((a) => a.prov === prov);
}

export function hostileTroopsNear(game: GameState, id: string, prov: number): number {
  let sum = 0;
  const neighbors = WORLD.provinces[prov].neighbors;
  for (const a of game.armies) {
    if (a.owner === id || !atWar(game, id, a.owner)) continue;
    if (a.prov === prov) sum += a.troops;
    else if (neighbors.includes(a.prov)) sum += a.troops * 0.5;
  }
  return sum;
}
