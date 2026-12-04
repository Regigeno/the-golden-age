import { TECH_BY_ID } from '../data/rules';
import { WORLD, isMoonLink } from '../map/world';
import { buildFort, buildNuke, declareWar, haltArmy, launchNuke, makePeace, mergeArmies, orderMove, recruit, startPlot } from './actions';
import { routesFrom } from './path';
import {
  allied,
  alliesOf,
  armiesOf,
  atWar,
  dateOf,
  enemiesOf,
  hasTech,
  hasTruce,
  hostileTroopsNear,
  isAsh,
  living,
  maxFort,
  rand,
  recruitCost,
  relation,
  seatsOf,
  settleCost,
  troopsOf,
  warBetween,
} from './query';
import { Army, Country, GameState } from './types';

const RESEARCH_ORDER = ['ramparts', 'logistics', 'ledgers', 'drycell', 'nuclear'];
const SETTLE_COOLDOWN = 420;
const WAR_COOLDOWN = 540;
const NUKE_COOLDOWN = 45;

function stagger(id: string): number {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return sum;
}

function isLosing(game: GameState, c: Country): boolean {
  for (const w of game.wars) {
    if (w.a !== c.id && w.b !== c.id) continue;
    const other = w.a === c.id ? w.b : w.a;
    const lost = w.a === c.id ? w.gainsB : w.gainsA;
    const won = w.a === c.id ? w.gainsA : w.gainsB;
    if (lost > won || troopsOf(game, other) > troopsOf(game, c.id) * 1.5) return true;
  }
  return false;
}

function aiEconomy(game: GameState, c: Country): void {
  if (!c.research) {
    c.research =
      RESEARCH_ORDER.find((id) => !hasTech(c, id) && (!TECH_BY_ID[id].requires || hasTech(c, TECH_BY_ID[id].requires!))) ?? null;
  }
  const warring = enemiesOf(game, c.id).length > 0;
  const capitalSeat = WORLD.regions[c.capital].seat;
  const seats = [capitalSeat, ...seatsOf(game, c.id).map((r) => WORLD.regions[r].seat).filter((s) => s !== capitalSeat)];
  const limit = warring ? 3 : 1;
  const reserve = warring ? 0 : 60;
  let raised = 0;
  for (const seat of seats) {
    while (raised < limit && c.buttons - recruitCost(c) >= reserve && recruit(game, c.id, seat)) raised++;
    if (raised > 0) break;
  }
  if (!warring && c.buttons > 320) {
    const ceiling = Math.min(2, maxFort(c));
    const target = [c.capital, ...seatsOf(game, c.id)].find((r) => game.forts[r] < ceiling);
    if (target !== undefined) buildFort(game, c.id, target);
  }
  // Devices are built only by realms that are losing ground: the weapon of last resort.
  if (warring && hasTech(c, 'nuclear') && c.nukes < 1 && isLosing(game, c)) buildNuke(game, c.id);
}

function borderingCountries(game: GameState, id: string): string[] {
  const found = new Set<string>();
  for (let p = 0; p < game.owner.length; p++) {
    if (game.owner[p] !== id) continue;
    for (const n of WORLD.provinces[p].neighbors) {
      const other = game.owner[n];
      if (other && other !== id && !isMoonLink(p, n)) found.add(other);
    }
  }
  return [...found];
}

/** A side keeps fighting while it is clearly ahead, and gives up on a stalemate after a year and a half. */
export function wantsPeace(game: GameState, id: string, other: string): boolean {
  const war = warBetween(game, id, other);
  if (!war) return false;
  const days = game.day - war.startDay;
  if (days < 180) return false;
  if (days >= 540) return true;
  const mine = war.a === id ? war.gainsA : war.gainsB;
  const theirs = war.a === id ? war.gainsB : war.gainsA;
  const winning = mine > theirs || (mine === theirs && troopsOf(game, id) > troopsOf(game, other) * 1.5);
  return !winning;
}

function aiDiplomacy(game: GameState, c: Country): void {
  for (const war of [...game.wars]) {
    if (war.a !== c.id && war.b !== c.id) continue;
    const other = war.a === c.id ? war.b : war.a;
    const days = game.day - war.startDay;
    if (other === game.playerId) {
      const flag = `peace_offer_${c.id}`;
      if (wantsPeace(game, c.id, other) && game.day - (game.flags[flag] ?? -9999) > 240 && rand(game) < 0.3) {
        game.flags[flag] = game.day;
        game.eventQueue.push({
          id: `${flag}_${game.day}`,
          kicker: 'Envoys under a strip of white tissue',
          title: `${c.name} offers peace`,
          body: `After ${Math.round(days / 30)} months of war, ${c.ruler.name} proposes to stop the fighting. Borders would stay where the armies stand, followed by a two-year truce.`,
          options: [
            { label: 'Accept the peace', hint: 'The war ends now.', run: (g) => makePeace(g, g.playerId, c.id) },
            { label: 'Fight on', hint: 'The war continues.', run: () => undefined },
          ],
        });
      }
      continue;
    }
    if (c.id > other) continue;
    if (wantsPeace(game, c.id, other) && wantsPeace(game, other, c.id) && rand(game) < 0.35) makePeace(game, c.id, other);
  }

  if (c.ruler.intrigue >= 8 && c.aggression >= 0.5 && c.buttons > 260 && rand(game) < 0.03) {
    const rival = living(game)
      .filter((o) => o.id !== c.id && !allied(game, c.id, o.id) && relation(game, c.id, o.id) <= -30)
      .sort((a, b) => relation(game, c.id, a.id) - relation(game, c.id, b.id))[0];
    if (rival) startPlot(game, c.id, rival.id);
  }

  if (c.aggression <= 0 || c.isolationist || enemiesOf(game, c.id).length > 0) return;
  if (game.day < 365 || game.day - c.lastWarDay < WAR_COOLDOWN || c.stability < 45) return;
  if (rand(game) > c.aggression * 0.05) return;
  const mine = troopsOf(game, c.id);
  let target: string | null = null;
  let bestScore = 0;
  for (const other of borderingCountries(game, c.id)) {
    if (allied(game, c.id, other) || hasTruce(game, c.id, other)) continue;
    let theirs = troopsOf(game, other);
    for (const ally of alliesOf(game, other)) theirs += troopsOf(game, ally) * 0.6;
    const ratio = mine / Math.max(50, theirs);
    if (ratio < 1.3) continue;
    const score = ratio - relation(game, c.id, other) / 50;
    if (score > bestScore) {
      bestScore = score;
      target = other;
    }
  }
  if (target) declareWar(game, c.id, target);
}

export function aiMonthly(game: GameState): void {
  for (const c of living(game)) {
    if (c.id === game.playerId || !c.alive) continue;
    aiEconomy(game, c);
    aiDiplomacy(game, c);
  }
}

interface Target {
  prov: number;
  value: number;
  kind: 'defend' | 'attack' | 'hunt' | 'settle';
}

function aiNukes(game: GameState, c: Country, enemies: string[]): void {
  if (c.nukes <= 0 || enemies.length === 0) return;
  const flag = `nuke_${c.id}`;
  if (game.day - (game.flags[flag] ?? -9999) < NUKE_COOLDOWN || !isLosing(game, c)) return;
  const foe = enemies.map((id) => game.countries[id]).sort((a, b) => troopsOf(game, b.id) - troopsOf(game, a.id))[0];
  const biggest = armiesOf(game, foe.id).sort((a, b) => b.troops - a.troops)[0];
  const capitalSeat = WORLD.regions[foe.capital].seat;
  let target = -1;
  if (
    biggest &&
    biggest.troops >= 400 &&
    game.owner[biggest.prov] !== c.id &&
    !WORLD.provinces[biggest.prov].neighbors.some((n) => game.owner[n] === c.id && WORLD.provinces[n].isSeat)
  ) {
    target = biggest.prov;
  } else if (!isAsh(game, capitalSeat) && game.owner[capitalSeat] === foe.id) {
    target = capitalSeat;
  }
  if (target < 0) return;
  game.flags[flag] = game.day;
  launchNuke(game, c.id, target);
}

function destination(army: Army): number {
  return army.path.length > 0 ? army.path[army.path.length - 1] : army.prov;
}

function aiArmies(game: GameState, c: Country): void {
  const enemies = enemiesOf(game, c.id);
  aiNukes(game, c, enemies);

  const stacked = new Set<number>();
  for (const a of game.armies) {
    if (a.owner !== c.id || a.troops <= 0) continue;
    if (stacked.has(a.prov)) mergeArmies(game, c.id, a.prov);
    stacked.add(a.prov);
  }
  const all = armiesOf(game, c.id)
    .filter((a) => a.troops > 0)
    .sort((a, b) => b.troops - a.troops);
  const armies = all.filter((a) => !a.inBattle && !a.retreating);
  if (armies.length === 0) return;
  const main = all[0];
  const warring = enemies.length > 0;

  const targets: Target[] = [];
  if (warring) {
    for (const r of WORLD.regions) {
      const holder = game.owner[r.seat];
      if (holder === c.id) {
        const besieged = game.sieges[r.seat] !== undefined || game.armies.some((a) => a.prov === r.seat && a.troops > 0 && atWar(game, a.owner, c.id));
        if (besieged) targets.push({ prov: r.seat, value: r.id === c.capital ? 24 : 15, kind: 'defend' });
      } else if (holder && enemies.includes(holder) && !c.isolationist && !isAsh(game, r.seat)) {
        targets.push({ prov: r.seat, value: game.countries[holder].capital === r.id ? 14 : 10, kind: 'attack' });
      }
    }
    for (const a of game.armies) {
      if (a.troops > 0 && !a.retreating && enemies.includes(a.owner) && game.owner[a.prov] === c.id) {
        targets.push({ prov: a.prov, value: 9, kind: 'hunt' });
      }
    }
  } else if (
    c.aggression > 0 &&
    !c.isolationist &&
    c.stability >= 35 &&
    game.day - c.lastSettleDay > SETTLE_COOLDOWN &&
    c.buttons >= settleCost(game, c.id) + 20
  ) {
    // Nobody could live in the rubble of the central carpet until the bonfire of 1994.
    const rugOpen = dateOf(game).getUTCFullYear() >= 1994;
    for (const r of WORLD.regions) {
      if (r.zone === 'dungeon' || r.zone === 'moon' || (r.zone === 'rug' && !rugOpen)) continue;
      if (game.owner[r.seat] === null && !isAsh(game, r.seat)) targets.push({ prov: r.seat, value: 6, kind: 'settle' });
    }
  }

  const assigned = new Map<number, number>();
  const bump = (prov: number) => assigned.set(prov, (assigned.get(prov) ?? 0) + 1);
  let settlers = 0;
  for (const army of armies) {
    const dest = destination(army);
    if (game.owner[dest] === null && WORLD.provinces[dest].isSeat) settlers++;
  }

  for (const army of armies) {
    const siege = game.sieges[army.prov];
    if (army.path.length === 0 && siege && siege.by === c.id) {
      bump(army.prov);
      continue;
    }
    // In wartime the smaller columns fall in behind the main army rather than being picked off alone.
    if (warring && army !== main && army.troops < main.troops * 0.6) {
      const rally = destination(main);
      if (rally !== army.prov && destination(army) !== rally) orderMove(game, army, rally);
      continue;
    }
    if (army.path.length > 0 && (game.day + army.id) % 12 >= 4) {
      bump(destination(army));
      continue;
    }
    const routes = routesFrom(game, c.id, army.prov);
    let best: Target | null = null;
    let bestScore = 0;
    for (const t of targets) {
      const days = routes.days[t.prov];
      if (!Number.isFinite(days)) continue;
      if (t.kind === 'settle' && (settlers >= 1 || army.troops < 150)) continue;
      if (t.kind === 'attack' && army.troops < 150) continue;
      const foe = hostileTroopsNear(game, c.id, t.prov);
      const fort = WORLD.provinces[t.prov].isSeat ? game.forts[WORLD.provinces[t.prov].region] : 0;
      const need = t.kind === 'defend' ? foe * 0.7 : foe * (1.15 + fort * 0.15);
      if (army.troops < need) continue;
      const crowd = assigned.get(t.prov) ?? 0;
      const score = t.value / (days + 10) / (1 + crowd * (t.kind === 'attack' ? 0.5 : 1.5));
      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
    }
    if (best) {
      if (best.prov === army.prov) haltArmy(army);
      else orderMove(game, army, best.prov);
      bump(best.prov);
      if (best.kind === 'settle') settlers++;
      continue;
    }
    // Nothing worth doing: fall back to the nearest seat we hold (the capital when at war).
    let home = -1;
    let homeDays = Infinity;
    for (const regionId of seatsOf(game, c.id)) {
      const seat = WORLD.regions[regionId].seat;
      if (isAsh(game, seat)) continue;
      const days = routes.days[seat] * (warring && regionId === c.capital ? 0.5 : 1);
      if (days < homeDays) {
        homeDays = days;
        home = seat;
      }
    }
    if (home >= 0 && home !== army.prov && destination(army) !== home) orderMove(game, army, home);
  }
}

export function aiDaily(game: GameState): void {
  for (const c of living(game)) {
    if (c.id === game.playerId || !c.alive) continue;
    if ((game.day + stagger(c.id)) % 4 !== 0) continue;
    aiArmies(game, c);
  }
}
