import { PROVINCE_MAP, TERRAIN_MODIFIERS } from '../data/mapProvinces';
import { TECH_MAP, TECH_TREE } from '../data/techTree';
import { checkStoryEvents } from '../data/events';
import { Army, ChronicleEntry, Faction, GameDate, GameState } from './types';

export function formatDate(date: GameDate): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[(date.month - 1) % 12]} ${date.year} (W${date.week})`;
}

export function pushChronicle(
  state: GameState,
  text: string,
  kind: ChronicleEntry['kind']
) {
  const entry: ChronicleEntry = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    dateLabel: formatDate(state.date),
    text,
    kind,
  };
  state.chronicle = [entry, ...state.chronicle].slice(0, 45);
}

export function getFactionProvinces(state: GameState, factionId: string): string[] {
  return Object.values(state.provinces)
    .filter((p) => p.ownerId === factionId)
    .map((p) => p.id);
}

export function canEnterProvince(faction: Faction, targetProvinceId: string): boolean {
  const def = PROVINCE_MAP[targetProvinceId];
  if (!def) return false;
  if (def.isMoon && !faction.unlockedTechs.includes('curtain_exodus') && faction.id !== 'junk_cars') {
    return false;
  }
  return true;
}

export function stepSimulation(state: GameState): void {
  if (state.paused || state.activeEvent || state.victoryMessage) return;

  // 1. Advance date by 1 week
  state.date.week += 1;
  let isNewMonth = false;
  let isNewYear = false;
  if (state.date.week > 4) {
    state.date.week = 1;
    state.date.month += 1;
    isNewMonth = true;
    if (state.date.month > 12) {
      state.date.month = 1;
      state.date.year += 1;
      isNewYear = true;
    }
  }

  if (state.dungeonExpeditionCooldown > 0 && isNewMonth) {
    state.dungeonExpeditionCooldown -= 1;
  }

  // 2. Monthly economy & tech research
  if (isNewMonth) {
    for (const faction of Object.values(state.factions)) {
      if (faction.isEliminated) continue;
      const owned = getFactionProvinces(state, faction.id);
      if (owned.length === 0) {
        faction.isEliminated = true;
        pushChronicle(state, `The ${faction.name} has collapsed and vanished from the floor.`, 'war');
        continue;
      }

      let income = 6;
      let parts = 6;
      let science = 3 + Math.floor(faction.ruler.science * 0.5);

      for (const pid of owned) {
        const def = PROVINCE_MAP[pid];
        const pState = state.provinces[pid];
        const nukePenalty = pState.nuked ? 0.25 : 1;
        income += def.baseIncome * nukePenalty;
        parts += def.baseParts * nukePenalty;
        science += def.baseScience * nukePenalty;
      }

      if (faction.unlockedTechs.includes('axle_logistics')) {
        parts *= 1.2;
      }
      if (faction.unlockedTechs.includes('dry_cell_science')) {
        science *= 1.5;
      }

      // Army upkeep
      const totalStrength = state.armies
        .filter((a) => a.factionId === faction.id)
        .reduce((sum, a) => sum + a.strength, 0);
      const upkeep = Math.floor(totalStrength * 0.06);

      faction.treasury = Math.max(0, Math.round(faction.treasury + income - upkeep));
      faction.parts = Math.round(faction.parts + parts);
      faction.science = Math.round(faction.science + science);

      // Research progress
      if (faction.researchingTechId) {
        const tech = TECH_MAP[faction.researchingTechId];
        if (tech) {
          faction.researchProgress += Math.max(4, Math.round(science * 0.7));
          if (faction.researchProgress >= tech.cost) {
            faction.unlockedTechs.push(tech.id);
            faction.researchingTechId = null;
            faction.researchProgress = 0;
            if (tech.id === 'nuclear_fission') {
              faction.nukes += 2;
              pushChronicle(
                state,
                `${faction.name} unlocked ${tech.name} and assembled 2 Nuclear Devices!`,
                'nuke'
              );
            } else {
              pushChronicle(state, `${faction.name} completed research: ${tech.name}.`, 'tech');
            }
          }
        }
      }

      // Gradual stability recovery
      if (faction.stability < 75 && faction.atWarWith.length === 0) {
        faction.stability = Math.min(100, faction.stability + 1);
      }
    }
  }

  // 3. Yearly ruler aging & natural succession
  if (isNewYear) {
    for (const faction of Object.values(state.factions)) {
      if (faction.isEliminated) continue;
      faction.ruler.age += 1;
      if (faction.ruler.age >= faction.ruler.maxAge) {
        const oldName = faction.ruler.name;
        const newName = faction.ruler.heirName || `${faction.shortName} Regent`;
        faction.ruler = {
          id: `heir_${Date.now()}_${faction.id}`,
          name: newName,
          title: 'Successor Sovereign',
          age: 26,
          maxAge: 62,
          traits: faction.ruler.heirTraits || ['Steady'],
          martial: 6 + (Math.floor(Math.random() * 3)),
          diplomacy: 6 + (Math.floor(Math.random() * 3)),
          intrigue: 5 + (Math.floor(Math.random() * 3)),
          science: 6,
        };
        faction.stability = Math.max(20, faction.stability - 8);
        pushChronicle(
          state,
          `${oldName} of the ${faction.name} passed away. ${newName} takes the throne.`,
          'story'
        );
      }
    }
  }

  // 4. Advance armies
  for (const army of state.armies) {
    army.inBattle = false;
    if (!army.targetProvinceId) continue;

    const faction = state.factions[army.factionId];
    if (!faction) {
      army.targetProvinceId = null;
      continue;
    }

    const speedBonus = faction.unlockedTechs.includes('axle_logistics') ? 1.35 : 1.0;
    const archetypeBonus = army.archetype === 'diecast_car' ? 1.3 : 1.0;
    army.moveProgress += 38 * speedBonus * archetypeBonus;

    if (army.moveProgress >= 100) {
      army.provinceId = army.targetProvinceId;
      army.targetProvinceId = null;
      army.moveProgress = 0;

      // Capture undefended province if neutral or at war
      const prov = state.provinces[army.provinceId];
      const hostilesHere = state.armies.filter(
        (other) =>
          other.provinceId === army.provinceId &&
          other.factionId !== army.factionId &&
          faction.atWarWith.includes(other.factionId)
      );

      if (hostilesHere.length === 0) {
        if (prov.ownerId === null || faction.atWarWith.includes(prov.ownerId)) {
          const prevOwner = prov.ownerId ? state.factions[prov.ownerId]?.shortName : 'Unclaimed';
          prov.ownerId = army.factionId;
          pushChronicle(
            state,
            `${faction.shortName} captured ${PROVINCE_MAP[prov.id].name} from ${prevOwner}.`,
            'war'
          );
        }
      }
    }
  }

  // 5. Merge friendly stationary armies in same province
  const merged: Army[] = [];
  for (const army of state.armies) {
    if (army.strength <= 0) continue;
    const existing = merged.find(
      (m) =>
        m.factionId === army.factionId &&
        m.provinceId === army.provinceId &&
        !m.targetProvinceId &&
        !army.targetProvinceId
    );
    if (existing) {
      existing.strength += army.strength;
    } else {
      merged.push(army);
    }
  }
  state.armies = merged;

  // 6. Frontline combat resolution
  const provincesWithArmies = new Set(state.armies.map((a) => a.provinceId));
  for (const pid of provincesWithArmies) {
    const localArmies = state.armies.filter((a) => a.provinceId === pid && a.strength > 0);
    if (localArmies.length < 2) continue;

    const pDef = PROVINCE_MAP[pid];
    const pState = state.provinces[pid];
    const terrainBonus = TERRAIN_MODIFIERS[pDef.terrain].defenseBonus;

    for (let i = 0; i < localArmies.length; i++) {
      for (let j = i + 1; j < localArmies.length; j++) {
        const a = localArmies[i];
        const b = localArmies[j];
        const fa = state.factions[a.factionId];
        const fb = state.factions[b.factionId];
        if (!fa || !fb || !fa.atWarWith.includes(fb.id)) continue;

        a.inBattle = true;
        b.inBattle = true;
        a.targetProvinceId = null;
        b.targetProvinceId = null;

        const aDefBonus =
          (pState.ownerId === a.factionId ? terrainBonus + pState.fortLevel * 0.12 : 0) +
          (fa.unlockedTechs.includes('block_fortifications') && pState.ownerId === a.factionId ? 0.2 : 0);
        const bDefBonus =
          (pState.ownerId === b.factionId ? terrainBonus + pState.fortLevel * 0.12 : 0) +
          (fb.unlockedTechs.includes('block_fortifications') && pState.ownerId === b.factionId ? 0.2 : 0);

        const aPower = (0.14 + fa.ruler.martial * 0.015) * (1 + aDefBonus);
        const bPower = (0.14 + fb.ruler.martial * 0.015) * (1 + bDefBonus);

        const dmgToB = Math.max(8, Math.round(a.strength * aPower * (0.85 + Math.random() * 0.3)));
        const dmgToA = Math.max(8, Math.round(b.strength * bPower * (0.85 + Math.random() * 0.3)));

        a.strength = Math.max(0, a.strength - dmgToA);
        b.strength = Math.max(0, b.strength - dmgToB);

        // If one side wiped out, winner captures province
        if (b.strength === 0 && a.strength > 0 && pState.ownerId === b.factionId) {
          pState.ownerId = a.factionId;
          pushChronicle(
            state,
            `${fa.shortName} won the Battle of ${pDef.name} against ${fb.shortName}!`,
            'war'
          );
        } else if (a.strength === 0 && b.strength > 0 && pState.ownerId === a.factionId) {
          pState.ownerId = b.factionId;
          pushChronicle(
            state,
            `${fb.shortName} won the Battle of ${pDef.name} against ${fa.shortName}!`,
            'war'
          );
        }
      }
    }
  }
  state.armies = state.armies.filter((a) => a.strength > 0);

  // 7. Resolve CK3 Intrigue Plots
  const remainingPlots = [];
  for (const plot of state.plots) {
    plot.progress += 14;
    if (plot.progress >= 100) {
      const initiator = state.factions[plot.initiatorId];
      const target = state.factions[plot.targetFactionId];
      if (initiator && target && !target.isEliminated) {
        const success = Math.random() < plot.chance;
        if (success) {
          if (plot.type === 'assassinate') {
            const victim = target.ruler.name;
            target.ruler = {
              id: `regent_${Date.now()}`,
              name: target.ruler.heirName || `${target.shortName} Regent`,
              title: 'Emergency Regent',
              age: 29,
              maxAge: 60,
              traits: ['Paranoid'],
              martial: Math.max(3, target.ruler.martial - 2),
              diplomacy: Math.max(3, target.ruler.diplomacy - 2),
              intrigue: 5,
              science: 4,
            };
            target.stability = Math.max(10, target.stability - 28);
            pushChronicle(
              state,
              `Plot succeeded! ${victim} of the ${target.name} was assassinated in secret.`,
              'intrigue'
            );
          } else {
            // Incite rebellion: defect one army or province
            target.stability = Math.max(10, target.stability - 20);
            const targetArmy = state.armies.find((a) => a.factionId === target.id);
            if (targetArmy) {
              targetArmy.strength = Math.max(20, Math.round(targetArmy.strength * 0.65));
            }
            pushChronicle(
              state,
              `Rebels defected inside the ${target.name}, weakening their garrisons!`,
              'intrigue'
            );
          }
        } else {
          pushChronicle(
            state,
            `Plot against ${target.name} was uncovered and foiled!`,
            'intrigue'
          );
          initiator.stability = Math.max(10, initiator.stability - 6);
        }
      }
    } else {
      remainingPlots.push(plot);
    }
  }
  state.plots = remainingPlots;

  // 8. Lightweight AI turn (every 2 weeks)
  if (state.date.week % 2 === 0) {
    runAITick(state);
  }

  // 9. Check Story Events
  const ev = checkStoryEvents(state);
  if (ev) {
    state.activeEvent = ev;
    state.triggeredEvents.push(ev.id);
    state.paused = true;
  }

  // 10. Check Victory Condition (Control >= 14 provinces or all rivals eliminated)
  const playerOwned = getFactionProvinces(state, state.playerFactionId).length;
  if (playerOwned >= 14) {
    const p = state.factions[state.playerFactionId];
    state.victoryMessage = `Hegemony of the Bedroom! The ${p.name} controls ${playerOwned} provinces beneath the plaster stars.`;
    state.paused = true;
  }
}

function runAITick(state: GameState) {
  for (const faction of Object.values(state.factions)) {
    if (faction.id === state.playerFactionId || faction.isEliminated || faction.isNeutralPacifist) {
      continue;
    }

    // Pick research if idle
    if (!faction.researchingTechId) {
      const nextTech = TECH_TREE.find(
        (t) =>
          !faction.unlockedTechs.includes(t.id) &&
          (!t.prerequisite || faction.unlockedTechs.includes(t.prerequisite))
      );
      if (nextTech) {
        faction.researchingTechId = nextTech.id;
        faction.researchProgress = 0;
      }
    }

    // Recruit if rich
    const owned = getFactionProvinces(state, faction.id);
    if (owned.length > 0 && faction.treasury >= 65 && faction.parts >= 55) {
      faction.treasury -= 50;
      faction.parts -= 40;
      const spawnProv = owned[0];
      const existing = state.armies.find(
        (a) => a.factionId === faction.id && a.provinceId === spawnProv && !a.targetProvinceId
      );
      if (existing) {
        existing.strength += 45;
      } else {
        state.armies.push({
          id: `ai_${faction.id}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          factionId: faction.id,
          provinceId: spawnProv,
          strength: 45,
          archetype: faction.archetype,
          targetProvinceId: null,
          moveProgress: 0,
          inBattle: false,
        });
      }
    }

    // Move stationary armies toward adjacent enemy or neutral provinces
    const myArmies = state.armies.filter(
      (a) => a.factionId === faction.id && !a.targetProvinceId && !a.inBattle && a.strength >= 40
    );
    for (const army of myArmies) {
      const def = PROVINCE_MAP[army.provinceId];
      if (!def) continue;
      const validNeighbors = def.adjacent.filter((nid) => canEnterProvince(faction, nid));
      const enemyTarget = validNeighbors.find((nid) => {
        const owner = state.provinces[nid]?.ownerId;
        return owner && faction.atWarWith.includes(owner);
      });
      const neutralTarget = validNeighbors.find((nid) => state.provinces[nid]?.ownerId === null);

      if (enemyTarget) {
        army.targetProvinceId = enemyTarget;
      } else if (neutralTarget && Math.random() < 0.35) {
        army.targetProvinceId = neutralTarget;
      }
    }
  }
}
