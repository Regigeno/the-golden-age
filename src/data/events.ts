import { WORLD } from '../map/world';
import {
  addStability,
  declareWar,
  eliminate,
  collapse,
  formAlliance,
  launchNuke,
  newArmy,
  setOwner,
  succeed,
  uniteInto,
} from '../sim/actions';
import { addRelation, allied, armiesOf, atWar, dayOfDate, hasTruce, living, log, seatsOf } from '../sim/query';
import { spawnCountry } from '../sim/setup';
import { EventOption, GameState } from '../sim/types';
import { BLUE_SUN, GRAY_SUN, RED_SUN, TREX_WARLORD } from './countries';

interface StoryEvent {
  id: string;
  date: [number, number, number];
  /** Checked daily from the date on. Without a window the event is skipped if the condition fails on the day. */
  cond?: (g: GameState) => boolean;
  /** Days after the date during which the condition keeps being checked. */
  window?: number;
  fire: (g: GameState) => void;
}

const alive = (g: GameState, id: string) => g.countries[id]?.alive === true;
const isPlayer = (g: GameState, id: string) => g.playerId === id;
const capitalSeat = (g: GameState, id: string) => WORLD.regions[g.countries[id].capital].seat;
const seatOf = (key: string) => WORLD.regions[WORLD.regionByKey[key]].seat;

function news(g: GameState, id: string, kicker: string, title: string, body: string, prov?: number): void {
  log(g, title, 'story', prov);
  g.eventQueue.push({ id, kicker, title, body, options: [{ label: 'Continue', hint: '', run: () => undefined }] });
}

function ask(g: GameState, id: string, kicker: string, title: string, body: string, options: EventOption[]): void {
  log(g, title, 'story');
  g.eventQueue.push({ id, kicker, title, body, options });
}

function addTech(g: GameState, id: string, ...techs: string[]): void {
  const c = g.countries[id];
  for (const t of techs) if (!c.techs.includes(t)) c.techs.push(t);
  if (c.research && c.techs.includes(c.research)) c.research = null;
}

function reinforce(g: GameState, id: string, troops: number): void {
  const seat = capitalSeat(g, id);
  const army = g.armies.find((a) => a.owner === id && a.prov === seat && a.troops > 0 && !a.inBattle && a.path.length === 0);
  if (army) army.troops += troops;
  else newArmy(g, id, seat, troops);
}

/** Hands an unclaimed region to a country. */
function grantRegion(g: GameState, key: string, id: string): void {
  const region = WORLD.regions[WORLD.regionByKey[key]];
  if (g.owner[region.seat] !== null) return;
  for (const p of region.provinces) if (g.owner[p] === null) setOwner(g, p, id);
}

function endTruce(g: GameState, a: string, b: string): void {
  g.truces = g.truces.filter((t) => !((t.a === a && t.b === b) || (t.a === b && t.b === a)));
}

/** A scripted detonation: the device is conjured for the story and then used through the normal rules. */
function scriptedNuke(g: GameState, by: string, target: number): void {
  g.countries[by].nukes++;
  launchNuke(g, by, target);
}

function openTheVaults(g: GameState): void {
  g.flags.apocalypse = g.day;
  const until = g.day + 365 * 3;
  for (const c of living(g)) {
    if (c.id === 'funky' || c.id === 'junk') continue;
    scriptedNuke(g, 'funky', capitalSeat(g, c.id));
    if (!c.alive) continue;
    if (c.id !== g.playerId && seatsOf(g, c.id).length <= 2) {
      eliminate(g, c.id, null, `${c.name} is scoured to silent ash.`);
    } else {
      addStability(g, c.id, -20);
    }
  }
  for (const p of WORLD.provinces) {
    if (p.zone === 'rug' && g.owner[p.id] !== 'funky') g.ashUntil[p.id] = Math.max(g.ashUntil[p.id], until);
  }
  for (const r of WORLD.regions) if (r.zone === 'rug') delete g.sieges[r.seat];
  g.ownerVersion++;
  addStability(g, 'funky', -15);
}

const EVENTS: StoryEvent[] = [
  {
    id: 'shell_empire',
    date: [1990, 2, 10],
    cond: (g) => alive(g, 'shell'),
    fire: (g) => {
      const shell = g.countries.shell;
      shell.name = 'Shell Empire';
      addStability(g, 'shell', 10);
      reinforce(g, 'shell', 200);
      const canAlly = alive(g, 'funky') && !atWar(g, 'funky', 'shell') && !allied(g, 'funky', 'shell');
      const intro =
        'Along the cool oak beneath the radiator the scattered Shells gather again. Lakitu, perched in a white plastic cloud half a head above his ranks, fortifies the pipes and declares the Shell Empire.';
      if (canAlly && isPlayer(g, 'funky')) {
        ask(g, 'shell_empire', '1990 - The northern floor stirs', 'Lakitu proposes a pact', `${intro}\n\nHe drifts forward to meet your unarmed delegation. An empire that stands alone, he says, will eventually burn like the Mushroom Palace.`, [
          { label: 'Sign the pact of mutual defense', hint: 'Alliance with the Shell Empire. They will join your defensive wars.', run: (game) => void formAlliance(game, 'funky', 'shell') },
          { label: 'Stand alone', hint: 'No alliance. Relations fall by 15.', run: (game) => addRelation(game, 'funky', 'shell', -15) },
        ]);
      } else if (canAlly && isPlayer(g, 'shell')) {
        ask(g, 'shell_empire', '1990 - The northern floor stirs', 'Captain America marches north, unarmed', `Under your goggles the scattered clans have become the Shell Empire. Now the knockoff emperor of the west wall walks an unarmed delegation onto your oak and offers a pact of mutual defense.`, [
          { label: 'Sign the pact', hint: 'Alliance with the Funky Empire.', run: (game) => void formAlliance(game, 'funky', 'shell') },
          { label: 'Send him home', hint: 'No alliance. Relations fall by 15.', run: (game) => addRelation(game, 'funky', 'shell', -15) },
        ]);
      } else {
        if (canAlly) formAlliance(g, 'funky', 'shell');
        news(g, 'shell_empire', '1990 - The northern floor stirs', 'Lakitu forges the Shell Empire', `${intro}${canAlly ? '\n\nWithin days the Funky Empire and the Shell Empire sign a pact of mutual defense that binds the west wall to the north.' : ''}`, capitalSeat(g, 'shell'));
      }
    },
  },
  {
    id: 'mario_returns',
    date: [1991, 3, 5],
    cond: (g) => alive(g, 'mario'),
    fire: (g) => {
      const mario = g.countries.mario;
      mario.name = 'Mario Empire';
      reinforce(g, 'mario', 400);
      const ambush = (game: GameState) => {
        if (!alive(game, 'funky')) return;
        for (const a of armiesOf(game, 'funky')) if (a.prov === capitalSeat(game, 'funky')) a.troops *= 0.8;
        endTruce(game, 'mario', 'funky');
        declareWar(game, 'mario', 'funky');
      };
      if (isPlayer(g, 'mario')) {
        ask(g, 'mario_returns', '1991 - Under a white strip of tissue', 'An audience with Captain America', 'Your exiles have become a disciplined, ruthless state. Captain America has agreed to hear you in his hall of stacked encyclopedias and will review your terms overnight. You have now seen his gates and his sentry rotations.', [
          { label: 'Attack at dawn', hint: 'War with the Funky Empire. Their capital garrison loses a fifth of its troops to the surprise.', run: ambush },
          { label: 'Mean what you said', hint: 'No war. Relations with the Funky Empire rise by 40.', run: (game) => addRelation(game, 'mario', 'funky', 40) },
        ]);
        return;
      }
      if (!alive(g, 'funky')) return;
      if (isPlayer(g, 'funky')) {
        ask(g, 'mario_returns', '1991 - Under a white strip of tissue', 'Mario returns', '"The east wall has seen enough fire, Captain," Mario says, standing square on the oak step with soot still in the creases of his overalls. "Let us divide the floor in peace before someone worse rises between us."\n\nHe has brought an army out of the east with him.', [
          { label: 'Review the terms overnight', hint: 'You will have your answer at dawn.', run: ambush },
          { label: 'Bar the gates and double the watch', hint: 'Costs 40 buttons. Mario attacks anyway, but without surprise.', run: (game) => {
            game.countries.funky.buttons -= 40;
            endTruce(game, 'mario', 'funky');
            declareWar(game, 'mario', 'funky');
          } },
        ]);
        return;
      }
      ambush(g);
      news(g, 'mario_returns', '1991 - Under a white strip of tissue', 'The Mario War', 'Mario asked Captain America for an alliance and did not wait for the ink to dry. At dawn the Mario Empire threw itself against the walls of the Funkies\' Palace. The parley had been nothing more than a reconnaissance of the gates.', capitalSeat(g, 'funky'));
    },
  },
  {
    id: 'mario_executed',
    date: [1991, 3, 6],
    window: 1500,
    cond: (g) => g.flags.dead_mario !== undefined,
    fire: (g) => {
      news(g, 'mario_executed', 'The east wall is quiet', 'Mario is executed', 'Patrols swept the baseboards, tapping hollow timber and lowering weighted string-lines behind the furniture, until one gray afternoon they found the hideout. Mario and his loyalists were dragged into the pale strip of oak beside the bookcase and lined against the white skirting board. There was no second mercy.', seatOf('slot'));
    },
  },
  {
    id: 'car_empire',
    date: [1992, 2, 10],
    cond: (g) => alive(g, 'car'),
    fire: (g) => {
      g.countries.car.name = 'Car Empire';
      addStability(g, 'car', 10);
      reinforce(g, 'car', 300);
      if (alive(g, 'shell')) addRelation(g, 'car', 'shell', -20);
      news(g, 'car_empire', '1992 - Rubber on hardwood', isPlayer(g, 'car') ? 'You proclaim the Car Empire' : 'Big Car proclaims the Car Empire', 'After five years of exile along the drafty edges of the room, the Cars return under a single commanding chassis: an F1 racer known simply as Big Car. The moment their banners go up along the doorway straightaway, the old poison of 1987 rises again in every Shell patrol they meet.', capitalSeat(g, 'car'));
    },
  },
  {
    id: 'shoebox',
    date: [1992, 9, 15],
    cond: (g) => alive(g, 'funky') && alive(g, 'shell') && alive(g, 'car') && !atWar(g, 'shell', 'car'),
    fire: (g) => {
      const body = 'On an overturned shoebox lid between the dresser and the radiator, Funky clerks lay out slips of lined paper. Shell and Car delegations take opposite edges to testify on what really started the war of 1987. Every witness contradicts the last.';
      if (isPlayer(g, 'funky')) {
        ask(g, 'shoebox', '1992 - The Shoebox Commission', 'An inquiry into 1987', body, [
          { label: 'Hear every witness', hint: 'Costs 30 buttons. Relations with both the Shells and the Cars rise by 15.', run: (game) => {
            game.countries.funky.buttons -= 30;
            addRelation(game, 'funky', 'shell', 15);
            addRelation(game, 'funky', 'car', 15);
          } },
          { label: 'Close the ledger early', hint: 'Nothing changes. The mystery stays unsolved either way.', run: () => undefined },
        ]);
      } else {
        addRelation(g, 'funky', 'shell', 10);
        addRelation(g, 'funky', 'car', 10);
        news(g, 'shoebox', '1992 - The Shoebox Commission', 'The oldest war stays unsolved', `${body}\n\nAt last Captain America ties the pages shut with a length of gray thread. Both empires leave with their resentments untouched.`);
      }
    },
  },
  {
    id: 'dungeon_found',
    date: [1993, 4, 10],
    fire: (g) => {
      news(g, 'dungeon_found', '1993 - Beneath the plaid dust-ruffle', 'The Dungeon of Doom', 'A mapping party lifted the hem of the bedskirt and did not come back. The search party\'s guide string was hauled out severed cleanly just inside the shadow line. Something small, deep crimson and fast lives among the jump-rope snares and loose bedsprings.\n\nNo nation can claim the ground under the bed, and any army that enters loses a twentieth of its strength every day.', seatOf('dungeon_c'));
    },
  },
  {
    id: 'bonfire',
    date: [1994, 3, 1],
    fire: (g) => {
      if (alive(g, 'mushroom') && !isPlayer(g, 'mushroom')) eliminate(g, 'mushroom', null, 'The last of the Mushroom Remnant is swept from beneath the school desk.');
      spawnCountry(g, 'angel', { regions: ['morning_light'], troops: 300, mode: 'force', stability: 80 });
      spawnCountry(g, 'bandit', { regions: ['toy_chest'], troops: 1000, mode: 'force', stability: 55 });
      spawnCountry(g, 'farm', { regions: ['closet'], troops: 400, mode: 'force', stability: 95 });
      spawnCountry(g, 'japanese', { regions: ['desk', 'crayon', 'rug_se'], troops: 1300, mode: 'force', stability: 75 });
      if (alive(g, 'japanese')) {
        addTech(g, 'japanese', 'ramparts');
        g.forts[g.countries.japanese.capital] = Math.max(1, g.forts[g.countries.japanese.capital]);
      }
      if (alive(g, 'farm')) g.forts[g.countries.farm.capital] = 2;
      if (alive(g, 'bandit') && alive(g, 'japanese')) addRelation(g, 'bandit', 'japanese', 40);
      g.flags.rug_open = g.day;
      news(g, 'bonfire', '1994 - Four sudden ascensions', 'A bonfire at the heart of the rug', 'In the lee of the toy chest rises the Bandit Empire under a slack-jawed Zombie. On a bright patch near the window, the Angel Empire of the white Unicorn. Beside the closet door, the fenced commonwealth of the Farm Empire. And beside the school desk, the Japanese Empire, ordered with rigid precision by a miniature Bus Driver.\n\nAlmost at once the four stack splinters, cardboard and crayon stubs in the exact centre of the blue wool and set it ablaze, announcing that the centre of the world belongs to them now.', seatOf('rug_heart'));
    },
  },
  {
    id: 'unicorn',
    date: [1994, 4, 5],
    cond: (g) => alive(g, 'angel') && !isPlayer(g, 'angel'),
    fire: (g) => {
      collapse(g, 'angel', 'the Unicorn is dead.');
      if (alive(g, 'bandit')) grantRegion(g, 'morning_light', 'bandit');
      news(g, 'unicorn', '1994 - Blood at the bonfire', 'The Unicorn is assassinated', 'In the confusion of smoke and shifting shadows an assassin reached the Unicorn of the Angels. The gilded horn snapped clean against the oak. Without their sovereign the Angel Empire did not merely falter; it collapsed on the spot, and its bright enclave near the window stands empty.\n\nSuspicion roars through the smoke like a draft.', seatOf('morning_light'));
    },
  },
  {
    id: 'world_war',
    date: [1994, 4, 20],
    cond: (g) => alive(g, 'funky') && (alive(g, 'japanese') || alive(g, 'bandit')),
    fire: (g) => {
      for (const id of ['japanese', 'bandit']) {
        if (!alive(g, id) || isPlayer(g, id)) continue;
        endTruce(g, id, 'funky');
        declareWar(g, id, 'funky');
      }
      const carJoins = (game: GameState) => {
        for (const id of ['japanese', 'bandit']) if (alive(game, id) && !allied(game, 'car', id)) declareWar(game, 'car', id);
      };
      const body = 'Before anyone could sort guilt from rumour, the Bus Driver of the Japanese Empire raised one stiff navy arm and issued a formal order of attack against the Funky Empire. From the toy chest the Zombie\'s Bandit legions pour across the carpet.\n\nWithin hours every banner in the bedroom is marching, save one: the Farm Empire has latched its white plastic gates.';
      if (alive(g, 'car') && !atWar(g, 'car', 'funky') && isPlayer(g, 'car')) {
        ask(g, 'world_war', '1994 - The World War', 'The floor catches fire', `${body}\n\nThe Japanese columns threaten your doorway straightaway as much as the dresser.`, [
          { label: 'Roll into the melee', hint: 'War with the Japanese and Bandit Empires, alongside the Funkies.', run: carJoins },
          { label: 'Hold the doorway', hint: 'Stay out for now.', run: () => undefined },
        ]);
        return;
      }
      if (alive(g, 'car') && !atWar(g, 'car', 'funky')) carJoins(g);
      news(g, 'world_war', '1994 - The World War', 'The World War has begun', body, capitalSeat(g, 'funky'));
    },
  },
  {
    id: 'science',
    date: [1994, 8, 1],
    cond: (g) => alive(g, 'funky'),
    fire: (g) => {
      const discover = (game: GameState) => {
        addTech(game, 'funky', 'ramparts', 'drycell', 'nuclear');
        game.countries.funky.nukes += 2;
        game.countries.funky.buttons -= 200;
        game.flags.science = game.day;
        // The AI holds its fire until the scripted strike a month later.
        game.flags.nuke_funky = game.day;
      };
      const body = 'In the sealed dark behind the dresser\'s lowest drawer, scholars and tinkerers tear apart leaking dry-cell batteries, copper coils from a broken transistor radio, cracked lenses and phosphor dust scraped from fallen ceiling stars. They measure, fail, burn their fingers and test again.';
      if (isPlayer(g, 'funky')) {
        ask(g, 'science', '1994 - Behind the lowest drawer', 'The Funkies discover science', `${body}\n\nThey can build two small, dense cylinders bound in copper wire that make the floorboards hum. The cost would empty the treasury.`, [
          { label: '"Do it. End it before there is nothing left to rule."', hint: 'Costs 200 buttons (you may go into debt). Gain Dry-Cell Science, the Copper-Wire Device and 2 nuclear devices. Launch them from the Realm panel.', run: discover },
          { label: 'Seal the drawer', hint: 'No weapons. Stability rises by 10.', run: (game) => addStability(game, 'funky', 10) },
        ]);
        return;
      }
      discover(g);
      news(g, 'science', '1994 - Behind the lowest drawer', 'The Funkies discover science', `${body}\n\nOut of desperation and cold arithmetic, the Funky Empire now holds two nuclear weapons.`, capitalSeat(g, 'funky'));
    },
  },
  {
    id: 'white_flash',
    date: [1994, 9, 1],
    cond: (g) => alive(g, 'funky') && !isPlayer(g, 'funky') && g.flags.science !== undefined && ['bandit', 'japanese'].some((id) => alive(g, id) && atWar(g, 'funky', id)),
    fire: (g) => {
      const erased: string[] = [];
      for (const id of ['bandit', 'japanese']) {
        if (!alive(g, id) || !atWar(g, 'funky', id)) continue;
        const name = g.countries[id].name;
        if (g.countries.funky.nukes > 0) launchNuke(g, 'funky', capitalSeat(g, id));
        else scriptedNuke(g, 'funky', capitalSeat(g, id));
        if (alive(g, id) && !isPlayer(g, id)) eliminate(g, id, null, `${name} is erased into fine gray ash.`);
        erased.push(name);
      }
      news(g, 'white_flash', '1994 - "Do it."', 'Two white, blinding snaps', `There was no thunder and no slow curling smoke. Only a white snap that bleached every shadow in the bedroom for a heartbeat, and a dry rush that flattened the rug fibres in clean, pale circles.\n\n${erased.join(' and ')} ${erased.length > 1 ? 'have' : 'has'} been struck. Silence crashes down across the bedroom.`);
    },
  },
  {
    id: 'bandit_rising',
    date: [1994, 9, 20],
    window: 500,
    cond: (g) => g.flags.dead_bandit !== undefined && g.day - g.flags.dead_bandit >= 25 && !alive(g, 'bandit') && alive(g, 'funky'),
    fire: (g) => {
      const ok = spawnCountry(g, 'bandit', { regions: ['morning_light', 'hamper_nook', 'toy_chest'], troops: 500, mode: 'unowned', name: 'Bandit Horde', ruler: TREX_WARLORD, stability: 40, buttons: 30 });
      if (!ok) return;
      endTruce(g, 'bandit', 'funky');
      declareWar(g, 'bandit', 'funky');
      if (g.countries.funky.techs.includes('nuclear')) g.countries.funky.nukes++;
      news(g, 'bandit_rising', 'Out of the scorched rubble', 'The second Bandit rising', `Surviving Bandits rally behind a towering T-Rex warlord, a brute of jagged teeth and scarred flank who promises to tear the dresser fortress apart.${isPlayer(g, 'funky') && g.countries.funky.techs.includes('nuclear') ? '\n\nBehind the drawer, a third device is ready.' : ''}`, capitalSeat(g, 'bandit'));
    },
  },
  {
    id: 'third_bomb',
    date: [1994, 10, 1],
    window: 520,
    cond: (g) => alive(g, 'bandit') && g.countries.bandit.ruler.name === TREX_WARLORD.name && g.fired.bandit_rising === true && g.day - (g.flags.fired_bandit_rising ?? g.day) >= 14 && alive(g, 'funky') && !isPlayer(g, 'funky') && !isPlayer(g, 'bandit') && g.countries.funky.techs.includes('nuclear') && atWar(g, 'funky', 'bandit'),
    fire: (g) => {
      if (g.countries.funky.nukes > 0) launchNuke(g, 'funky', capitalSeat(g, 'bandit'));
      else scriptedNuke(g, 'funky', capitalSeat(g, 'bandit'));
      if (alive(g, 'bandit')) eliminate(g, 'bandit', null, 'The second Bandit rising lasts less than a morning.');
      news(g, 'third_bomb', 'Without hesitation', 'The third bomb', 'The Funkies did not muster an army to meet the T-Rex warlord. They brought out a third weapon from behind the drawer, aimed it across the carpet, and detonated it. The second Bandit rising lasted less than a morning.');
    },
  },
  {
    id: 'act_of_union',
    date: [1994, 11, 15],
    window: 900,
    cond: (g) => alive(g, 'funky') && alive(g, 'car') && !atWar(g, 'funky', 'car') && !g.wars.some((w) => w.a === 'funky' || w.b === 'funky' || w.a === 'car' || w.b === 'car'),
    fire: (g) => {
      const unite = (game: GameState) => {
        uniteInto(game, 'funky', 'car', 'Funcar Empire');
        addStability(game, 'funky', 10);
      };
      const body = 'On the same overturned shoebox lid where the inquiry into 1987 once failed, two battered sovereigns survey a scarred rug. Neither state can carry its debts alone.\n\n"You built the first law here," Big Car says quietly. "Keep the crown. I will hold your flank."';
      if (isPlayer(g, 'funky')) {
        ask(g, 'act_of_union', 'The Act of Union', 'Big Car offers a union', body, [
          { label: 'Sign the Act of Union', hint: 'The Car Empire folds into yours: its land, armies and treasury. You become the Funcar Empire.', run: unite },
          { label: 'Carry the debts alone', hint: 'No union.', run: () => undefined },
        ]);
      } else if (isPlayer(g, 'car')) {
        ask(g, 'act_of_union', 'The Act of Union', 'A union with the Funkies', 'Captain America meets you on the overturned shoebox lid. Neither state can carry its debts alone. He built the first law in this room; you command its fastest battalions.', [
          { label: 'Keep the crown, Captain. I will hold your flank.', hint: 'Your realm folds into the Funky Empire and you play on as the Funcar Empire.', run: unite },
          { label: 'The Cars answer to no one', hint: 'No union.', run: () => undefined },
        ]);
      } else {
        unite(g);
        news(g, 'act_of_union', 'The Act of Union', 'The Funcar Empire', `${body}\n\nThe Funky Empire and the Car Empire fold into a single colossus: the Funcar Empire.`, capitalSeat(g, 'funky'));
      }
    },
  },
  {
    id: 'farm_vanishes',
    date: [1994, 12, 20],
    cond: (g) => alive(g, 'farm') && !isPlayer(g, 'farm'),
    fire: (g) => {
      const seat = capitalSeat(g, 'farm');
      eliminate(g, 'farm', null, 'The Farm Empire has vanished. Not a single broken rail remains.');
      news(g, 'farm_vanishes', 'Before the year was out', 'The Farm Empire vanishes', 'One evening the cows, sheep, pigs and horses stood calmly inside their white fences beside the closet door, stubbornly neutral, untouched by fire or science. The next morning there was nothing there. Not a broken rail, not a scrap of red barn roof, not a hoofprint in the dust.\n\nNobody ever found a clue. Soldiers still refuse to walk across that empty square.', seat);
    },
  },
  {
    id: 'cap_dies',
    date: [1995, 6, 10],
    cond: (g) => alive(g, 'funky') && g.countries.funky.ruler.name === 'Captain America',
    fire: (g) => {
      const funky = g.countries.funky;
      funky.heir = { ...BLUE_SUN, traits: [...BLUE_SUN.traits] };
      succeed(g, 'funky', 'dies on a folded square of faded flannel', 5);
      funky.heir = { ...RED_SUN, traits: [...RED_SUN.traits] };
      news(g, 'cap_dies', '1995 - The Three Suns', 'The first emperor of the world is dead', 'Five years of sun through the blinds had bleached his blue torso to chalk. Around the flannel waited the court and the three brothers who carry the emblem of the dynasty: Blue Sun, Red Sun and Gray Sun.\n\n"Do not mistake the weapons for the law," Captain America murmured. "The throne is yours, Blue Sun. Keep the room whole."', capitalSeat(g, 'funky'));
    },
  },
  {
    id: 'fratricide',
    date: [1995, 6, 24],
    cond: (g) => alive(g, 'funky') && g.countries.funky.ruler.name === BLUE_SUN.name,
    fire: (g) => {
      const gray = () => ({ ...GRAY_SUN, traits: [...GRAY_SUN.traits] });
      const usurp = (game: GameState) => {
        const funky = game.countries.funky;
        funky.ruler = { ...RED_SUN, traits: [...RED_SUN.traits] };
        funky.heir = gray();
        funky.aggression = 0.6;
        addStability(game, 'funky', -10);
        log(game, `Blue Sun is dead of a "sudden collapse". Red Sun wears the crown of ${funky.name}.`, 'intrigue', capitalSeat(game, 'funky'));
      };
      if (isPlayer(g, 'funky')) {
        ask(g, 'fratricide', 'The succession does not survive the week', 'Red Sun in the shadows', 'Red Sun watched the deathbed from the shadows of the stacked encyclopedias, and jealousy has eaten through him like acid. He sees his brother\'s virtue as a gentle hand unworthy of an empire forged in nuclear fire. Tonight, between sunset and the radiator\'s midnight clank, the inner chambers are unguarded.', [
          { label: 'Post a guard on Blue Sun\'s door', hint: 'Costs 60 buttons. Blue Sun lives and Red Sun is exiled. Gray Sun becomes heir. Stability falls by 5.', run: (game) => {
            game.countries.funky.buttons -= 60;
            game.countries.funky.heir = gray();
            addStability(game, 'funky', -5);
          } },
          { label: 'Look away', hint: 'Red Sun takes the throne: harder and hungrier (+attack, less stable). Stability falls by 10.', run: usurp },
        ]);
        return;
      }
      usurp(g);
      news(g, 'fratricide', 'The succession does not survive the week', 'Red Sun wears the crown', 'In the dead quiet between sunset and the radiator\'s midnight clank, Red Sun caught his brother unguarded. The court was told of a sudden collapse. By morning Red Sun wore the crown, and everyone in the palace felt the cold change in the air.', capitalSeat(g, 'funky'));
    },
  },
  {
    id: 'lakitu_dies',
    date: [1998, 3, 5],
    cond: (g) => alive(g, 'shell') && g.countries.shell.ruler.name === 'Lakitu',
    fire: (g) => {
      succeed(g, 'shell', 'passes away peacefully beneath the radiator');
      news(g, 'lakitu_dies', '1998 - Beneath the radiator', 'Lakitu is dead', `Old Lakitu watched it all from his floating white cloud and grew quieter with every season. He leaves the Shell Empire to ${g.countries.shell.ruler.name}, a younger, fiercer successor who feels none of his loyalty to the memory of Captain America.`, capitalSeat(g, 'shell'));
    },
  },
  {
    id: 'shell_betrayal',
    date: [1998, 6, 1],
    cond: (g) => alive(g, 'shell') && alive(g, 'funky') && allied(g, 'shell', 'funky') && g.countries.shell.ruler.name !== 'Lakitu',
    fire: (g) => {
      const betray = (game: GameState) => {
        game.flags.shell_betrayal = game.day;
        declareWar(game, 'shell', 'funky');
      };
      if (isPlayer(g, 'shell')) {
        ask(g, 'shell_betrayal', '1998 - Across the braided rug', 'A swollen, arrogant court', 'Your generals look across the rug at the court of the west wall with open disgust and urge you to cast off a hated patron. But too many of your Shells remember 1991 and 1994, when Funky soldiers bled beside them.', [
          { label: 'Keep Lakitu\'s oath', hint: 'The alliance holds. Stability rises by 5.', run: (game) => addStability(game, 'shell', 5) },
          { label: 'Break the alliance', hint: 'War with your old ally. Stability falls by 15, and some companies may not follow you.', run: betray },
        ]);
        return;
      }
      betray(g);
      news(g, 'shell_betrayal', '1998 - Across the braided rug', 'The Betrayal of the Shells', 'Within months of taking power, the new Shell ruler has formally broken the alliance. For eight years the west wall and the north wall were the twin pillars of the bedroom; now their regiments clash across the central wool once more.', capitalSeat(g, 'shell'));
    },
  },
  {
    id: 'shell_rebels',
    date: [1998, 8, 1],
    cond: (g) => g.flags.shell_betrayal !== undefined && alive(g, 'shell') && alive(g, 'funky') && atWar(g, 'shell', 'funky'),
    fire: (g) => {
      for (const army of armiesOf(g, 'shell')) {
        if (army.troops < 100 || army.inBattle) continue;
        const defectors = Math.floor(army.troops * 0.35);
        army.troops -= defectors;
        newArmy(g, 'funky', army.prov, defectors);
      }
      addStability(g, 'shell', -25);
      news(g, 'shell_rebels', 'Under cover of night', 'Rebel Shells cross the lines', 'Disgusted by the broken oath and terrified of what the arsenal behind the dresser would do to their homes, whole companies of Shells have turned on their new sovereign and hailed the pickets of the west wall in hushed voices. A third of the Shell armies now fight for the other side.', capitalSeat(g, 'shell'));
    },
  },
  {
    id: 'red_sun_dies',
    date: [1998, 12, 1],
    cond: (g) => alive(g, 'funky') && g.countries.funky.ruler.name === RED_SUN.name,
    fire: (g) => {
      const funky = g.countries.funky;
      funky.heir = { ...GRAY_SUN, traits: [...GRAY_SUN.traits] };
      succeed(g, 'funky', 'dies amid whispers of poison');
      funky.heir = null;
      funky.aggression = 0.2;
      news(g, 'red_sun_dies', 'The last of the Three Suns', 'The crown falls to Gray Sun', 'Broken by the strain of the campaign and the blood of his brother that never washed off, Red Sun is dead. The crown falls to Gray Sun, who walks the encyclopedia halls at all hours, whispering to empty shadows, convinced the plaster stars are shifting formation to spy on the palace.\n\nOrders issued at noon are reversed by dusk. The empire drifts: enormous, heavily armed and rudderless.', capitalSeat(g, 'funky'));
    },
  },
  {
    id: 'gray_warning',
    date: [1999, 3, 1],
    cond: (g) => alive(g, 'funky') && g.countries.funky.ruler.name === GRAY_SUN.name,
    fire: (g) => {
      if (isPlayer(g, 'funky')) {
        news(g, 'gray_warning', '1999 - Generals who answer to no conscience', 'The high command grows restless', 'Around your throne, generals and bureaucrats have filled the vacuum. They have begun to speak of the floor itself as contaminated and treacherous, and of the vaults behind the lower dresser drawer.');
      } else {
        news(g, 'gray_warning', '1999 - Generals who answer to no conscience', 'A rudderless colossus', `${g.countries.funky.name} has ${g.countries.funky.techs.includes('nuclear') ? 'a nuclear stockpile and ' : ''}a sovereign who cannot tell border dispatches from the ghosts of two dead brothers. Its high command has begun to call the whole floor contaminated.\n\nIf Gray Sun still sits the throne by midsummer, something terrible will happen. An assassin could change who holds the keys (select their land, then Diplomacy, then Plot).`, capitalSeat(g, 'funky'));
      }
    },
  },
  {
    id: 'apocalypse',
    date: [1999, 6, 15],
    cond: (g) => alive(g, 'funky') && g.countries.funky.ruler.name === GRAY_SUN.name,
    fire: (g) => {
      if (isPlayer(g, 'funky')) {
        ask(g, 'apocalypse', '1999 - Ash', 'The vaults behind the drawer', 'There is no border incident, no coalition massing on the rug, no ultimatum on the dresser steps. Yet the high command, echoing the dread that pours from the throne, has decided that the Planet itself is beneath them. They ask for the keys.', [
          { label: 'Refuse, and dismiss the generals', hint: 'Stability falls by 15. The floor lives.', run: (game) => addStability(game, 'funky', -15) },
          { label: 'Open the vaults', hint: 'Every other capital on the floor is destroyed and the rug turns to ash for three years.', run: openTheVaults },
        ]);
        return;
      }
      openTheVaults(g);
      news(g, 'apocalypse', '1999 - Ash', 'Flash follows flash', `Without cause, provocation or mercy, ${g.countries.funky.name} has opened the vaults and loosed its nuclear stockpile across the entire bedroom floor. The tiny civilizations along the baseboards never knew a war had been declared before the white glare swallowed them.\n\nThe braided carpet has turned gray and brittle. Armies standing in ash wither by the day.`);
    },
  },
  {
    id: 'exodus',
    date: [2000, 1, 15],
    cond: (g) => g.flags.apocalypse !== undefined && alive(g, 'funky'),
    fire: (g) => {
      if (isPlayer(g, 'funky')) {
        addTech(g, 'funky', 'curtain');
        news(g, 'exodus', '2000 - The Moon', 'A way up the curtain', 'Your engineers have lashed together shoelaces, rubber bands and ruler-bridges to scale the curtain beside the window. High above, a pale round shelf waits in cold silver light. Something rusted is said to live behind the lamp base.\n\nYour armies can now climb to the Moon from the foot of the curtain.', WORLD.moonLink.floor);
        return;
      }
      const name = g.countries.funky.name;
      eliminate(g, 'funky', null, `${name} climbs the curtain to the Moon and is never heard from again.`);
      news(g, 'exodus', '2000 - Silence on the Moon', `${name} is dead`, 'Having destroyed the Planet for no reason at all, the survivors abandoned it and hauled their diminished court up the curtain folds to a pale round shelf beside the window. They believed they had escaped history.\n\nThe Junk Cars rolled out from behind the picture frame with dimmed headlights and gentle voices, led them into a blind canyon behind the lamp base, and shut the gap like iron doors. It was over in a single silent night. Nobody on the floor below even heard them fall.', WORLD.moonLink.moon);
    },
  },
  {
    id: 'after_dust',
    date: [2004, 2, 1],
    fire: (g) => {
      const plush = spawnCountry(g, 'plush', { regions: ['rug_heart', 'rug_north', 'rug_south', 'rug_nw', 'rug_sw'], troops: 1200, mode: 'unowned' });
      const kaiju = spawnCountry(g, 'kaiju', { regions: ['picture_books', 'mushroom', 'amber_seam', 'rug_ne', 'rug_se'], troops: 1200, mode: 'unowned' });
      const prosthetic = spawnCountry(g, 'prosthetic', { regions: ['toy_chest', 'bedpost_west', 'slot'], troops: 900, mode: 'unowned' });
      if (plush && kaiju) declareWar(g, 'plush', 'kaiju');
      if (prosthetic && plush) declareWar(g, 'prosthetic', 'plush');
      if (prosthetic && kaiju) declareWar(g, 'prosthetic', 'kaiju');
      if (!plush && !kaiju && !prosthetic) return;
      news(g, 'after_dust', '2004 - After the dust', 'The floor recovers enough to bleed again', 'Across the worn centre of the rug rises the Plush Empire, legions of stitched cloth that absorb blows without cracking. Along the oak and the base of the bookcase rises the Kaiju Empire, heavy-tailed vinyl giants whose footsteps shake the loose boards. And out of the old craters crawls the Prosthetic Empire: snapped-off arms and spare heads walking again on borrowed sockets.');
    },
  },
  {
    id: 'seven_nations',
    date: [2005, 3, 1],
    cond: (g) => g.scenarioId !== '2004',
    fire: (g) => {
      const spawns: [string, string[]][] = [
        ['tylonian', ['morning_light']],
        ['alaskan', ['radiator_pipes', 'cold_valves', 'hamper_nook']],
        ['minecraft', ['closet']],
        ['nickelodeon', ['dresser_foot', 'paperclip']],
        ['monster', ['doorway', 'drawer_margin']],
        ['spider', ['sneakers']],
        ['nuks', ['crayon', 'desk']],
      ];
      let any = false;
      for (const [id, regions] of spawns) any = spawnCountry(g, id, { regions, troops: 450, mode: 'unowned' }) || any;
      if (any) news(g, 'seven_nations', '2005 - In the margins', 'New nations along the walls', 'Wherever the old empires left the floor empty, new banners have gone up: a republic in the morning light, tyrannies along the darker walls, a sleepy colossus beneath the window and a neat, angular nation that keeps to itself.');
    },
  },
  {
    id: 'fraying',
    date: [2005, 3, 15],
    cond: (g) => (alive(g, 'plush') || alive(g, 'kaiju')) && g.scenarioId === '2004',
    fire: (g) => {
      for (const id of ['plush', 'kaiju']) {
        if (!alive(g, id)) continue;
        if (isPlayer(g, id)) {
          ask(g, 'fraying', '2005 - Fractures in the camps', 'Fraying stitches, hollow boasts', 'A year of revolutionary war has exhausted your supply lines. The watchers along the oak border whisper that neither great empire will survive the weight of its own war.', [
            { label: 'Rest the legions', hint: 'Lose a tenth of your troops. Stability rises by 10.', run: (game) => {
              for (const a of armiesOf(game, game.playerId)) a.troops *= 0.9;
              addStability(game, game.playerId, 10);
            } },
            { label: 'Requisition harder', hint: 'Gain 80 buttons. Stability falls by 15.', run: (game) => {
              game.countries[game.playerId].buttons += 80;
              addStability(game, game.playerId, -15);
            } },
          ]);
        } else {
          addStability(g, id, -15);
        }
      }
      if (!isPlayer(g, 'plush') && !isPlayer(g, 'kaiju')) {
        news(g, 'fraying', '2005 - Fractures in the camps', 'Fraying stitches, hollow boasts', 'Those who watch the seams of both great armies suspect that neither the Plush Empire nor the Kaiju Empire will survive the weight of their own war. Their stability is failing, and seven nations wait in the margins to carve up the room.');
      }
    },
  },
  {
    id: 'dark_pact',
    date: [2006, 3, 1],
    fire: (g) => {
      const pairs: [string, string][] = [
        ['monster', 'nickelodeon'],
        ['spider', 'nuks'],
      ];
      let any = false;
      for (const [a, b] of pairs) {
        if (!alive(g, a) || !alive(g, b) || isPlayer(g, a) || isPlayer(g, b) || atWar(g, a, b)) continue;
        any = formAlliance(g, a, b) || any;
      }
      if (!any) return;
      if (alive(g, 'tylonian')) for (const id of ['monster', 'nickelodeon', 'spider', 'nuks']) if (alive(g, id)) addRelation(g, id, 'tylonian', -30);
      news(g, 'dark_pact', '2006 - Along the darker walls', 'The engines of tyranny align', `Tazmania, Ninja Turtle, Spiderman and Charmeleon have begun signing pacts with one another. ${isPlayer(g, 'tylonian') ? 'They are looking at your republic. Find friends: Minecraft United keeps its treaties simple, and even Super Teddy can be flattered with gifts.' : 'Against them stands one rare hope: Purrate\'s Tylonian Republic in the morning light.'}`);
    },
  },
  {
    id: 'another_world_war',
    date: [2007, 4, 1],
    cond: (g) => alive(g, 'tylonian'),
    fire: (g) => {
      let any = false;
      for (const id of ['monster', 'spider', 'nickelodeon', 'nuks']) {
        if (!alive(g, id) || isPlayer(g, id) || atWar(g, id, 'tylonian') || allied(g, id, 'tylonian') || hasTruce(g, id, 'tylonian')) continue;
        any = declareWar(g, id, 'tylonian') || any;
      }
      if (any) news(g, 'another_world_war', '2007 - Beneath the faint green stars', 'Another World War', 'Every watcher who remembered 1987 knew the peace would not hold. The tyrannies of the darker walls have marched on the Tylonian Republic, and their pacts are dragging the rest of the room in behind them.', capitalSeat(g, 'tylonian'));
    },
  },
];

/** Fires every story event whose date has come. Events dated before the bookmark's start are history and never fire. */
export function runStoryEvents(game: GameState): void {
  for (const event of EVENTS) {
    if (game.fired[event.id]) continue;
    const day = dayOfDate(game, event.date[0], event.date[1], event.date[2]);
    if (day <= 0) {
      game.fired[event.id] = true;
      continue;
    }
    if (game.day < day) continue;
    if (event.cond && !event.cond(game)) {
      if (game.day >= day + (event.window ?? 0)) game.fired[event.id] = true;
      continue;
    }
    game.fired[event.id] = true;
    game.flags[`fired_${event.id}`] = game.day;
    event.fire(game);
  }
}
