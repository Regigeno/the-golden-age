import { runStoryEvents } from '../data/events';
import { RULES, TECH_BY_ID } from '../data/rules';
import { WORLD } from '../map/world';
import { addStability, captureSeat, eliminate, revolt, setOwner, succeed, sweep } from './actions';
import { aiDaily, aiMonthly } from './ai';
import { canStep, stepDays } from './path';
import {
  addRelation,
  allied,
  atWar,
  attackPower,
  budget,
  dateOf,
  defensePower,
  isAsh,
  living,
  log,
  rand,
  scienceIncome,
  seatsNeededToWin,
  seatsOf,
  settleCost,
  traitSum,
} from './query';
import { Army, GameState } from './types';

const MIN_SIEGE_TROOPS = 50;

function moveArmies(game: GameState): void {
  for (const army of game.armies) {
    if (army.troops <= 0 || army.inBattle || army.path.length === 0) continue;
    const next = army.path[0];
    if (!canStep(game, army.owner, army.prov, next)) {
      army.path = [];
      army.progress = 0;
      army.retreating = false;
      continue;
    }
    army.progress += 1 / stepDays(game, army.owner, army.prov, next);
    if (army.progress >= 1) {
      army.prov = next;
      army.path.shift();
      army.progress = 0;
      if (army.path.length === 0) army.retreating = false;
    }
  }
}

/** A beaten army falls back to friendly ground next door, or is destroyed if there is none. */
export function rout(game: GameState, army: Army): boolean {
  army.inBattle = false;
  let best = -1;
  let bestScore = 0;
  for (const n of WORLD.provinces[army.prov].neighbors) {
    if (!canStep(game, army.owner, army.prov, n)) continue;
    const owner = game.owner[n];
    let score = owner === army.owner ? 3 : owner && allied(game, owner, army.owner) ? 2 : owner === null ? 1 : 0;
    if (WORLD.provinces[n].zone === 'dungeon') score -= 0.5;
    if (game.armies.some((a) => a.prov === n && a.troops > 0 && atWar(game, a.owner, army.owner))) score -= 5;
    if (score > bestScore) {
      bestScore = score;
      best = n;
    }
  }
  if (best < 0) {
    army.troops = 0;
    return false;
  }
  army.retreating = true;
  army.path = [best];
  army.progress = 0;
  return true;
}

function resolveBattles(game: GameState): void {
  const byProv = new Map<number, Army[]>();
  for (const army of game.armies) {
    if (army.troops <= 0 || army.retreating) continue;
    const list = byProv.get(army.prov);
    if (list) list.push(army);
    else byProv.set(army.prov, [army]);
  }
  for (const [prov, list] of byProv) {
    if (list.length < 2) {
      list[0].inBattle = false;
      continue;
    }
    const foes = list.map((a) => list.filter((b) => atWar(game, a.owner, b.owner)));
    const foeTroops = foes.map((group) => group.reduce((sum, b) => sum + b.troops, 0));
    const damage = list.map(() => 0);
    list.forEach((army, i) => {
      if (foes[i].length === 0) {
        army.inBattle = false;
        return;
      }
      if (!army.inBattle) {
        army.inBattle = true;
        army.battleStart = army.troops;
      }
      const swing = 0.8 + rand(game) * 0.4;
      const strength = army.troops * attackPower(game.countries[army.owner]) * RULES.battleRate * swing;
      for (const foe of foes[i]) {
        damage[list.indexOf(foe)] += (strength * (foe.troops / foeTroops[i])) / defensePower(game, game.countries[foe.owner], prov);
      }
    });
    list.forEach((army, i) => {
      if (foes[i].length === 0) return;
      army.troops = Math.max(0, army.troops - damage[i]);
    });
    list.forEach((army, i) => {
      if (foes[i].length === 0 || army.troops <= 0) return;
      const broken = army.troops <= 15 || army.troops < army.battleStart * 0.5 || army.troops < foeTroops[i] * 0.3;
      if (!broken) return;
      const size = Math.round(army.battleStart);
      const escaped = army.troops > 15 && rout(game, army);
      if (!escaped) army.troops = 0;
      const involvesPlayer = army.owner === game.playerId || foes[i].some((f) => f.owner === game.playerId);
      if (involvesPlayer || size >= 400) {
        const loser = game.countries[army.owner].name;
        const winner = game.countries[foes[i][0].owner].name;
        const place = WORLD.provinces[prov].name;
        log(
          game,
          escaped
            ? `${winner} wins the battle of ${place}. ${loser} retreats with ${Math.round(army.troops)} of ${size} troops.`
            : `${winner} wipes out a ${loser} army of ${size} at ${place}.`,
          'war',
          prov,
        );
      }
    });
  }
}

function hostileArmyIn(game: GameState, id: string, prov: number): boolean {
  return game.armies.some((a) => a.prov === prov && a.troops > 0 && !a.retreating && atWar(game, a.owner, id));
}

/** Enemy countryside changes hands as soon as an army stands on it unopposed. */
function occupy(game: GameState): void {
  for (const army of game.armies) {
    if (army.troops <= 0 || army.inBattle || army.retreating) continue;
    const owner = game.owner[army.prov];
    if (!owner || owner === army.owner || WORLD.provinces[army.prov].isSeat) continue;
    if (!atWar(game, owner, army.owner) || hostileArmyIn(game, army.owner, army.prov)) continue;
    setOwner(game, army.prov, army.owner);
  }
}

function runSieges(game: GameState): void {
  for (const region of WORLD.regions) {
    if (region.zone === 'dungeon') continue;
    const seat = region.seat;
    const owner = game.owner[seat];
    const present = game.armies.filter((a) => a.prov === seat && a.troops > 0 && !a.retreating && !a.inBattle && a.path.length === 0);
    let candidates: Army[] = [];
    if (owner === null) {
      if (!isAsh(game, seat)) {
        candidates = present.filter((a) => a.troops >= RULES.minSettleTroops && game.countries[a.owner].buttons >= settleCost(game, a.owner));
      }
    } else {
      candidates = present.filter((a) => atWar(game, a.owner, owner));
      if (candidates.reduce((sum, a) => sum + a.troops, 0) < MIN_SIEGE_TROOPS) candidates = [];
    }
    const current = game.sieges[seat];
    if (candidates.length === 0) {
      if (current) {
        current.days -= 2;
        if (current.days <= 0) delete game.sieges[seat];
      }
      continue;
    }
    let by = candidates.reduce((best, a) => (a.troops > best.troops ? a : best)).owner;
    if (current && candidates.some((a) => a.owner === current.by)) by = current.by;
    const needed = owner === null ? RULES.settleDays : RULES.siegeBaseDays + game.forts[region.id] * RULES.siegeDaysPerFort;
    const siege = current && current.by === by ? current : (game.sieges[seat] = { by, days: 0, needed });
    siege.needed = needed;
    siege.days++;
    if (owner !== null && game.forts[region.id] > 0) {
      for (const a of candidates) a.troops *= 1 - 0.003 * game.forts[region.id];
    }
    if (siege.days >= needed) captureSeat(game, region.id, by);
  }
}

function attrition(game: GameState): void {
  for (const army of game.armies) {
    if (army.troops <= 0) continue;
    const zone = WORLD.provinces[army.prov].zone;
    if (zone === 'dungeon') army.troops *= 1 - RULES.dungeonAttrition;
    else if (isAsh(game, army.prov)) army.troops *= 1 - RULES.ashAttrition;
    else continue;
    if (army.troops <= 15) {
      army.troops = 0;
      if (army.owner === game.playerId) {
        log(
          game,
          zone === 'dungeon'
            ? `An army goes silent beneath the bed. The string comes back cut at ${WORLD.provinces[army.prov].name}.`
            : `An army withers away in the ash at ${WORLD.provinces[army.prov].name}.`,
          'war',
          army.prov,
        );
      }
    }
  }
}

function runPlots(game: GameState): void {
  for (const plot of [...game.plots]) {
    plot.daysLeft--;
    if (plot.daysLeft > 0) continue;
    game.plots = game.plots.filter((p) => p !== plot);
    const by = game.countries[plot.by];
    const target = game.countries[plot.target];
    if (!by?.alive || !target?.alive) continue;
    if (rand(game) < plot.chance) {
      log(game, `An assassin sent by ${by.name} reaches ${target.ruler.name}.`, 'intrigue', WORLD.regions[target.capital].seat);
      succeed(game, plot.target, 'is assassinated');
      addRelation(game, plot.by, plot.target, -30);
    } else {
      addRelation(game, plot.by, plot.target, -50);
      addStability(game, plot.by, -3);
      log(game, `${target.name} catches an assassin sent by ${by.name}. The plot has failed.`, 'intrigue', WORLD.regions[target.capital].seat);
    }
  }
}

/** Countryside follows its seat when nobody is fighting over it. */
function tidyBorders(game: GameState): void {
  for (const region of WORLD.regions) {
    const seatOwner = game.owner[region.seat];
    if (!seatOwner || region.zone === 'dungeon') continue;
    for (const p of region.provinces) {
      const owner = game.owner[p];
      if (owner === seatOwner) continue;
      if (owner === null || !atWar(game, owner, seatOwner)) setOwner(game, p, seatOwner);
    }
  }
}

function monthly(game: GameState): void {
  const date = dateOf(game);
  const newYear = date.getUTCMonth() === 0;
  for (const c of living(game)) {
    const money = budget(game, c.id);
    c.buttons += money.net;
    let drift = traitSum(c, 'stability');
    if (c.buttons < 0) {
      for (const a of game.armies) if (a.owner === c.id) a.troops *= 0.94;
      c.buttons = Math.max(c.buttons, -60);
      drift -= 1;
      if (c.id === game.playerId) log(game, 'The treasury is empty. Unpaid soldiers are deserting.', 'realm');
    }
    if (c.stability < 40) drift += 1;
    else if (c.stability < 60 && !game.wars.some((w) => w.a === c.id || w.b === c.id)) drift += 0.5;
    addStability(game, c.id, drift);

    c.science = scienceIncome(game, c.id);
    c.researchProgress = Math.min(c.researchProgress + c.science, c.research ? Infinity : 250);
    if (c.research) {
      const tech = TECH_BY_ID[c.research];
      if (c.researchProgress >= tech.cost) {
        c.researchProgress -= tech.cost;
        c.techs.push(tech.id);
        c.research = null;
        if (c.id === game.playerId) log(game, `Research complete: ${tech.name}. ${tech.effect}`, 'realm');
        else if (tech.id === 'nuclear') log(game, `${c.name} has learned to build nuclear devices.`, 'nuke', WORLD.regions[c.capital].seat);
      }
    }

    if (newYear) {
      c.ruler.age++;
      if (c.heir) c.heir.age++;
      if (c.ruler.age >= 62 && rand(game) < (c.ruler.age - 60) * 0.03) succeed(game, c.id, 'dies of old age');
    }
  }
  for (const [a, b] of game.alliances) addRelation(game, a, b, 1);
  game.truces = game.truces.filter((t) => t.until > game.day);
  tidyBorders(game);
  aiMonthly(game);

  for (const c of living(game)) {
    if (seatsOf(game, c.id).length === 0) eliminate(game, c.id, null, `${c.name} holds no seat and fades from the floor.`);
    else if (c.stability <= 0) revolt(game, c.id);
  }
}

function checkVictory(game: GameState): void {
  if (game.outcome) return;
  const player = game.countries[game.playerId];
  if (!player?.alive) return;
  const held = seatsOf(game, game.playerId).filter((r) => WORLD.regions[r].zone !== 'dungeon').length;
  if (held >= seatsNeededToWin()) {
    game.outcome = {
      kind: 'victory',
      text: `${player.name} holds ${held} of the room's ${WORLD.ownableSeats.length} seats. No banner left on the floor can challenge it.`,
    };
  }
}

/** Advances the world by one day. */
export function tick(game: GameState): void {
  if (game.outcome?.kind === 'defeat') return;
  game.day++;
  moveArmies(game);
  resolveBattles(game);
  occupy(game);
  runSieges(game);
  attrition(game);
  runPlots(game);
  sweep(game);
  if (dateOf(game).getUTCDate() === 1) monthly(game);
  aiDaily(game);
  runStoryEvents(game);
  sweep(game);
  checkVictory(game);
}
