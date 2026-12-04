import { ReactNode } from 'react';
import { BookOpen, Coins, Crown, FlaskConical, Pause, Play, Shield, Users } from 'lucide-react';
import { TECH_BY_ID } from '../data/rules';
import { budget, enemiesOf, formatDate, scienceIncome, seatsNeededToWin, seatsOf, troopCap, troopsOf } from '../sim/query';
import { MapMode, useGame, useStore } from '../store/gameStore';
import { signed } from './ui';

const MODES: { id: MapMode; label: string }[] = [
  { id: 'political', label: 'Political' },
  { id: 'terrain', label: 'Terrain' },
  { id: 'diplomatic', label: 'Diplomatic' },
];

const SPEEDS = ['1.6s', '0.8s', '0.4s', '0.2s', '0.07s'];

export function TopBar() {
  const game = useGame();
  const paused = useStore((s) => s.paused);
  const speed = useStore((s) => s.speed);
  const mapMode = useStore((s) => s.mapMode);
  const setPaused = useStore((s) => s.setPaused);
  const setSpeed = useStore((s) => s.setSpeed);
  const setMapMode = useStore((s) => s.setMapMode);
  const openRealm = useStore((s) => s.openRealm);
  const setShowHelp = useStore((s) => s.setShowHelp);
  const quit = useStore((s) => s.quit);

  const you = game.countries[game.playerId];
  const money = budget(game, you.id);
  const troops = troopsOf(game, you.id);
  const cap = troopCap(game, you.id);
  const seats = seatsOf(game, you.id).length;
  const goal = seatsNeededToWin();
  const research = you.research ? TECH_BY_ID[you.research] : null;
  const atWar = enemiesOf(game, you.id).length > 0;

  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-stone-700/80 bg-stone-950/90 px-3 py-2 backdrop-blur-md">
      <button type="button" onClick={openRealm} className="flex items-center gap-2 rounded px-1 py-0.5 hover:bg-stone-800" title="Your realm">
        <span className="h-4 w-4 rounded-sm border border-black/40" style={{ background: you.color }} />
        <span className="font-serif text-[16px] text-stone-50">{you.name}</span>
        {atWar && <span className="rounded bg-red-900 px-1.5 py-0.5 text-[12px] font-semibold text-red-100">At war</span>}
      </button>

      <Stat icon={<Coins size={15} />} label="Buttons" value={String(Math.round(you.buttons))} extra={signed(money.net)} good={money.net >= 0} />
      <Stat icon={<Users size={15} />} label="Troops" value={`${troops}`} extra={`/ ${cap}`} />
      <Stat icon={<Shield size={15} />} label="Stability" value={`${Math.round(you.stability)}`} extra={you.stability < 35 ? 'low' : ''} good={you.stability >= 35} />
      <button type="button" onClick={openRealm} className="rounded px-1 py-0.5 text-left hover:bg-stone-800" title="Research">
        <span className="flex items-center gap-1 text-[12px] uppercase tracking-wide text-stone-400">
          <FlaskConical size={15} /> Research
        </span>
        <span className="block text-[14px] text-stone-100">
          {research ? (
            <>
              {research.name}{' '}
              <span className="text-stone-400">
                {Math.floor(you.researchProgress)}/{research.cost}
              </span>
            </>
          ) : (
            <span className="text-amber-200">Idle · {scienceIncome(game, you.id)}/month</span>
          )}
        </span>
      </button>
      {you.nukes > 0 && (
        <span className="text-[14px] text-stone-100" title="Nuclear devices">
          {you.nukes} device{you.nukes === 1 ? '' : 's'}
        </span>
      )}

      <div className="ml-auto flex flex-wrap items-center gap-2">
        <button type="button" onClick={openRealm} className="flex items-center gap-1.5 rounded border border-amber-900/60 bg-amber-950/50 px-2 py-1 text-[14px] hover:bg-amber-950" title="Seats held, and seats needed to win">
          <Crown size={15} className="text-amber-200" />
          <span>
            Seats {seats}
            <span className="text-stone-400">/{goal}</span>
          </span>
        </button>
        <div className="text-right">
          <div className="font-serif text-[15px] text-stone-50">{formatDate(game)}</div>
          <div className="text-[12px] text-stone-400">Day {game.day}</div>
        </div>
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[14px] font-semibold ${paused ? 'bg-amber-200 text-stone-950' : 'bg-stone-800 text-stone-100'}`}
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
          {paused ? 'Paused' : 'Running'}
        </button>
        <div className="flex overflow-hidden rounded-md border border-stone-600">
          {SPEEDS.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setSpeed(i + 1)}
              className={`px-2 py-1.5 text-[13px] ${speed === i + 1 ? 'bg-stone-200 text-stone-950' : 'bg-stone-900 text-stone-300 hover:bg-stone-800'}`}
              title={`${label} of real time per day (key ${i + 1})`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <div className="flex overflow-hidden rounded-md border border-stone-600">
          {MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setMapMode(mode.id)}
              className={`px-2 py-1.5 text-[13px] ${mapMode === mode.id ? 'bg-stone-200 text-stone-950' : 'bg-stone-900 text-stone-300 hover:bg-stone-800'}`}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setShowHelp(true)} className="rounded p-1.5 text-stone-300 hover:bg-stone-800 hover:text-white" title="How to play" aria-label="How to play">
          <BookOpen size={18} />
        </button>
        <button type="button" onClick={quit} className="rounded px-2 py-1.5 text-[13px] text-stone-300 hover:bg-stone-800 hover:text-white">
          Title
        </button>
      </div>
    </header>
  );
}

function Stat({ icon, label, value, extra, good }: { icon: ReactNode; label: string; value: string; extra?: string; good?: boolean }) {
  return (
    <div>
      <div className="flex items-center gap-1 text-[12px] uppercase tracking-wide text-stone-400">
        {icon}
        {label}
      </div>
      <div className="text-[15px] font-semibold tabular-nums text-stone-50">
        {value}{' '}
        {extra && <span className={good === false ? 'text-red-300' : good ? 'text-emerald-300' : 'text-stone-400'}>{extra}</span>}
      </div>
    </div>
  );
}
