import { Atom, CheckCircle2, Lock, Radiation } from 'lucide-react';
import { TECH_TREE } from '../data/techTree';
import { useGameStore } from '../store/gameStore';

export function TechPanel() {
  const factions = useGameStore((s) => s.factions);
  const playerFactionId = useGameStore((s) => s.playerFactionId);
  const nukeTargetingMode = useGameStore((s) => s.nukeTargetingMode);
  const startResearch = useGameStore((s) => s.startResearch);
  const buildNuke = useGameStore((s) => s.buildNuke);
  const toggleNukeTargeting = useGameStore((s) => s.toggleNukeTargeting);

  const player = factions[playerFactionId];
  if (!player) return null;

  const hasNukeTech = player.unlockedTechs.includes('nuclear_fission');

  return (
    <div className="space-y-3 text-xs">
      <div>
        <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">
          Behind the Lower Dresser Drawer
        </div>
        <h2 className="text-base font-bold text-stone-100">Science & Nuclear Program</h2>
      </div>

      {/* Nuclear Arsenal Controls */}
      <div
        className={`p-3 rounded-lg border space-y-2 ${
          hasNukeTech
            ? 'bg-red-950/35 border-red-700/60'
            : 'bg-stone-900/70 border-stone-800 opacity-75'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-bold text-red-300">
            <Radiation className="w-4 h-4" />
            Nuclear Stockpile: {player.nukes}
          </div>
          {!hasNukeTech && <span className="text-[10px] text-stone-400">Locked</span>}
        </div>

        {hasNukeTech ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={buildNuke}
              disabled={player.treasury < 90 || player.parts < 70}
              className="py-1.5 px-2 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-40 border border-stone-600 text-stone-100 font-semibold cursor-pointer"
            >
              Build Device (90B, 70P)
            </button>
            <button
              onClick={toggleNukeTargeting}
              disabled={player.nukes <= 0}
              className={`py-1.5 px-2 rounded font-bold cursor-pointer border ${
                nukeTargetingMode
                  ? 'bg-red-600 border-red-300 text-white animate-pulse'
                  : 'bg-red-900/60 hover:bg-red-800 border-red-600 text-red-100 disabled:opacity-40'
              }`}
            >
              {nukeTargetingMode ? 'Click Any Tile!' : 'Deploy Nuke'}
            </button>
          </div>
        ) : (
          <p className="text-[11px] text-stone-400">
            Research Dry-Cell Science and Copper-Wire Nuclear Device to unlock nuclear strikes.
          </p>
        )}
      </div>

      {/* Research Tree */}
      <div className="space-y-2">
        {TECH_TREE.map((tech) => {
          const unlocked = player.unlockedTechs.includes(tech.id);
          const researching = player.researchingTechId === tech.id;
          const prereqMet = !tech.prerequisite || player.unlockedTechs.includes(tech.prerequisite);
          const pct = researching ? Math.min(100, Math.round((player.researchProgress / tech.cost) * 100)) : 0;

          return (
            <div
              key={tech.id}
              className={`p-2.5 rounded-lg border space-y-1.5 ${
                unlocked
                  ? 'bg-emerald-950/30 border-emerald-700/50'
                  : researching
                  ? 'bg-amber-950/35 border-amber-500/60'
                  : 'bg-stone-900/80 border-stone-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="font-bold text-stone-100 flex items-center gap-1.5">
                  {unlocked ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : !prereqMet ? (
                    <Lock className="w-3.5 h-3.5 text-stone-500" />
                  ) : (
                    <Atom className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  {tech.name}
                </div>
                <span className="text-[10px] text-stone-400">{tech.cost} Sci</span>
              </div>

              <div className="text-[11px] text-amber-200/90">{tech.effectSummary}</div>
              <div className="text-[10px] text-stone-400 italic">{tech.lore}</div>

              {researching && (
                <div className="w-full h-1.5 bg-stone-950 rounded overflow-hidden">
                  <div className="h-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} />
                </div>
              )}

              {!unlocked && !researching && (
                <button
                  onClick={() => startResearch(tech.id)}
                  disabled={!prereqMet}
                  className="w-full py-1 rounded bg-stone-800 hover:bg-amber-600 hover:text-stone-950 disabled:opacity-35 text-stone-200 font-semibold text-[11px] cursor-pointer transition-colors"
                >
                  {prereqMet ? 'Begin Research' : 'Requires Prerequisite'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
