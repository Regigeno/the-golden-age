import { Crown, Handshake, ShieldAlert, Skull, Swords, Users } from 'lucide-react';
import { getFactionProvinces } from '../sim/engine';
import { useGameStore } from '../store/gameStore';

export function DiplomacyPanel() {
  const state = useGameStore();
  const {
    factions,
    playerFactionId,
    plots,
    declareWar,
    proposeAlliance,
    betrayAlliance,
    proposeActOfUnion,
    startPlot,
  } = state;

  const player = factions[playerFactionId];
  if (!player) return null;

  const otherFactions = Object.values(factions).filter(
    (f) => f.id !== playerFactionId && !f.isEliminated
  );

  const myPlots = plots.filter((p) => p.initiatorId === playerFactionId);

  return (
    <div className="space-y-3 text-xs">
      {/* Player Ruler Card (CK3 Layer) */}
      <div className="p-3 rounded-lg bg-stone-900/90 border border-amber-500/30 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-400" />
            <div>
              <div className="font-bold text-stone-100">{player.ruler.name}</div>
              <div className="text-[10px] text-stone-400">
                {player.ruler.title} · Age {player.ruler.age}
              </div>
            </div>
          </div>
          {player.ruler.heirName && (
            <div className="text-right">
              <div className="text-[10px] text-stone-400">Heir</div>
              <div className="text-[11px] font-semibold text-amber-200">{player.ruler.heirName}</div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1">
          {player.ruler.traits.map((t) => (
            <span
              key={t}
              className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-200 text-[10px]"
            >
              {t}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-1 text-center pt-1 border-t border-stone-800 text-[10px]">
          <div className="bg-stone-950/70 rounded py-1">
            <div className="text-stone-400">Martial</div>
            <div className="font-bold text-stone-100">{player.ruler.martial}</div>
          </div>
          <div className="bg-stone-950/70 rounded py-1">
            <div className="text-stone-400">Diplo</div>
            <div className="font-bold text-stone-100">{player.ruler.diplomacy}</div>
          </div>
          <div className="bg-stone-950/70 rounded py-1">
            <div className="text-stone-400">Intrigue</div>
            <div className="font-bold text-stone-100">{player.ruler.intrigue}</div>
          </div>
          <div className="bg-stone-950/70 rounded py-1">
            <div className="text-stone-400">Science</div>
            <div className="font-bold text-stone-100">{player.ruler.science}</div>
          </div>
        </div>
      </div>

      {/* Active Intrigue Plots */}
      {myPlots.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] uppercase tracking-wider text-purple-300 font-semibold">
            Active Plots
          </div>
          {myPlots.map((plot) => {
            const target = factions[plot.targetFactionId];
            return (
              <div key={plot.id} className="p-2 rounded bg-purple-950/35 border border-purple-700/40">
                <div className="flex justify-between text-[11px]">
                  <span className="font-semibold text-purple-200">
                    {plot.type === 'assassinate' ? 'Assassinate' : 'Incite Rebellion'}:{' '}
                    {target?.shortName}
                  </span>
                  <span className="text-purple-300">{Math.round(plot.progress)}%</span>
                </div>
                <div className="w-full h-1.5 bg-stone-900 rounded mt-1 overflow-hidden">
                  <div
                    className="h-full bg-purple-500 transition-all"
                    style={{ width: `${plot.progress}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Foreign Empires */}
      <div className="space-y-2">
        <div className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">
          Empires of the Bedroom ({otherFactions.length})
        </div>

        {otherFactions.map((fac) => {
          const isAlly = player.allies.includes(fac.id);
          const isEnemy = player.atWarWith.includes(fac.id);
          const provCount = getFactionProvinces(state, fac.id).length;

          return (
            <div
              key={fac.id}
              className="p-2.5 rounded-lg bg-stone-900/80 border border-stone-800 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: fac.color }} />
                  <div>
                    <div className="font-bold text-stone-100">{fac.name}</div>
                    <div className="text-[10px] text-stone-400">
                      {fac.ruler.name} · {provCount} provs
                    </div>
                  </div>
                </div>
                <div>
                  {isEnemy && (
                    <span className="px-1.5 py-0.5 rounded bg-red-900/60 text-red-200 text-[10px] font-bold">
                      AT WAR
                    </span>
                  )}
                  {isAlly && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-900/60 text-emerald-200 text-[10px] font-bold">
                      ALLY
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {!isEnemy && !isAlly && (
                  <>
                    <button
                      onClick={() => proposeAlliance(fac.id)}
                      disabled={player.treasury < 30}
                      className="px-2 py-1 rounded bg-emerald-700/30 hover:bg-emerald-700/50 disabled:opacity-40 border border-emerald-600/40 text-emerald-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Handshake className="w-3 h-3" /> Ally (30B)
                    </button>
                    <button
                      onClick={() => declareWar(fac.id)}
                      className="px-2 py-1 rounded bg-red-700/30 hover:bg-red-700/50 border border-red-600/40 text-red-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Swords className="w-3 h-3" /> Declare War
                    </button>
                  </>
                )}

                {isAlly && (
                  <>
                    <button
                      onClick={() => proposeActOfUnion(fac.id)}
                      disabled={player.treasury < 80}
                      className="px-2 py-1 rounded bg-amber-600/30 hover:bg-amber-600/50 disabled:opacity-40 border border-amber-500/50 text-amber-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Users className="w-3 h-3" /> Act of Union (80B)
                    </button>
                    <button
                      onClick={() => betrayAlliance(fac.id)}
                      className="px-2 py-1 rounded bg-red-900/40 hover:bg-red-800/60 border border-red-700/50 text-red-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <ShieldAlert className="w-3 h-3" /> Betray
                    </button>
                  </>
                )}

                <button
                  onClick={() => startPlot('assassinate', fac.id)}
                  disabled={player.treasury < 45}
                  className="px-2 py-1 rounded bg-purple-800/30 hover:bg-purple-800/50 disabled:opacity-40 border border-purple-600/40 text-purple-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Skull className="w-3 h-3" /> Assassinate (45B)
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
