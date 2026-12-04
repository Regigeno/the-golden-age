import { ARCHETYPES, RULES, TECH_BY_ID, TECHS, TRAITS, ZONE_RULES } from '../data/rules';
import { WORLD } from '../map/world';
import {
  allianceAnswer,
  breakAlliance,
  buildFort,
  buildNuke,
  declareWar,
  formAlliance,
  fortBlocker,
  haltArmy,
  makePeace,
  mergeArmies,
  peaceAnswer,
  plotChance,
  recruit,
  recruitBlocker,
  sendGift,
  splitArmy,
  startPlot,
  unionAnswer,
  uniteInto,
  warBlocker,
} from '../sim/actions';
import { pathDays, stepDays } from '../sim/path';
import {
  allied,
  alliesOf,
  armiesIn,
  armiesOf,
  atWar,
  attackPower,
  budget,
  enemiesOf,
  formatDate,
  hasTech,
  isAsh,
  living,
  provinceCount,
  recruitCost,
  relation,
  scienceIncome,
  seatsNeededToWin,
  seatsOf,
  settleCost,
  traitSum,
  troopCap,
  troopsOf,
} from '../sim/query';
import { useGame, useStore } from '../store/gameStore';
import { Action, Bar, Label, Panel, Swatch, signed } from './ui';

export function SidePanel() {
  const panel = useStore((s) => s.panel);
  if (panel === 'province') return <ProvincePanel />;
  if (panel === 'army') return <ArmyPanel />;
  if (panel === 'country') return <CountryPanel />;
  if (panel === 'realm') return <RealmPanel />;
  return null;
}

function ProvincePanel() {
  const game = useGame();
  const provId = useStore((s) => s.selectedProv);
  const closePanel = useStore((s) => s.closePanel);
  const selectArmy = useStore((s) => s.selectArmy);
  const selectCountry = useStore((s) => s.selectCountry);
  const focusOn = useStore((s) => s.focusOn);
  const act = useStore((s) => s.act);
  if (provId === null) return null;
  const prov = WORLD.provinces[provId];
  const region = WORLD.regions[prov.region];
  const owner = game.owner[prov.id];
  const you = game.playerId;
  const mine = owner === you;
  const zone = ZONE_RULES[prov.zone];
  const armies = armiesIn(game, prov.id).filter((a) => a.troops > 0);
  const siege = game.sieges[prov.id];
  const ashDays = Math.max(0, Math.ceil(game.ashUntil[prov.id] - game.day));

  return (
    <Panel title={prov.name} onClose={closePanel}>
      <p className="text-[14px] text-stone-300">
        {region.name} · {zone.label}
        {prov.isSeat ? ' · seat' : ''}
      </p>
      <p className="mt-2 text-[14px] leading-relaxed text-stone-200">
        {owner ? (
          <button type="button" className="inline-flex items-center gap-1.5 underline decoration-stone-500 underline-offset-2" onClick={() => selectCountry(owner)}>
            <Swatch color={game.countries[owner].color} />
            {game.countries[owner].name}
            {game.countries[owner].capital === region.id ? ' · capital' : ''}
          </button>
        ) : prov.zone === 'dungeon' ? (
          'Nobody can hold the dark under the bed.'
        ) : (
          'Unclaimed.'
        )}
      </p>
      {prov.isSeat && owner && <p className="mt-1 text-[13px] text-stone-400">Fort level {game.forts[region.id]}</p>}
      {ashDays > 0 && <p className="mt-1 text-[13px] text-stone-300">Scorched ash for another {ashDays} days. Armies here wither.</p>}
      {siege && (
        <p className="mt-1 text-[13px] text-stone-200">
          {owner ? 'Siege' : 'Settlement'} by {game.countries[siege.by].name}: day {siege.days} of {siege.needed}.
        </p>
      )}
      {prov.isSeat && !owner && prov.zone !== 'dungeon' && (
        <p className="mt-2 text-[13px] leading-snug text-stone-300">
          An army of {RULES.minSettleTroops} or more that stands here for {RULES.settleDays} days claims the whole region, at a cost of {RULES.settleCostPerSeat} buttons per seat you already hold.
        </p>
      )}

      <Label>Armies here</Label>
      {armies.length === 0 && <p className="text-[14px] text-stone-400">None.</p>}
      {armies.map((army) => (
        <button
          key={army.id}
          type="button"
          onClick={() => selectArmy(army.id)}
          className="mb-1 flex w-full items-center gap-2 rounded bg-stone-800/80 px-2 py-1.5 text-left text-[14px] hover:bg-stone-700"
        >
          <Swatch color={game.countries[army.owner].color} />
          <span className="flex-1">{game.countries[army.owner].name}</span>
          <span className="tabular-nums">{Math.round(army.troops)}</span>
        </button>
      ))}

      {mine && prov.isSeat && (
        <>
          <Label>Raise</Label>
          <Action
            label={`Raise ${RULES.recruitSize} troops`}
            hint={recruitBlocker(game, you, prov.id) ?? `${recruitCost(game.countries[you])} buttons. Regiments appear here.`}
            disabled={recruitBlocker(game, you, prov.id) !== null}
            onClick={() => act((g) => recruit(g, you, prov.id))}
          />
          <Action
            label={game.forts[region.id] >= 3 ? 'Fort complete' : `Raise the fort to level ${game.forts[region.id] + 1}`}
            hint={fortBlocker(game, you, region.id) ?? `${RULES.fortCost[game.forts[region.id]]} buttons. Each level adds ${RULES.siegeDaysPerFort} days to a siege.`}
            disabled={fortBlocker(game, you, region.id) !== null}
            onClick={() => act((g) => buildFort(g, you, region.id))}
          />
        </>
      )}

      <Label>This ground</Label>
      <p className="text-[13px] leading-relaxed text-stone-300">{region.lore}</p>
      <p className="mt-1 text-[13px] text-stone-400">{zone.note}</p>
      <button type="button" className="mt-3 text-[13px] text-amber-200 underline" onClick={() => focusOn(prov.id)}>
        Centre the camera here
      </button>
    </Panel>
  );
}

function ArmyPanel() {
  const game = useGame();
  const armyId = useStore((s) => s.selectedArmy);
  const closePanel = useStore((s) => s.closePanel);
  const clickMode = useStore((s) => s.clickMode);
  const setClickMode = useStore((s) => s.setClickMode);
  const selectArmy = useStore((s) => s.selectArmy);
  const act = useStore((s) => s.act);
  const army = game.armies.find((a) => a.id === armyId);
  if (!army) return null;
  const country = game.countries[army.owner];
  const prov = WORLD.provinces[army.prov];
  const mine = army.owner === game.playerId;
  const dest = army.path.length > 0 ? WORLD.provinces[army.path[army.path.length - 1]] : null;
  let daysLeft = 0;
  if (dest) {
    const full = pathDays(game, army.owner, army.prov, army.path);
    const first = stepDays(game, army.owner, army.prov, army.path[0]);
    daysLeft = Math.max(1, Math.round(full - first * Math.min(1, army.progress)));
  }
  const here = armiesOf(game, army.owner).filter((a) => a.prov === army.prov && a.troops > 0 && !a.retreating);
  const status = army.inBattle
    ? 'In battle. It fights until it breaks, then falls back.'
    : army.retreating
      ? `Falling back toward ${dest?.name ?? 'safety'}. It will not take orders.`
      : dest
        ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} to ${dest.name}.`
        : 'Standing. Right-click the map to march, or use the button.';

  return (
    <Panel title={`${Math.round(army.troops)} troops`} onClose={closePanel}>
      <p className="flex items-center gap-2 text-[15px] text-stone-100">
        <Swatch color={country.color} /> {country.name}
      </p>
      <p className="mt-1 text-[14px] text-stone-300">
        At {prov.name}, {WORLD.regions[prov.region].name}
      </p>
      <p className="mt-2 text-[14px] leading-relaxed text-stone-200">{status}</p>
      <p className="mt-1 text-[13px] text-stone-400">
        {ARCHETYPES[country.archetype].label}. Attack {attackPower(country).toFixed(2)}. {ARCHETYPES[country.archetype].note}
      </p>
      {mine && (
        <>
          <Label>Orders</Label>
          <Action
            label={clickMode === 'march' ? 'Click a province…' : 'March'}
            hint="Or right-click any province you can reach. Neutral land is closed."
            tone={clickMode === 'march' ? 'good' : 'default'}
            disabled={army.retreating || army.inBattle}
            onClick={() => setClickMode(clickMode === 'march' ? 'select' : 'march')}
          />
          <Action label="Halt" hint="Stops after the step already under way." disabled={army.retreating || army.path.length === 0} onClick={() => act(() => haltArmy(army))} />
          <Action
            label="Split in two"
            hint={army.troops < 40 ? 'Needs at least 40 troops.' : 'The new half stays here.'}
            disabled={army.troops < 40 || army.inBattle || army.retreating}
            onClick={() => {
              const created = act((g) => splitArmy(g, g.armies.find((a) => a.id === army.id)!));
              if (created) selectArmy(created.id);
            }}
          />
          <Action
            label="Merge armies here"
            hint={here.length < 2 ? 'No other idle army of yours is standing here.' : `${here.length} armies combine.`}
            disabled={here.length < 2}
            onClick={() => act((g) => mergeArmies(g, army.owner, army.prov))}
          />
        </>
      )}
    </Panel>
  );
}

function CountryPanel() {
  const game = useGame();
  const id = useStore((s) => s.selectedCountry);
  const closePanel = useStore((s) => s.closePanel);
  const act = useStore((s) => s.act);
  const notify = useStore((s) => s.notify);
  const focusOn = useStore((s) => s.focusOn);
  if (!id || !game.countries[id]?.alive) return null;
  const them = game.countries[id];
  const me = game.playerId;
  const mine = id === me;
  const rel = relation(game, me, id);
  const friends = allied(game, me, id);
  const war = atWar(game, me, id);
  const truce = game.truces.find((t) => t.until > game.day && ((t.a === me && t.b === id) || (t.a === id && t.b === me)));
  const plot = game.plots.find((p) => p.by === me && p.target === id);
  const alliance = allianceAnswer(game, me, id);
  const peace = war ? peaceAnswer(game, me, id) : null;
  const union = unionAnswer(game, me, id);
  const blocked = warBlocker(game, me, id);

  return (
    <Panel title={them.name} onClose={closePanel}>
      <p className="text-[14px] text-stone-300">{them.blurb}</p>
      <p className="mt-2 text-[14px] text-stone-100">
        {them.ruler.title} {them.ruler.name}, age {them.ruler.age}
      </p>
      <p className="text-[13px] text-stone-400">{them.ruler.traits.map((t) => TRAITS[t]?.text ?? t).join(' · ') || 'No particular reputation.'}</p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[13px]">
        <Stat label="Seats" value={String(seatsOf(game, id).length)} />
        <Stat label="Troops" value={String(troopsOf(game, id))} />
        <Stat label="Stability" value={String(Math.round(them.stability))} />
      </div>
      {!mine && (
        <>
          <Label>Relations {signed(rel)}</Label>
          <Bar value={rel + 100} max={200} color={rel >= 0 ? '#4cc26a' : '#d9453a'} />
          <p className="mt-1 text-[13px] text-stone-400">
            {friends ? 'Allied. ' : ''}
            {war ? 'At war. ' : ''}
            {truce ? `Truce until ${formatDate(game, truce.until)}. ` : ''}
            {them.isolationist ? 'They keep to themselves.' : ''}
          </p>
          <Label>Diplomacy</Label>
          <Action
            label={`Send a gift (${RULES.giftCost} buttons)`}
            hint={war ? 'Not while you are at war.' : game.countries[me].buttons < RULES.giftCost ? 'The treasury is short.' : `Relations rise by ${RULES.giftRelation}.`}
            disabled={war || game.countries[me].buttons < RULES.giftCost}
            onClick={() => {
              const next = act((g) => (sendGift(g, me, id) ? relation(g, me, id) : null));
              if (next !== null && next !== undefined) notify(`Gift accepted. Relations are now ${signed(next)}.`);
            }}
          />
          {friends ? (
            <Action label="Break the alliance" hint="Relations fall, and their roads close to you." tone="danger" onClick={() => act((g) => breakAlliance(g, me, id))} />
          ) : (
            <Action label="Propose an alliance" hint={alliance.why} disabled={!alliance.yes} tone="good" onClick={() => act((g) => formAlliance(g, me, id))} />
          )}
          {war ? (
            <Action
              label="Offer peace"
              hint={peace?.why ?? ''}
              disabled={!peace?.yes}
              tone="good"
              onClick={() => {
                act((g) => makePeace(g, me, id));
                notify('Peace is signed. Borders stay where the armies stand.');
              }}
            />
          ) : (
            <Action
              label={friends ? 'Break the oath and declare war' : 'Declare war'}
              hint={blocked ?? 'Their armies, and their allies, will answer.'}
              disabled={blocked !== null}
              tone="danger"
              onClick={() => act((g) => declareWar(g, me, id))}
            />
          )}
          {friends && <Action label="Propose an Act of Union" hint={union.why} disabled={!union.yes} onClick={() => act((g) => uniteInto(g, me, id))} />}
          <Action
            label={plot ? `Plot in motion (${plot.daysLeft} days)` : `Plot an assassination (${RULES.plotCost} buttons)`}
            hint={plot ? `Chance of success: ${Math.round(plot.chance * 100)}%.` : `About ${Math.round(plotChance(game, me, id) * 100)}% chance. Resolves in ${RULES.plotDays} days.`}
            disabled={plot !== undefined || game.countries[me].buttons < RULES.plotCost}
            tone="danger"
            onClick={() => {
              if (act((g) => startPlot(g, me, id))) notify(`Agents are moving. You will know in ${RULES.plotDays} days.`);
            }}
          />
        </>
      )}
      <button type="button" className="mt-2 text-[13px] text-amber-200 underline" onClick={() => focusOn(WORLD.regions[them.capital].seat)}>
        Show their capital
      </button>
    </Panel>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded bg-stone-800/70 py-1.5">
      <div className="text-[12px] uppercase tracking-wide text-stone-400">{label}</div>
      <div className="text-[15px] font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function RealmPanel() {
  const game = useGame();
  const closePanel = useStore((s) => s.closePanel);
  const act = useStore((s) => s.act);
  const notify = useStore((s) => s.notify);
  const selectCountry = useStore((s) => s.selectCountry);
  const focusOn = useStore((s) => s.focusOn);
  const clickMode = useStore((s) => s.clickMode);
  const setClickMode = useStore((s) => s.setClickMode);
  const you = game.countries[game.playerId];
  const money = budget(game, you.id);
  const seats = seatsOf(game, you.id);
  const goal = seatsNeededToWin();
  const research = you.research ? TECH_BY_ID[you.research] : null;
  const plots = game.plots.filter((p) => p.by === you.id && game.countries[p.target]?.alive);

  return (
    <Panel title={you.name} onClose={closePanel}>
      <p className="text-[14px] leading-relaxed text-stone-300">{you.blurb}</p>
      <p className="mt-2 text-[15px] text-stone-50">
        {you.ruler.title} {you.ruler.name}
        <span className="text-stone-400"> · age {you.ruler.age}</span>
      </p>
      <p className="text-[13px] text-stone-300">
        Martial {you.ruler.martial} · Diplomacy {you.ruler.diplomacy} · Intrigue {you.ruler.intrigue}
      </p>
      {you.ruler.traits.map((t) => (
        <p key={t} className="text-[13px] text-stone-400">
          {t}: {TRAITS[t]?.text}
        </p>
      ))}
      {you.heir && (
        <p className="mt-1 text-[13px] text-stone-400">
          Heir: {you.heir.name}, age {you.heir.age}
        </p>
      )}

      <Label>
        Seats {seats.length} of {goal} to win
      </Label>
      <Bar value={seats.length} max={goal} color={you.color} />
      <p className="mt-1 text-[13px] text-stone-400">
        {provinceCount(game, you.id)} provinces · troop cap {troopCap(game, you.id)} · attack {attackPower(you).toFixed(2)}
      </p>

      <Label>Treasury</Label>
      <p className="text-[14px] text-stone-100">
        {signed(money.gross)} income, {money.upkeep} upkeep,{' '}
        <span className={money.net >= 0 ? 'text-emerald-300' : 'text-red-300'}>{signed(money.net)} a month</span>
      </p>
      <p className="text-[13px] text-stone-400">
        Stability {Math.round(you.stability)}
        {traitSum(you, 'stability') ? ` · ruler ${signed(traitSum(you, 'stability'))} a month` : ''}. Income falls as faith fails, and at 0 a region revolts.
      </p>

      <Label>Research · {scienceIncome(game, you.id)} a month</Label>
      {research && (
        <p className="mb-1 text-[13px] text-stone-300">
          {research.name}: {Math.floor(you.researchProgress)} / {research.cost}
        </p>
      )}
      {TECHS.map((tech) => {
        const owned = hasTech(you, tech.id);
        const locked = tech.requires !== null && !hasTech(you, tech.requires);
        const active = you.research === tech.id;
        return (
          <button
            key={tech.id}
            type="button"
            disabled={owned || locked}
            onClick={() =>
              act((g) => {
                g.countries[you.id].research = active ? null : tech.id;
              })
            }
            className={`mb-1 w-full rounded border px-2 py-1.5 text-left disabled:opacity-60 ${active ? 'border-amber-300/70 bg-amber-950/40' : 'border-stone-700 bg-stone-900/40 hover:border-stone-500'}`}
          >
            <span className="text-[14px] text-stone-50">
              {tech.name} <span className="text-stone-400">{owned ? 'known' : locked ? `needs ${TECH_BY_ID[tech.requires!].name}` : `${tech.cost}`}</span>
            </span>
            <span className="block text-[13px] text-stone-300">{tech.effect}</span>
          </button>
        );
      })}

      <Label>The arsenal</Label>
      {hasTech(you, 'nuclear') ? (
        <>
          <p className="mb-1 text-[13px] text-stone-300">{you.nukes} device{you.nukes === 1 ? '' : 's'} ready. A blast erases a seat's whole region and leaves ash for four years.</p>
          <Action
            label={`Build a device (${RULES.nukeCost} buttons)`}
            hint={you.buttons < RULES.nukeCost ? 'The treasury cannot bear it.' : 'The floorboards will hum.'}
            disabled={you.buttons < RULES.nukeCost}
            onClick={() => {
              if (act((g) => buildNuke(g, you.id))) notify('A device is ready behind the drawer.');
            }}
          />
          <Action
            label={clickMode === 'nuke' ? 'Click the target…' : 'Launch a device'}
            hint="Right-click to cancel. This makes enemies of everyone nearby."
            tone="danger"
            disabled={you.nukes <= 0}
            onClick={() => setClickMode(clickMode === 'nuke' ? 'select' : 'nuke')}
          />
        </>
      ) : (
        <p className="text-[13px] text-stone-400">Nuclear devices come after Dry-Cell Science and the Copper-Wire Device.</p>
      )}
      {plots.map((p) => (
        <p key={p.target} className="mt-1 text-[13px] text-stone-300">
          Plot against {game.countries[p.target].name}: {p.daysLeft} days left.
        </p>
      ))}

      <Label>Wars</Label>
      {enemiesOf(game, you.id).length === 0 && <p className="text-[14px] text-stone-400">At peace.</p>}
      {enemiesOf(game, you.id).map((id) => (
        <button key={id} type="button" onClick={() => selectCountry(id)} className="mb-1 flex w-full items-center gap-2 text-left text-[14px] text-red-200 hover:underline">
          <Swatch color={game.countries[id].color} /> {game.countries[id].name}
        </button>
      ))}
      {alliesOf(game, you.id).length > 0 && (
        <p className="mt-1 text-[13px] text-stone-400">Allied with {alliesOf(game, you.id).map((id) => game.countries[id].name).join(', ')}.</p>
      )}

      <Label>The room</Label>
      {living(game)
        .filter((c) => c.id !== you.id)
        .sort((a, b) => b.aggression - a.aggression || a.name.localeCompare(b.name))
        .map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              selectCountry(c.id);
              focusOn(WORLD.regions[c.capital].seat);
            }}
            className="mb-0.5 flex w-full items-center gap-2 rounded px-1 py-1 text-left text-[14px] hover:bg-stone-800"
          >
            <Swatch color={c.color} />
            <span className="min-w-0 flex-1 truncate">{c.name}</span>
            <span className="text-[12px] text-stone-400">{seatsOf(game, c.id).length} seats</span>
          </button>
        ))}
    </Panel>
  );
}
