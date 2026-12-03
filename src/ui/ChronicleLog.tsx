import { Layers, ScrollText } from 'lucide-react';
import { MapMode } from '../sim/types';
import { useGameStore } from '../store/gameStore';

export function ChronicleLog() {
  const chronicle = useGameStore((s) => s.chronicle);
  const mapMode = useGameStore((s) => s.mapMode);
  const setMapMode = useGameStore((s) => s.setMapMode);

  const modes: { id: MapMode; label: string }[] = [
    { id: 'political', label: 'Political' },
    { id: 'terrain', label: 'Terrain' },
    { id: 'diplomacy', label: 'Diplomacy' },
  ];

  return (
    <div className="fixed bottom-3 right-3 w-80 z-20 flex flex-col gap-2 pointer-events-auto">
      {/* Map Mode Switcher */}
      <div className="bg-stone-950/90 backdrop-blur-md border border-stone-800 rounded-lg p-1.5 flex items-center justify-between">
        <div className="flex items-center gap-1 text-[10px] text-stone-400 px-1.5">
          <Layers className="w-3 h-3" /> Map
        </div>
        <div className="flex gap-1">
          {modes.map((m) => (
            <button
              key={m.id}
              onClick={() => setMapMode(m.id)}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                mapMode === m.id
                  ? 'bg-amber-600 text-stone-950'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chronicle Feed */}
      <div className="bg-stone-950/90 backdrop-blur-md border border-stone-800 rounded-lg p-2.5 h-36 flex flex-col">
        <div className="text-[10px] uppercase tracking-wider text-amber-400/90 font-semibold flex items-center gap-1.5 mb-1.5">
          <ScrollText className="w-3 h-3" /> Bedroom Chronicle
        </div>
        <div className="overflow-y-auto space-y-1 text-[11px] pr-1 flex-1">
          {chronicle.map((entry) => (
            <div key={entry.id} className="leading-snug text-stone-300">
              <span className="text-stone-500 font-mono text-[10px] mr-1.5">
                [{entry.dateLabel}]
              </span>
              <span
                className={
                  entry.kind === 'nuke'
                    ? 'text-red-400 font-bold'
                    : entry.kind === 'war'
                    ? 'text-orange-300'
                    : entry.kind === 'intrigue'
                    ? 'text-purple-300'
                    : entry.kind === 'diplomacy'
                    ? 'text-emerald-300'
                    : 'text-stone-200'
                }
              >
                {entry.text}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
