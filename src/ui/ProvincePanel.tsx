import { Compass, Shield, Skull, Swords, UserPlus } from 'lucide-react';
import { PROVINCE_MAP, TERRAIN_MODIFIERS } from '../data/mapProvinces';
import { canEnterProvince } from '../sim/engine';
import { useGameStore } from '../store/gameStore';

export function ProvincePanel() {
  const selectedProvinceId = useGameStore((s) => s.selectedProvinceId);
  const provinces = useGameStore((s) => s.provinces);
  const factions = useGameStore((s) => s.factions);
  const playerFactionId = useGameStore((s) => s.playerFactionId);
  const armies = useGameStore((s) => s.armies);
  const selectedArmyId = useGameStore((s) => s.selectedArmyId);
  const dungeonCooldown = useGameStore((s) => s.dungeonExpeditionCooldown);

  const selectArmy = useGameStore((s) => s.selectArmy);
  const recruitArmy = useGameStore((s) => s.recruitArmy);
  const buildFort = useGameStore((s) => s.buildFort);
  const orderArmyMove = useGameStore((s) => s.orderArmyMove);
  const launchDungeonExpedition = useGameStore((s) => s.launchDungeonExpedition);

  if (!selectedProvinceId) return null;
  const def = PROVINCE_MAP[selectedProvinceId];
  const pState = provinces[selectedProvinceId];
  if (!def || !pState) return null;

  const owner = pState.ownerId ? factions[pState.ownerId] : null;
  const player = factions[playerFactionId];
  const isOwned = pState.ownerId === playerFactionId;
  const localArmies = armies.filter((a) => a.provinceId === selectedProvinceId);
  const terrain = TERRAIN_MODIFIERS[def.terrain];
  const fortCost = player?.unlockedTechs.includes('block_fortifications') ? 35 : 50;

  return (
    <div className="space-y-3 text-xs">
      <div>
        <div className="text-[10px] uppercase tracking-wider text-amber-400/90">{def.region}</div>
        <h2 className="text-base font-bold text-stone-100">{def.name}</h2>
        <p className="text-[11px] text-stone-400 mt-1 leading-relaxed">{def.lore}</p>
      </div>

      {/* Owner & Terrain */}
      <div className="grid grid-cols-2 gap-2 bg-stone-900/80 p-2.5 rounded-lg border border-stone-800">
        <div>
          <div className="text-[10px] text-stone-400">Controller</div>
          <div className="font-semibold text-stone-100 flex items-center gap-1.5 mt-0.5">
            {owner ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: owner.color }} />
                {owner.shortName}
              </>
            ) : (
              <span className="text-stone-400">Unclaimed</span>
            )}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-stone-400">Terrain</div>
          <div className="font-semibold text-stone-200 mt-0.5">
            {terrain.label} ({terrain.defenseBonus >= 0 ? '+' : ''}
            {Math.round(terrain.defenseBonus * 100)}% Def)
          </div>
        </div>
        <div>
          <div className="text-[10px] text-stone-400">Monthly Output</div>
          <div className="text-stone-200 mt-0.5">
            +{def.baseIncome}B / +{def.baseParts}P / +{def.baseScience}S
          </div>
        </div>
        <div>
          <div className="text-[10px] text-stone-400">Block Ramparts</div>
          <div className="text-stone-200 mt-0.5">
            Level {pState.fortLevel} / 3 {pState.nuked && <span className="text-red-400">(Nuked)</span>}
          </div>
        </div>
      </div>

      {/* Province Actions for Owned Territory */}
      {isOwned && player && (
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => recruitArmy(def.id)}
            disabled={player.treasury < 40 || player.parts < 35}
            className="p-2 rounded-lg bg-amber-600/20 hover:bg-amber-600/35 disabled:opacity-40 border border-amber-500/40 text-amber-200 font-semibold flex flex-col items-center gap-0.5 cursor-pointer"
          >
            <span className="flex items-center gap-1">
              <UserPlus className="w-3.5 h-3.5" /> Recruit +50
            </span>
            <span className="text-[10px] text-stone-400">40B, 35P</span>
          </button>

          <button
            onClick={() => buildFort(def.id)}
            disabled={pState.fortLevel >= 3 || player.treasury < fortCost || player.parts < 25}
            className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 border border-stone-600 text-stone-200 font-semibold flex flex-col items-center gap-0.5 cursor-pointer"
          >
            <span className="flex items-center gap-1">
              <Shield className="w-3.5 h-3.5" /> Fortify Lv.{pState.fortLevel + 1}
            </span>
            <span className="text-[10px] text-stone-400">{fortCost}B, 25P</span>
          </button>
        </div>
      )}

      {/* Dungeon of Doom Special Action */}
      {def.isDungeonBorder && player && (
        <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-800/60 space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-red-300">
            <Skull className="w-3.5 h-3.5" />
            The Dungeon of Doom
          </div>
          <p className="text-[11px] text-stone-300">
            Send scouts beneath the plaid bedskirt with a pocket mirror and cotton string. High
            reward, but the small red T-Rex waits in the dark.
          </p>
          <button
            onClick={launchDungeonExpedition}
            disabled={player.parts < 25 || dungeonCooldown > 0}
            className="w-full py-1.5 rounded bg-red-700 hover:bg-red-600 disabled:opacity-40 text-white font-semibold cursor-pointer"
          >
            {dungeonCooldown > 0
              ? `Cooldown (${dungeonCooldown} mo)`
              : 'Launch Expedition (25 Parts)'}
          </button>
        </div>
      )}

      {/* Armies Present */}
      <div className="space-y-2">
        <div className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold flex items-center gap-1.5">
          <Swords className="w-3.5 h-3.5" /> Armies in Province ({localArmies.length})
        </div>

        {localArmies.length === 0 ? (
          <div className="text-[11px] text-stone-500 italic">No forces stationed here.</div>
        ) : (
          localArmies.map((army) => {
            const fac = factions[army.factionId];
            const isMine = army.factionId === playerFactionId;
            const isSelected = selectedArmyId === army.id;

            return (
              <div
                key={army.id}
                className={`p-2.5 rounded-lg border ${
                  isSelected
                    ? 'bg-amber-950/40 border-amber-400/70'
                    : 'bg-stone-900/80 border-stone-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-semibold text-stone-100">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: fac?.color }}
                    />
                    {fac?.shortName} — {army.strength} troops
                  </div>
                  {isMine && (
                    <button
                      onClick={() => selectArmy(isSelected ? null : army.id)}
                      className="px-2 py-0.5 rounded bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 text-[10px] font-bold cursor-pointer"
                    >
                      {isSelected ? 'Selected' : 'Command'}
                    </button>
                  )}
                </div>

                {army.targetProvinceId && (
                  <div className="text-[10px] text-amber-300 mt-1">
                    Marching to {PROVINCE_MAP[army.targetProvinceId]?.name} ({Math.round(army.moveProgress)}%)
                  </div>
                )}

                {isMine && isSelected && player && (
                  <div className="mt-2 pt-2 border-t border-stone-800 space-y-1">
                    <div className="text-[10px] text-stone-400 flex items-center gap-1">
                      <Compass className="w-3 h-3" /> Order March (or click glowing tile on map):
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {def.adjacent.map((nid) => {
                        const allowed = canEnterProvince(player, nid);
                        return (
                          <button
                            key={nid}
                            disabled={!allowed}
                            onClick={() => orderArmyMove(army.id, nid)}
                            className="px-2 py-1 rounded bg-stone-800 hover:bg-amber-600 hover:text-stone-950 disabled:opacity-35 text-stone-200 text-[10px] font-medium cursor-pointer"
                          >
                            {PROVINCE_MAP[nid]?.name}
                            {!allowed && ' (Need Exodus)'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
