import { WORLD } from '../map/world';
import { enemiesOf, formatDate, shortDate } from '../sim/query';
import { useGame, useStore } from '../store/gameStore';
import { Panel, Swatch } from './ui';

export function Outliner() {
  const game = useGame();
  const open = useStore((s) => s.ordersOpen);
  const setOrdersOpen = useStore((s) => s.setOrdersOpen);
  const selectArmy = useStore((s) => s.selectArmy);
  const selectCountry = useStore((s) => s.selectCountry);
  const focusOn = useStore((s) => s.focusOn);
  const selected = useStore((s) => s.selectedArmy);
  const you = game.playerId;
  const mine = game.armies.filter((a) => a.owner === you && a.troops > 0).sort((a, b) => b.troops - a.troops);
  const wars = enemiesOf(game, you);

  if (!open) {
    return (
      <button type="button" onClick={() => setOrdersOpen(true)} className="pointer-events-auto absolute right-0 top-0 rounded-lg border border-stone-600 bg-stone-950/90 px-3 py-2 text-[14px] font-semibold text-stone-100 shadow-lg">
        Orders
      </button>
    );
  }

  return (
    <Panel title="Orders" onClose={() => setOrdersOpen(false)}>
      <p className="text-[12px] font-semibold uppercase tracking-[0.13em] text-stone-400">Your armies</p>
      <div className="scroll-thin mt-1 max-h-52 overflow-y-auto">
        {mine.length === 0 && <p className="text-[14px] text-stone-400">No army in the field. Raise one at a seat.</p>}
        {mine.map((army) => {
          const prov = WORLD.provinces[army.prov];
          const dest = army.path.length > 0 ? WORLD.provinces[army.path[army.path.length - 1]] : null;
          const note = army.inBattle ? 'in battle' : army.retreating ? 'retreating' : dest ? `to ${dest.name}` : prov.name;
          return (
            <button
              key={army.id}
              type="button"
              onClick={() => {
                selectArmy(army.id);
                focusOn(dest ? dest.id : army.prov);
              }}
              className={`mb-1 flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-[14px] ${army.id === selected ? 'bg-stone-700' : 'hover:bg-stone-800'}`}
            >
              <span className="w-12 shrink-0 tabular-nums font-semibold">{Math.round(army.troops)}</span>
              <span className="min-w-0 flex-1 truncate text-stone-300">{note}</span>
            </button>
          );
        })}
      </div>

      <p className="mb-1 mt-3 text-[12px] font-semibold uppercase tracking-[0.13em] text-stone-400">Wars</p>
      {wars.length === 0 && <p className="text-[14px] text-stone-400">None of yours.</p>}
      {wars.map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => {
            selectCountry(id);
            focusOn(WORLD.regions[game.countries[id].capital].seat);
          }}
          className="mb-1 flex w-full items-center gap-2 text-left text-[14px] hover:underline"
        >
          <Swatch color={game.countries[id].color} />
          <span className="min-w-0 flex-1 truncate">{game.countries[id].name}</span>
        </button>
      ))}
      {game.wars.filter((w) => w.a !== you && w.b !== you).slice(0, 3).map((w) => (
        <p key={`${w.a}|${w.b}`} className="truncate text-[13px] text-stone-500">
          Elsewhere: {game.countries[w.a]?.name} and {game.countries[w.b]?.name}, since {shortDate(game, w.startDay)}
        </p>
      ))}

      <p className="mb-1 mt-3 text-[12px] font-semibold uppercase tracking-[0.13em] text-stone-400">Chronicle</p>
      <div className="scroll-thin max-h-64 overflow-y-auto pr-1">
        {game.log.length === 0 && <p className="text-[14px] text-stone-400">The floor is quiet.</p>}
        {game.log.slice(0, 40).map((entry) => (
          <button
            key={entry.id}
            type="button"
            disabled={entry.prov === undefined}
            onClick={() => entry.prov !== undefined && focusOn(entry.prov)}
            className="mb-1.5 block w-full text-left disabled:cursor-default"
          >
            <span className="text-[12px] text-stone-500">{formatDate(game, entry.day)}</span>
            <span className={`block text-[13px] leading-snug ${entry.kind === 'nuke' ? 'text-amber-200' : entry.kind === 'war' ? 'text-red-200' : 'text-stone-200'}`}>{entry.text}</span>
          </button>
        ))}
      </div>
    </Panel>
  );
}
