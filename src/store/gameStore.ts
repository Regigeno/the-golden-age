import { create } from 'zustand';
import { BOOKMARK_MAP } from '../data/bookmarks';
import { PROVINCE_MAP } from '../data/mapProvinces';
import { TECH_MAP } from '../data/techTree';
import { canEnterProvince, pushChronicle, stepSimulation } from '../sim/engine';
import { BookmarkId, GameState, MapMode } from '../sim/types';

interface GameActions {
  startCampaign: (bookmarkId: BookmarkId, playerFactionId: string) => void;
  returnToTitle: () => void;
  togglePause: () => void;
  setSpeed: (speed: 1 | 2 | 4) => void;
  setMapMode: (mode: MapMode) => void;
  selectProvince: (provinceId: string | null) => void;
  selectArmy: (armyId: string | null) => void;
  setActiveTab: (tab: 'province' | 'diplomacy' | 'tech') => void;
  tick: () => void;

  // Military & Province
  recruitArmy: (provinceId: string) => void;
  buildFort: (provinceId: string) => void;
  orderArmyMove: (armyId: string, targetProvinceId: string) => void;

  // Diplomacy & CK3 Intrigue
  declareWar: (targetFactionId: string) => void;
  proposeAlliance: (targetFactionId: string) => void;
  betrayAlliance: (targetFactionId: string) => void;
  proposeActOfUnion: (targetFactionId: string) => void;
  startPlot: (type: 'assassinate' | 'incite_rebellion', targetFactionId: string) => void;
  launchDungeonExpedition: () => void;

  // Tech & Nuclear
  startResearch: (techId: string) => void;
  buildNuke: () => void;
  toggleNukeTargeting: () => void;
  detonateNuke: (provinceId: string) => void;

  // Events
  resolveEventChoice: (choiceId: string) => void;
  dismissVictory: () => void;
}

const initialBookmark = BOOKMARK_MAP['1989_rise'];
const initialData = initialBookmark.createInitialState();

export const useGameStore = create<GameState & GameActions>((set) => ({
  screen: 'title',
  bookmarkId: '1989_rise',
  playerFactionId: 'funky',
  date: { ...initialBookmark.startDate },
  paused: true,
  speed: 1,
  mapMode: 'political',
  selectedProvinceId: 'funky_citadel',
  selectedArmyId: null,
  activeTab: 'province',
  nukeTargetingMode: false,
  provinces: initialData.provinces,
  factions: initialData.factions,
  armies: initialData.armies,
  plots: [],
  activeEvent: null,
  triggeredEvents: [],
  chronicle: [],
  lastNukeFlashAt: 0,
  lastNukePos: null,
  dungeonExpeditionCooldown: 0,
  victoryMessage: null,

  startCampaign: (bookmarkId, playerFactionId) => {
    const bm = BOOKMARK_MAP[bookmarkId];
    const data = bm.createInitialState();
    const capital = Object.values(data.provinces).find(
      (p) => p.ownerId === playerFactionId && p.isCapital
    );
    const factionName = data.factions[playerFactionId]?.name ?? 'Empire';
    set({
      screen: 'playing',
      bookmarkId,
      playerFactionId,
      date: { ...bm.startDate },
      paused: false,
      speed: 1,
      mapMode: 'political',
      selectedProvinceId: capital?.id ?? 'rug_center',
      selectedArmyId: null,
      activeTab: 'province',
      nukeTargetingMode: false,
      provinces: data.provinces,
      factions: data.factions,
      armies: data.armies,
      plots: [],
      activeEvent: null,
      triggeredEvents: [],
      chronicle: [
        {
          id: 'start_entry',
          dateLabel: `${bm.yearLabel}`,
          text: `${factionName} raises its banner beneath the plaster stars (${bm.title}).`,
          kind: 'story',
        },
      ],
      lastNukeFlashAt: 0,
      lastNukePos: null,
      dungeonExpeditionCooldown: 0,
      victoryMessage: null,
    });
  },

  returnToTitle: () => set({ screen: 'title', paused: true }),

  togglePause: () => set((s) => ({ paused: !s.paused })),
  setSpeed: (speed) => set({ speed, paused: false }),
  setMapMode: (mapMode) => set({ mapMode }),
  setActiveTab: (activeTab) => set({ activeTab }),

  selectProvince: (provinceId) =>
    set((s) => {
      if (s.nukeTargetingMode && provinceId) {
        return s; // Handled by detonateNuke in scene click
      }
      // If an army is selected and the clicked province is adjacent, move it!
      if (s.selectedArmyId && provinceId) {
        const army = s.armies.find((a) => a.id === s.selectedArmyId);
        const player = s.factions[s.playerFactionId];
        if (army && army.factionId === s.playerFactionId && player) {
          const def = PROVINCE_MAP[army.provinceId];
          if (def?.adjacent.includes(provinceId) && canEnterProvince(player, provinceId)) {
            const nextArmies = s.armies.map((a) =>
              a.id === army.id ? { ...a, targetProvinceId: provinceId, moveProgress: 0 } : a
            );
            return { armies: nextArmies, selectedArmyId: null, selectedProvinceId: provinceId };
          }
        }
      }
      return { selectedProvinceId: provinceId, selectedArmyId: null, activeTab: 'province' };
    }),

  selectArmy: (armyId) => set({ selectedArmyId: armyId }),

  tick: () =>
    set((s) => {
      const next: GameState = {
        ...s,
        date: { ...s.date },
        provinces: Object.fromEntries(
          Object.entries(s.provinces).map(([k, v]) => [k, { ...v }])
        ),
        factions: Object.fromEntries(
          Object.entries(s.factions).map(([k, v]) => [
            k,
            {
              ...v,
              ruler: { ...v.ruler },
              unlockedTechs: [...v.unlockedTechs],
              allies: [...v.allies],
              atWarWith: [...v.atWarWith],
            },
          ])
        ),
        armies: s.armies.map((a) => ({ ...a })),
        plots: s.plots.map((p) => ({ ...p })),
        triggeredEvents: [...s.triggeredEvents],
        chronicle: [...s.chronicle],
      };
      stepSimulation(next);
      return next;
    }),

  recruitArmy: (provinceId) =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      const prov = s.provinces[provinceId];
      if (!player || !prov || prov.ownerId !== player.id) return s;
      if (player.treasury < 40 || player.parts < 35) return s;

      const updatedFactions = {
        ...s.factions,
        [player.id]: {
          ...player,
          treasury: player.treasury - 40,
          parts: player.parts - 35,
        },
      };

      const existing = s.armies.find(
        (a) => a.factionId === player.id && a.provinceId === provinceId && !a.targetProvinceId
      );
      const updatedArmies = existing
        ? s.armies.map((a) => (a.id === existing.id ? { ...a, strength: a.strength + 50 } : a))
        : [
            ...s.armies,
            {
              id: `army_${Date.now()}`,
              factionId: player.id,
              provinceId,
              strength: 50,
              archetype: player.archetype,
              targetProvinceId: null,
              moveProgress: 0,
              inBattle: false,
            },
          ];

      const next = { ...s, factions: updatedFactions, armies: updatedArmies, chronicle: [...s.chronicle] };
      pushChronicle(next, `Recruited +50 troops in ${PROVINCE_MAP[provinceId].name}.`, 'war');
      return next;
    }),

  buildFort: (provinceId) =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      const prov = s.provinces[provinceId];
      if (!player || !prov || prov.ownerId !== player.id || prov.fortLevel >= 3) return s;
      const cost = player.unlockedTechs.includes('block_fortifications') ? 35 : 50;
      if (player.treasury < cost || player.parts < 25) return s;

      const next = {
        ...s,
        factions: {
          ...s.factions,
          [player.id]: { ...player, treasury: player.treasury - cost, parts: player.parts - 25 },
        },
        provinces: {
          ...s.provinces,
          [provinceId]: { ...prov, fortLevel: prov.fortLevel + 1 },
        },
        chronicle: [...s.chronicle],
      };
      pushChronicle(
        next,
        `Fortified ${PROVINCE_MAP[provinceId].name} to Block Rampart Lv.${prov.fortLevel + 1}.`,
        'story'
      );
      return next;
    }),

  orderArmyMove: (armyId, targetProvinceId) =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      const army = s.armies.find((a) => a.id === armyId);
      if (!player || !army || army.factionId !== player.id) return s;
      const def = PROVINCE_MAP[army.provinceId];
      if (!def?.adjacent.includes(targetProvinceId) || !canEnterProvince(player, targetProvinceId)) {
        return s;
      }
      return {
        armies: s.armies.map((a) =>
          a.id === armyId ? { ...a, targetProvinceId, moveProgress: 0 } : a
        ),
        selectedArmyId: null,
      };
    }),

  declareWar: (targetFactionId) =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      const target = s.factions[targetFactionId];
      if (!player || !target || player.atWarWith.includes(targetFactionId)) return s;

      const next = {
        ...s,
        factions: {
          ...s.factions,
          [player.id]: {
            ...player,
            allies: player.allies.filter((id) => id !== targetFactionId),
            atWarWith: [...player.atWarWith, targetFactionId],
          },
          [target.id]: {
            ...target,
            allies: target.allies.filter((id) => id !== player.id),
            atWarWith: [...target.atWarWith, player.id],
          },
        },
        chronicle: [...s.chronicle],
      };
      pushChronicle(next, `${player.name} declared war upon the ${target.name}!`, 'war');
      return next;
    }),

  proposeAlliance: (targetFactionId) =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      const target = s.factions[targetFactionId];
      if (
        !player ||
        !target ||
        player.allies.includes(targetFactionId) ||
        player.atWarWith.includes(targetFactionId) ||
        player.treasury < 30
      ) {
        return s;
      }
      const next = {
        ...s,
        factions: {
          ...s.factions,
          [player.id]: {
            ...player,
            treasury: player.treasury - 30,
            allies: [...player.allies, targetFactionId],
          },
          [target.id]: {
            ...target,
            allies: [...target.allies, player.id],
          },
        },
        chronicle: [...s.chronicle],
      };
      pushChronicle(next, `${player.name} and ${target.name} signed a mutual defense pact.`, 'diplomacy');
      return next;
    }),

  betrayAlliance: (targetFactionId) =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      const target = s.factions[targetFactionId];
      if (!player || !target || !player.allies.includes(targetFactionId)) return s;

      const next = {
        ...s,
        factions: {
          ...s.factions,
          [player.id]: {
            ...player,
            stability: Math.max(10, player.stability - 18),
            allies: player.allies.filter((id) => id !== targetFactionId),
            atWarWith: [...player.atWarWith, targetFactionId],
          },
          [target.id]: {
            ...target,
            allies: target.allies.filter((id) => id !== player.id),
            atWarWith: [...target.atWarWith, player.id],
          },
        },
        chronicle: [...s.chronicle],
      };
      pushChronicle(
        next,
        `BETRAYAL! ${player.name} broke its oath and struck the ${target.name}!`,
        'war'
      );
      return next;
    }),

  proposeActOfUnion: (targetFactionId) =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      const target = s.factions[targetFactionId];
      if (!player || !target || !player.allies.includes(targetFactionId) || player.treasury < 80) {
        return s;
      }

      const newProvinces = { ...s.provinces };
      for (const pid of Object.keys(newProvinces)) {
        if (newProvinces[pid].ownerId === targetFactionId) {
          newProvinces[pid] = { ...newProvinces[pid], ownerId: player.id, isCapital: false };
        }
      }
      const newArmies = s.armies.map((a) =>
        a.factionId === targetFactionId ? { ...a, factionId: player.id } : a
      );

      const isFuncar =
        (player.id === 'funky' && targetFactionId === 'car') ||
        (player.id === 'car' && targetFactionId === 'funky');

      const next = {
        ...s,
        provinces: newProvinces,
        armies: newArmies,
        factions: {
          ...s.factions,
          [player.id]: {
            ...player,
            name: isFuncar ? 'Funcar Empire' : player.name,
            shortName: isFuncar ? 'Funcars' : player.shortName,
            treasury: player.treasury - 80 + target.treasury,
            parts: player.parts + target.parts,
            allies: player.allies.filter((id) => id !== targetFactionId),
          },
          [targetFactionId]: {
            ...target,
            isEliminated: true,
          },
        },
        chronicle: [...s.chronicle],
      };
      pushChronicle(
        next,
        `Act of Union signed! ${target.name} folded into the ${next.factions[player.id].name}.`,
        'diplomacy'
      );
      return next;
    }),

  startPlot: (type, targetFactionId) =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      const target = s.factions[targetFactionId];
      if (!player || !target || player.treasury < 45) return s;
      if (s.plots.some((p) => p.initiatorId === player.id && p.targetFactionId === targetFactionId)) {
        return s;
      }
      const chance = Math.min(0.85, Math.max(0.25, 0.45 + (player.ruler.intrigue - target.ruler.intrigue) * 0.06));
      const next = {
        ...s,
        factions: {
          ...s.factions,
          [player.id]: { ...player, treasury: player.treasury - 45 },
        },
        plots: [
          ...s.plots,
          {
            id: `plot_${Date.now()}`,
            type,
            initiatorId: player.id,
            targetFactionId,
            progress: 0,
            chance,
          },
        ],
        chronicle: [...s.chronicle],
      };
      pushChronicle(
        next,
        `Agents dispatched to ${type === 'assassinate' ? 'assassinate the ruler of' : 'incite rebellion in'} ${target.name}.`,
        'intrigue'
      );
      return next;
    }),

  launchDungeonExpedition: () =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      if (!player || player.parts < 25 || s.dungeonExpeditionCooldown > 0) return s;
      const roll = Math.random();
      const updated = { ...player, parts: player.parts - 25 };
      const next = {
        ...s,
        factions: { ...s.factions, [player.id]: updated },
        dungeonExpeditionCooldown: 4,
        chronicle: [...s.chronicle],
      };

      if (roll > 0.45) {
        updated.treasury += 75;
        updated.science += 25;
        pushChronicle(
          next,
          'Dungeon of Doom expedition returned with lost marbles & dry-cell scraps (+75 Buttons, +25 Science)!',
          'story'
        );
      } else {
        updated.stability = Math.max(10, updated.stability - 6);
        pushChronicle(
          next,
          'The guiding string snapped taut beneath the bedskirt... the small red T-Rex claimed the scouts.',
          'story'
        );
      }
      return next;
    }),

  startResearch: (techId) =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      const tech = TECH_MAP[techId];
      if (!player || !tech) return s;
      if (player.unlockedTechs.includes(techId)) return s;
      if (tech.prerequisite && !player.unlockedTechs.includes(tech.prerequisite)) return s;
      return {
        factions: {
          ...s.factions,
          [player.id]: { ...player, researchingTechId: techId, researchProgress: 0 },
        },
      };
    }),

  buildNuke: () =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      if (!player || !player.unlockedTechs.includes('nuclear_fission')) return s;
      if (player.treasury < 90 || player.parts < 70) return s;
      const next = {
        ...s,
        factions: {
          ...s.factions,
          [player.id]: {
            ...player,
            treasury: player.treasury - 90,
            parts: player.parts - 70,
            nukes: player.nukes + 1,
          },
        },
        chronicle: [...s.chronicle],
      };
      pushChronicle(next, 'Assembled a new copper-wire Nuclear Device behind the dresser.', 'nuke');
      return next;
    }),

  toggleNukeTargeting: () =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      if (!player || player.nukes <= 0) return { nukeTargetingMode: false };
      return { nukeTargetingMode: !s.nukeTargetingMode };
    }),

  detonateNuke: (provinceId) =>
    set((s) => {
      const player = s.factions[s.playerFactionId];
      const prov = s.provinces[provinceId];
      const def = PROVINCE_MAP[provinceId];
      if (!player || !prov || !def || player.nukes <= 0) return s;

      const next = {
        ...s,
        nukeTargetingMode: false,
        lastNukeFlashAt: Date.now(),
        lastNukePos: [def.x, def.y, def.z] as [number, number, number],
        factions: {
          ...s.factions,
          [player.id]: {
            ...player,
            nukes: player.nukes - 1,
            stability: Math.max(10, player.stability - 12),
          },
        },
        provinces: {
          ...s.provinces,
          [provinceId]: {
            ...prov,
            nuked: true,
            scorched: true,
            fortLevel: 0,
            hasBonfire: false,
          },
        },
        armies: s.armies.filter((a) => a.provinceId !== provinceId),
        chronicle: [...s.chronicle],
      };
      pushChronicle(
        next,
        `NUCLEAR FLASH! ${player.name} obliterated ${def.name} into pale gray ash.`,
        'nuke'
      );
      return next;
    }),

  resolveEventChoice: (choiceId) =>
    set((s) => {
      if (!s.activeEvent) return s;
      const choice = s.activeEvent.choices.find((c) => c.id === choiceId);
      if (!choice) return { activeEvent: null };

      const next: GameState = {
        ...s,
        activeEvent: null,
        paused: false,
        provinces: Object.fromEntries(Object.entries(s.provinces).map(([k, v]) => [k, { ...v }])),
        factions: Object.fromEntries(
          Object.entries(s.factions).map(([k, v]) => [
            k,
            { ...v, ruler: { ...v.ruler }, allies: [...v.allies], atWarWith: [...v.atWarWith] },
          ])
        ),
        armies: s.armies.map((a) => ({ ...a })),
        chronicle: [...s.chronicle],
      };
      choice.effect(next);
      pushChronicle(next, `${s.activeEvent.title}: ${choice.label}`, 'story');
      return next;
    }),

  dismissVictory: () => set({ victoryMessage: null }),
}));
