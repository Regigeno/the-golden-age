/**
 * Headless balance run: plays a bookmark with every country under AI control and prints a
 * yearly summary. Usage: npx tsx scripts/simtest.ts [scenario] [years] [seed] [player]
 */
import { WORLD } from '../src/map/world';
import { tick } from '../src/sim/engine';
import { budget, dateOf, formatDate, living, provinceCount, seatsOf, troopsOf } from '../src/sim/query';
import { createGame } from '../src/sim/setup';

const scenario = process.argv[2] ?? '1989';
const years = Number(process.argv[3] ?? 16);
const seed = Number(process.argv[4] ?? 1987);
const player = process.argv[5] ?? '__observer__';
const verbose = process.argv.includes('-v');

const game = createGame(scenario, player, seed);
const started = Date.now();
let lastLog = 0;

function summary(): void {
  const rows = living(game)
    .map((c) => {
      const money = budget(game, c.id);
      return `${c.name.padEnd(22)} seats ${String(seatsOf(game, c.id).length).padStart(2)} prov ${String(provinceCount(game, c.id)).padStart(3)} troops ${String(troopsOf(game, c.id)).padStart(5)} btn ${String(Math.round(c.buttons)).padStart(5)} (${money.net >= 0 ? '+' : ''}${money.net}) stab ${String(Math.round(c.stability)).padStart(3)} tech ${c.techs.length} nukes ${c.nukes} ${c.ruler.name}`;
    })
    .join('\n  ');
  const unowned = WORLD.ownableSeats.filter((s) => game.owner[s] === null).length;
  console.log(`\n== ${formatDate(game)} | wars ${game.wars.map((w) => `${w.a}-${w.b}`).join(',') || 'none'} | free seats ${unowned}\n  ${rows}`);
}

summary();
for (let i = 0; i < years * 365; i++) {
  tick(game);
  // With no human at the table, every decision takes the first option.
  for (const event of game.eventQueue) {
    if (verbose) console.log(`  [event ${formatDate(game)}] ${event.title}`);
    if (event.options.length > 1) event.options[0].run(game);
  }
  game.eventQueue.length = 0;
  if (verbose) {
    for (const entry of game.log.filter((e) => e.id > lastLog).reverse()) console.log(`  ${formatDate(game, entry.day)}: ${entry.text}`);
    lastLog = game.log[0]?.id ?? lastLog;
  }
  for (const a of game.armies) {
    if (!Number.isFinite(a.troops) || a.troops < 0) throw new Error(`bad army ${JSON.stringify(a)}`);
    if (!game.countries[a.owner].alive) throw new Error(`army of dead country ${a.owner}`);
  }
  const date = dateOf(game);
  if (date.getUTCMonth() === 0 && date.getUTCDate() === 1) summary();
  if (game.outcome) {
    console.log(`\nOUTCOME ${game.outcome.kind}: ${game.outcome.text}`);
    break;
  }
}
summary();
console.log(`\n${years} years in ${Date.now() - started} ms`);
