import { RULES } from '../data/rules';
import { WORLD, isMoonLink } from '../map/world';
import { canEnter, findPath } from './path';
import {
  addRelation,
  allied,
  alliesOf,
  armiesIn,
  atWar,
  hasTech,
  hasTruce,
  isAsh,
  living,
  log,
  maxFort,
  provinceCount,
  rand,
  recruitCost,
  relation,
  seatsOf,
  settleCost,
  troopCap,
  troopsOf,
  warBetween,
} from './query';
import { Archetype, Army, Country, GameState, Ruler } from './types';

const REGENT_NAMES: Record<Archetype, string[]> = {
  plastic: ['Sergeant Mold', 'Captain Seam', 'Major Flashline', 'Colonel Hollow', 'Marshal Stamp'],
  shell: ['Elder Ridge', 'Warden Rim', 'Spiny Marshal', 'Green Carapace'],
  car: ['Chrome Outrider', 'Redline', 'The Pit Boss', 'Axle Major'],
  raider: ['Scar Jaw', 'Ragged Rib', 'The Lint Baron', 'Split Knee'],
  animal: ['The Barn Council', 'The Paddock Elders'],
  plush: ['Button Eye', 'Patch Marshal', 'The Velvet Regent', 'Loose Thread'],
  kaiju: ['Ridgeback', 'Vinyl Maw', 'The Tail Lord', 'Painted Fang'],
  prosthetic: ['The Spare Head', 'Left Arm Prime', 'The Socket', 'Wire Knuckle'],
  junk: ['Bent Bumper', 'Rust Door', 'Flat Tire', 'Cracked Grille'],
};

export function makeRegent(game: GameState, country: Country): Ruler {
  const names = REGENT_NAMES[country.archetype].filter((n) => n !== country.ruler.name);
  const pick = () => 3 + Math.floor(rand(game) * 5);
  return {
    name: names[Math.floor(rand(game) * names.length)] ?? 'The Regent',
    title: 'Successor',
    age: 30 + Math.floor(rand(game) * 15),
    martial: pick(),
    diplomacy: pick(),
    intrigue: pick(),
    traits: [],
  };
}

export function setOwner(game: GameState, prov: number, owner: string | null): void {
  if (game.owner[prov] === owner) return;
  game.owner[prov] = owner;
  game.ownerVersion++;
}

export function addStability(game: GameState, id: string, delta: number): void {
  const c = game.countries[id];
  if (!c || !c.alive) return;
  c.stability = Math.max(0, Math.min(100, c.stability + delta));
}

export function newArmy(game: GameState, owner: string, prov: number, troops: number): Army {
  const army: Army = {
    id: game.nextId++,
    owner,
    prov,
    troops,
    path: [],
    progress: 0,
    inBattle: false,
    battleStart: 0,
    retreating: false,
  };
  game.armies.push(army);
  return army;
}

/** Armies are removed by zeroing them; sweep() drops them once nothing is iterating. */
export function sweep(game: GameState): void {
  if (game.armies.some((a) => a.troops <= 0)) game.armies = game.armies.filter((a) => a.troops > 0);
}

function nearestOwnProvince(game: GameState, id: string, from: number): number {
  const origin = WORLD.provinces[from];
  let best = -1;
  let bestDist = Infinity;
  for (let p = 0; p < game.owner.length; p++) {
    if (game.owner[p] !== id) continue;
    const prov = WORLD.provinces[p];
    const d = Math.hypot(prov.x - origin.x, prov.z - origin.z) + Math.abs(prov.y - origin.y) * 10;
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

/** After peace or a broken pact, armies standing on ground they may no longer enter go home. */
export function expelStrays(game: GameState): void {
  for (const army of game.armies) {
    if (army.troops <= 0 || canEnter(game, army.owner, army.prov)) continue;
    const home = nearestOwnProvince(game, army.owner, army.prov);
    if (home < 0) continue;
    army.prov = home;
    army.path = [];
    army.progress = 0;
    army.inBattle = false;
    army.retreating = false;
  }
}

export function eliminate(game: GameState, id: string, heir: string | null, text: string): void {
  const c = game.countries[id];
  if (!c || !c.alive) return;
  c.alive = false;
  game.flags[`dead_${id}`] = game.day;
  for (let p = 0; p < game.owner.length; p++) if (game.owner[p] === id) game.owner[p] = heir;
  game.ownerVersion++;
  for (const a of game.armies) if (a.owner === id) a.troops = 0;
  game.wars = game.wars.filter((w) => w.a !== id && w.b !== id);
  game.alliances = game.alliances.filter(([x, y]) => x !== id && y !== id);
  game.truces = game.truces.filter((t) => t.a !== id && t.b !== id);
  game.plots = game.plots.filter((p) => p.by !== id && p.target !== id);
  for (const key of Object.keys(game.sieges)) if (game.sieges[+key].by === id) delete game.sieges[+key];
  log(game, text, 'realm', WORLD.regions[c.capital].seat);
  if (id === game.playerId && !game.outcome) game.outcome = { kind: 'defeat', text };
  expelStrays(game);
}

export function collapse(game: GameState, id: string, reason: string): void {
  const c = game.countries[id];
  eliminate(game, id, null, `${c.name} collapses: ${reason} Its lands lie unclaimed.`);
}

/**
 * A realm whose stability has run out loses its most distant region to revolt and steadies a little.
 * A realm with a single seat left simply falls apart.
 */
export function revolt(game: GameState, id: string): void {
  const c = game.countries[id];
  const seats = seatsOf(game, id).filter((r) => r !== c.capital);
  if (seats.length === 0) {
    collapse(game, id, 'its people have lost all faith in the throne.');
    return;
  }
  const home = WORLD.regions[c.capital];
  const lost = seats.reduce((far, r) => {
    const a = WORLD.regions[r];
    const b = WORLD.regions[far];
    return Math.hypot(a.x - home.x, a.z - home.z) > Math.hypot(b.x - home.x, b.z - home.z) ? r : far;
  });
  const region = WORLD.regions[lost];
  for (const p of region.provinces) if (game.owner[p] === id) setOwner(game, p, null);
  delete game.sieges[region.seat];
  game.forts[lost] = 0;
  for (const a of game.armies) if (a.owner === id) a.troops *= 0.9;
  c.stability = 25;
  log(game, `Revolt! ${region.name} throws off the rule of ${c.name}. A tenth of its soldiers desert.`, 'realm', region.seat);
}

/** Handles a country losing a seat: capital relocation, or the end of the country. */
function seatLost(game: GameState, loser: string, region: number, taker: string | null): void {
  const c = game.countries[loser];
  if (!c.alive) return;
  const remaining = seatsOf(game, loser);
  if (remaining.length === 0) {
    const takerName = taker ? game.countries[taker].name : null;
    eliminate(
      game,
      loser,
      taker,
      takerName ? `${c.name} has fallen. Its last seat was taken by ${takerName}.` : `${c.name} has been erased from the floor.`,
    );
    return;
  }
  addStability(game, loser, -3);
  if (c.capital === region) {
    remaining.sort((a, b) => WORLD.regions[b].provinces.length - WORLD.regions[a].provinces.length);
    c.capital = remaining[0];
    addStability(game, loser, -10);
    log(game, `The capital of ${c.name} has fallen. The court flees to ${WORLD.provinces[WORLD.regions[c.capital].seat].name}.`, 'war', WORLD.regions[c.capital].seat);
  }
}

/** The seat changes hands and the rest of the region follows it. */
export function captureSeat(game: GameState, region: number, by: string): void {
  const r = WORLD.regions[region];
  const prev = game.owner[r.seat];
  if (prev === by) return;
  const cost = settleCost(game, by);
  for (const p of r.provinces) {
    if (game.owner[p] === prev || game.owner[p] === null) setOwner(game, p, by);
  }
  delete game.sieges[r.seat];
  const taker = game.countries[by];
  if (prev === null) {
    taker.buttons -= cost;
    taker.lastSettleDay = game.day;
    log(game, `${taker.name} settles ${r.name}.`, 'realm', r.seat);
    return;
  }
  game.forts[region] = Math.max(0, game.forts[region] - 1);
  const war = warBetween(game, by, prev);
  if (war) {
    if (war.a === by) war.gainsA++;
    else war.gainsB++;
  }
  addStability(game, by, 2);
  log(game, `${taker.name} captures ${WORLD.provinces[r.seat].name} and ${r.name} from ${game.countries[prev].name}.`, 'war', r.seat);
  seatLost(game, prev, region, by);
}

export function breakAlliance(game: GameState, a: string, b: string): void {
  game.alliances = game.alliances.filter(([x, y]) => !((x === a && y === b) || (x === b && y === a)));
  expelStrays(game);
}

export function formAlliance(game: GameState, a: string, b: string): boolean {
  if (a === b || allied(game, a, b) || atWar(game, a, b)) return false;
  if (!game.countries[a]?.alive || !game.countries[b]?.alive) return false;
  game.alliances.push([a, b]);
  addRelation(game, a, b, 30);
  log(game, `${game.countries[a].name} and ${game.countries[b].name} sign a pact of mutual defense.`, 'diplomacy');
  return true;
}

function addWar(game: GameState, a: string, b: string): void {
  game.truces = game.truces.filter((t) => !((t.a === a && t.b === b) || (t.a === b && t.b === a)));
  game.wars.push({ a, b, startDay: game.day, gainsA: 0, gainsB: 0 });
  addRelation(game, a, b, -60);
}

export function declareWar(game: GameState, a: string, b: string): boolean {
  const ca = game.countries[a];
  const cb = game.countries[b];
  if (a === b || !ca?.alive || !cb?.alive || atWar(game, a, b)) return false;
  if (allied(game, a, b)) {
    breakAlliance(game, a, b);
    addStability(game, a, -15);
    for (const other of living(game)) addRelation(game, a, other.id, -15);
    log(game, `${ca.name} breaks its oath to ${cb.name}!`, 'diplomacy');
  }
  addWar(game, a, b);
  ca.lastWarDay = game.day;
  log(game, `${ca.name} declares war on ${cb.name}!`, 'war', WORLD.regions[cb.capital].seat);

  for (const ally of alliesOf(game, b)) {
    if (ally === a || atWar(game, ally, a) || allied(game, ally, a)) continue;
    addWar(game, ally, a);
    log(game, `${game.countries[ally].name} honours its pact and joins the war against ${ca.name}.`, 'war');
  }
  for (const ally of alliesOf(game, a)) {
    if (ally === b || atWar(game, ally, b) || allied(game, ally, b)) continue;
    if (ally === game.playerId) {
      game.eventQueue.push({
        id: `call_${a}_${b}_${game.day}`,
        kicker: 'Call to arms',
        title: `${ca.name} calls you to war`,
        body: `Your ally ${ca.name} has declared war on ${cb.name} and asks you to march beside them.`,
        options: [
          { label: 'Honour the pact', hint: `You go to war with ${cb.name}.`, run: (g) => joinWar(g, ally, b) },
          { label: 'Stay out of it', hint: `Relations with ${ca.name} drop by 25.`, run: (g) => addRelation(g, ally, a, -25) },
        ],
      });
      continue;
    }
    joinWar(game, ally, b);
  }
  return true;
}

function joinWar(game: GameState, ally: string, enemy: string): void {
  if (atWar(game, ally, enemy) || !game.countries[enemy].alive || !game.countries[ally].alive) return;
  addWar(game, ally, enemy);
  log(game, `${game.countries[ally].name} joins the war against ${game.countries[enemy].name}.`, 'war');
}

function endWar(game: GameState, a: string, b: string): void {
  if (!atWar(game, a, b)) return;
  game.wars = game.wars.filter((w) => !((w.a === a && w.b === b) || (w.a === b && w.b === a)));
  game.truces.push({ a, b, until: game.day + RULES.truceDays });
  addRelation(game, a, b, 15);
  // Borders are tidied: stray provinces go back to whoever holds the region's seat.
  for (const r of WORLD.regions) {
    const seatOwner = game.owner[r.seat];
    if (seatOwner !== a && seatOwner !== b) continue;
    const other = seatOwner === a ? b : a;
    for (const p of r.provinces) if (game.owner[p] === other) setOwner(game, p, seatOwner);
  }
  for (const key of Object.keys(game.sieges)) {
    const siege = game.sieges[+key];
    const owner = game.owner[+key];
    if ((siege.by === a && owner === b) || (siege.by === b && owner === a)) delete game.sieges[+key];
  }
}

/** Peace between two countries also ends the wars their allies joined on either side. */
export function makePeace(game: GameState, a: string, b: string): void {
  if (!atWar(game, a, b)) return;
  endWar(game, a, b);
  for (const ally of alliesOf(game, b)) endWar(game, a, ally);
  for (const ally of alliesOf(game, a)) endWar(game, ally, b);
  log(game, `${game.countries[a].name} and ${game.countries[b].name} make peace. Borders stay where the armies stand.`, 'peace');
  expelStrays(game);
}

export function recruitBlocker(game: GameState, id: string, prov: number): string | null {
  const c = game.countries[id];
  const p = WORLD.provinces[prov];
  if (game.owner[prov] !== id || !p.isSeat) return 'Regiments are raised at seats you own.';
  if (isAsh(game, prov)) return 'Nothing can be raised from ash.';
  if (game.sieges[prov]) return 'This seat is under siege.';
  if (armiesIn(game, prov).some((a) => atWar(game, a.owner, id))) return 'Enemy troops are here.';
  if (c.buttons < recruitCost(c)) return `Needs ${recruitCost(c)} buttons.`;
  if (troopsOf(game, id) + RULES.recruitSize > troopCap(game, id)) return 'Troop capacity reached. Hold more seats to raise more.';
  return null;
}

export function recruit(game: GameState, id: string, prov: number): boolean {
  if (recruitBlocker(game, id, prov)) return false;
  const c = game.countries[id];
  c.buttons -= recruitCost(c);
  const idle = game.armies.find((a) => a.owner === id && a.prov === prov && a.troops > 0 && !a.inBattle && a.path.length === 0);
  if (idle) idle.troops += RULES.recruitSize;
  else newArmy(game, id, prov, RULES.recruitSize);
  return true;
}

export function fortBlocker(game: GameState, id: string, region: number): string | null {
  const c = game.countries[id];
  const seat = WORLD.regions[region].seat;
  if (game.owner[seat] !== id) return 'You do not hold this seat.';
  const level = game.forts[region];
  if (level >= maxFort(c)) return hasTech(c, 'ramparts') ? 'Fort is at its highest level.' : 'Research Encyclopedia Ramparts for level 3.';
  if (c.buttons < RULES.fortCost[level]) return `Needs ${RULES.fortCost[level]} buttons.`;
  if (game.sieges[seat]) return 'This seat is under siege.';
  return null;
}

export function buildFort(game: GameState, id: string, region: number): boolean {
  if (fortBlocker(game, id, region)) return false;
  const c = game.countries[id];
  c.buttons -= RULES.fortCost[game.forts[region]];
  game.forts[region]++;
  return true;
}

export function orderMove(game: GameState, army: Army, dest: number): boolean {
  if (army.troops <= 0 || army.retreating) return false;
  // Finish the step already under way before turning, so armies never jump backwards.
  const from = army.path.length > 0 && army.progress > 0 ? army.path[0] : army.prov;
  if (from !== army.prov) {
    const rest = findPath(game, army.owner, from, dest);
    if (!rest) return false;
    army.path = [from, ...rest];
    return true;
  }
  const path = findPath(game, army.owner, army.prov, dest);
  if (!path) return false;
  army.path = path;
  army.progress = 0;
  return true;
}

export function haltArmy(army: Army): void {
  if (army.retreating) return;
  army.path = army.path.length > 0 && army.progress > 0 ? [army.path[0]] : [];
}

export function splitArmy(game: GameState, army: Army): Army | null {
  if (army.troops < 40 || army.inBattle || army.retreating) return null;
  const half = Math.floor(army.troops / 2);
  army.troops -= half;
  const other = newArmy(game, army.owner, army.prov, half);
  if (army.path.length > 0 && army.progress > 0) {
    other.path = [army.path[0]];
    other.progress = army.progress;
  }
  return other;
}

export function mergeArmies(game: GameState, owner: string, prov: number): Army | null {
  const group = game.armies.filter(
    (a) => a.owner === owner && a.prov === prov && a.troops > 0 && !a.retreating && !(a.path.length > 0 && a.progress > 0),
  );
  if (group.length < 2) return group[0] ?? null;
  const keep = group.reduce((best, a) => (a.troops > best.troops ? a : best));
  for (const a of group) {
    if (a === keep) continue;
    keep.troops += a.troops;
    if (keep.inBattle) keep.battleStart += a.inBattle ? a.battleStart : a.troops;
    a.troops = 0;
  }
  return keep;
}

export function sendGift(game: GameState, from: string, to: string): boolean {
  const c = game.countries[from];
  if (c.buttons < RULES.giftCost || atWar(game, from, to)) return false;
  c.buttons -= RULES.giftCost;
  game.countries[to].buttons += RULES.giftCost;
  addRelation(game, from, to, RULES.giftRelation);
  return true;
}

export function plotChance(game: GameState, by: string, target: string): number {
  const diff = game.countries[by].ruler.intrigue - game.countries[target].ruler.intrigue;
  return Math.max(0.1, Math.min(0.75, 0.35 + diff * 0.06));
}

export function startPlot(game: GameState, by: string, target: string): boolean {
  const c = game.countries[by];
  if (c.buttons < RULES.plotCost || game.plots.some((p) => p.by === by && p.target === target)) return false;
  c.buttons -= RULES.plotCost;
  game.plots.push({ by, target, daysLeft: RULES.plotDays, chance: plotChance(game, by, target) });
  return true;
}

/** The ruler dies. With an heir the realm wobbles; without one it nearly comes apart. */
export function succeed(game: GameState, id: string, cause: string, extraStability = 0): void {
  const c = game.countries[id];
  if (!c.alive) return;
  const old = c.ruler.name;
  const prov = WORLD.regions[c.capital].seat;
  if (c.heir) {
    c.ruler = c.heir;
    c.heir = makeRegent(game, c);
    c.heir.title = 'Heir';
    addStability(game, id, -10 + extraStability);
    log(game, `${old} of ${c.name} ${cause}. ${c.ruler.name} takes the throne.`, 'realm', prov);
  } else {
    c.ruler = makeRegent(game, c);
    c.ruler.title = 'Regent';
    addStability(game, id, -35 + extraStability);
    log(game, `${old} of ${c.name} ${cause} and leaves no heir. ${c.ruler.name} seizes what is left.`, 'realm', prov);
  }
}

/** The second country folds itself into the first. */
export function uniteInto(game: GameState, absorber: string, absorbed: string, newName?: string): void {
  const a = game.countries[absorber];
  const b = game.countries[absorbed];
  if (!a.alive || !b.alive) return;
  const oldName = a.name;
  for (let p = 0; p < game.owner.length; p++) if (game.owner[p] === absorbed) game.owner[p] = absorber;
  game.ownerVersion++;
  for (const army of game.armies) if (army.owner === absorbed) army.owner = absorber;
  a.buttons += b.buttons;
  for (const tech of b.techs) if (!a.techs.includes(tech)) a.techs.push(tech);
  b.alive = false;
  game.wars = game.wars.filter((w) => w.a !== absorbed && w.b !== absorbed);
  game.alliances = game.alliances.filter(([x, y]) => x !== absorbed && y !== absorbed);
  game.truces = game.truces.filter((t) => t.a !== absorbed && t.b !== absorbed);
  game.plots = game.plots.filter((p) => p.by !== absorbed && p.target !== absorbed);
  for (const key of Object.keys(game.sieges)) if (game.sieges[+key].by === absorbed) game.sieges[+key].by = absorber;
  if (newName) a.name = newName;
  if (game.playerId === absorbed) game.playerId = absorber;
  log(game, `Act of Union: ${b.name} folds into ${oldName}${newName ? `, which becomes ${newName}` : ''}.`, 'diplomacy', WORLD.regions[a.capital].seat);
  expelStrays(game);
}

export function buildNuke(game: GameState, id: string): boolean {
  const c = game.countries[id];
  if (!hasTech(c, 'nuclear') || c.buttons < RULES.nukeCost) return false;
  c.buttons -= RULES.nukeCost;
  c.nukes++;
  return true;
}

export function launchNuke(game: GameState, id: string, target: number): boolean {
  const c = game.countries[id];
  if (!c.alive || c.nukes <= 0) return false;
  c.nukes--;
  const prov = WORLD.provinces[target];
  const ring = prov.neighbors.filter((n) => !isMoonLink(target, n));
  for (const army of game.armies) {
    if (army.prov === target) army.troops = 0;
    else if (ring.includes(army.prov)) army.troops = Math.floor(army.troops * 0.5);
  }
  for (const p of [target, ...ring]) {
    game.ashUntil[p] = game.day + RULES.ashDays;
    delete game.sieges[p];
  }
  game.ownerVersion++;
  const victim = game.owner[target];
  log(game, `A white, blinding snap: ${c.name} detonates a nuclear device over ${prov.name}.`, 'nuke', target);
  game.lastNuke = { prov: target, serial: (game.lastNuke?.serial ?? 0) + 1 };
  addStability(game, id, -8);
  for (const other of living(game)) addRelation(game, id, other.id, other.id === victim ? -60 : -20);
  if (victim) {
    addStability(game, victim, prov.isSeat ? -20 : -8);
    if (prov.isSeat) {
      // The seat is erased and its region falls out of anyone's hands.
      game.forts[prov.region] = 0;
      for (const p of WORLD.regions[prov.region].provinces) if (game.owner[p] === victim) setOwner(game, p, null);
      seatLost(game, victim, prov.region, null);
    }
  }
  return true;
}

export interface Answer {
  yes: boolean;
  why: string;
}

export function allianceAnswer(game: GameState, asker: string, target: string): Answer {
  if (atWar(game, asker, target)) return { yes: false, why: 'You are at war.' };
  if (game.countries[target].isolationist) return { yes: false, why: 'They want nothing to do with the rest of the room.' };
  for (const ally of alliesOf(game, asker)) if (atWar(game, ally, target)) return { yes: false, why: `They are at war with your ally ${game.countries[ally].name}.` };
  for (const ally of alliesOf(game, target)) if (atWar(game, ally, asker)) return { yes: false, why: `You are at war with their ally ${game.countries[ally].name}.` };
  const rel = relation(game, asker, target);
  if (rel < RULES.allianceRelation) return { yes: false, why: `Relations are ${rel}; they want at least ${RULES.allianceRelation}. Send gifts.` };
  return { yes: true, why: 'They will accept.' };
}

export function peaceAnswer(game: GameState, asker: string, target: string): Answer {
  const war = warBetween(game, asker, target);
  if (!war) return { yes: false, why: 'You are not at war.' };
  const days = game.day - war.startDay;
  if (days < 60) return { yes: false, why: 'The war has only just begun.' };
  const askerGains = war.a === asker ? war.gainsA : war.gainsB;
  const targetGains = war.a === asker ? war.gainsB : war.gainsA;
  const askerTroops = troopsOf(game, asker);
  const targetTroops = troopsOf(game, target);
  if (askerGains > targetGains || targetTroops < askerTroops * 0.6) return { yes: true, why: 'They are losing and will take peace.' };
  if (targetGains > askerGains && targetTroops > askerTroops && days < 540) return { yes: false, why: 'They are winning and want more.' };
  if (days >= 365) return { yes: true, why: 'Both sides are exhausted.' };
  return { yes: false, why: 'They are not ready to stop yet. Take a seat or outlast them.' };
}

export function unionAnswer(game: GameState, asker: string, target: string): Answer {
  if (!allied(game, asker, target)) return { yes: false, why: 'Only allies will consider a union.' };
  if (game.countries[target].isolationist) return { yes: false, why: 'They will not give up their home.' };
  const rel = relation(game, asker, target);
  if (rel < RULES.unionRelation) return { yes: false, why: `Relations are ${rel}; they want at least ${RULES.unionRelation}.` };
  if (provinceCount(game, target) > provinceCount(game, asker)) return { yes: false, why: 'They are the larger realm and will not be the junior partner.' };
  return { yes: true, why: 'They will fold into your realm.' };
}

export function warBlocker(game: GameState, a: string, b: string): string | null {
  if (atWar(game, a, b)) return 'Already at war.';
  if (hasTruce(game, a, b)) return 'A truce is in force.';
  return null;
}
