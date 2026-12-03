import {
  Atom,
  Coins,
  Crown,
  FlaskConical,
  Home,
  MapPin,
  Pause,
  Play,
  Radiation,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { formatDate } from '../sim/engine';
import { useGameStore } from '../store/gameStore';

export function TopBar() {
  const date = useGameStore((s) => s.date);
  const paused = useGameStore((s) => s.paused);
  const speed = useGameStore((s) => s.speed);
  const playerFactionId = useGameStore((s) => s.playerFactionId);
  const factions = useGameStore((s) => s.factions);
  const activeTab = useGameStore((s) => s.activeTab);
  const togglePause = useGameStore((s) => s.togglePause);
  const setSpeed = useGameStore((s) => s.setSpeed);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const returnToTitle = useGameStore((s) => s.returnToTitle);

  const player = factions[playerFactionId];
  if (!player) return null;

  return (
    <div className="fixed top-0 left-0 right-0 h-13 bg-stone-950/92 backdrop-blur-md border-b border-amber-500/25 px-3 flex items-center justify-between z-20 text-xs">
      {/* Left: Faction Identity + Resources */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 pr-3 border-r border-stone-800">
          <span
            className="w-3.5 h-3.5 rounded-full ring-2 ring-amber-400/50"
            style={{ backgroundColor: player.color }}
          />
          <div>
            <div className="font-bold text-stone-100 leading-tight">{player.name}</div>
            <div className="text-[10px] text-amber-300/80 leading-tight">{player.ruler.name}</div>
          </div>
        </div>

        <div className="flex items-center gap-3.5 text-stone-200">
          <div className="flex items-center gap-1.5" title="Buttons & Pennies (Treasury)">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-semibold">{player.treasury}</span>
          </div>
          <div className="flex items-center gap-1.5" title="Plastic & Spare Parts">
            <Wrench className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-semibold">{player.parts}</span>
          </div>
          <div className="flex items-center gap-1.5" title="Science">
            <FlaskConical className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-semibold">{player.science}</span>
          </div>
          <div className="flex items-center gap-1.5" title="Stability">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
            <span className="font-semibold">{player.stability}%</span>
          </div>
          {player.nukes > 0 && (
            <div className="flex items-center gap-1.5 text-red-400 font-bold" title="Nuclear Devices">
              <Radiation className="w-3.5 h-3.5 animate-pulse" />
              <span>{player.nukes}</span>
            </div>
          )}
        </div>
      </div>

      {/* Center: Panel Switcher */}
      <div className="flex items-center gap-1 bg-stone-900/90 p-1 rounded-lg border border-stone-800">
        <button
          onClick={() => setActiveTab('province')}
          className={`px-2.5 py-1 rounded flex items-center gap-1.5 cursor-pointer transition-colors ${
            activeTab === 'province'
              ? 'bg-amber-600 text-stone-950 font-bold'
              : 'text-stone-300 hover:bg-stone-800'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          Province
        </button>
        <button
          onClick={() => setActiveTab('diplomacy')}
          className={`px-2.5 py-1 rounded flex items-center gap-1.5 cursor-pointer transition-colors ${
            activeTab === 'diplomacy'
              ? 'bg-amber-600 text-stone-950 font-bold'
              : 'text-stone-300 hover:bg-stone-800'
          }`}
        >
          <Crown className="w-3.5 h-3.5" />
          Court & Intrigue
        </button>
        <button
          onClick={() => setActiveTab('tech')}
          className={`px-2.5 py-1 rounded flex items-center gap-1.5 cursor-pointer transition-colors ${
            activeTab === 'tech'
              ? 'bg-amber-600 text-stone-950 font-bold'
              : 'text-stone-300 hover:bg-stone-800'
          }`}
        >
          <Atom className="w-3.5 h-3.5" />
          Science & Nukes
        </button>
      </div>

      {/* Right: Date & Speed Controls */}
      <div className="flex items-center gap-2">
        <div className="px-2.5 py-1 rounded bg-stone-900 border border-stone-700 font-mono text-amber-200">
          {formatDate(date)}
        </div>

        <button
          onClick={togglePause}
          className={`p-1.5 rounded border cursor-pointer ${
            paused
              ? 'bg-amber-600 border-amber-400 text-stone-950'
              : 'bg-stone-900 border-stone-700 text-stone-200 hover:bg-stone-800'
          }`}
          title="Pause / Resume (Space)"
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
        </button>

        {([1, 2, 4] as const).map((spd) => (
          <button
            key={spd}
            onClick={() => setSpeed(spd)}
            className={`px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${
              !paused && speed === spd
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-stone-900 border-stone-800 text-stone-400 hover:text-stone-200'
            }`}
          >
            {spd}x
          </button>
        ))}

        <button
          onClick={returnToTitle}
          className="ml-1 p-1.5 rounded bg-stone-900 border border-stone-800 text-stone-400 hover:text-stone-100 cursor-pointer"
          title="Return to Bookmark Selection"
        >
          <Home className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
