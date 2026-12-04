import { create } from 'zustand';
import { tick } from '../sim/engine';
import { createGame } from '../sim/setup';
import { GameState } from '../sim/types';
import { WORLD } from '../map/world';

export type MapMode = 'political' | 'terrain' | 'diplomatic';
export type Panel = 'none' | 'province' | 'army' | 'country' | 'realm';
/** What a left click on the map currently means. */
export type ClickMode = 'select' | 'march' | 'nuke';

/** Real milliseconds per in-game day at speeds 1 to 5. */
export const SPEED_MS = [1600, 800, 400, 180, 70];

interface Store {
  screen: 'title' | 'game';
  /** The simulation is mutated in place; `version` is bumped so React knows to look again. */
  game: GameState | null;
  version: number;
  paused: boolean;
  speed: number;
  panel: Panel;
  selectedProv: number | null;
  selectedArmy: number | null;
  selectedCountry: string | null;
  hoverProv: number | null;
  mapMode: MapMode;
  clickMode: ClickMode;
  /** Camera jump request; the serial makes repeated jumps to the same place register. */
  focus: { prov: number; serial: number } | null;
  showIntro: boolean;
  showHelp: boolean;
  ordersOpen: boolean;
  toast: { text: string; serial: number } | null;

  start: (scenarioId: string, playerId: string) => void;
  quit: () => void;
  step: () => void;
  act: <T>(fn: (game: GameState) => T) => T | undefined;
  setPaused: (paused: boolean) => void;
  setSpeed: (speed: number) => void;
  selectProvince: (prov: number | null) => void;
  selectArmy: (id: number | null) => void;
  selectCountry: (id: string | null) => void;
  openRealm: () => void;
  closePanel: () => void;
  setHover: (prov: number | null) => void;
  setMapMode: (mode: MapMode) => void;
  setClickMode: (mode: ClickMode) => void;
  focusOn: (prov: number) => void;
  setShowIntro: (show: boolean) => void;
  setShowHelp: (show: boolean) => void;
  setOrdersOpen: (open: boolean) => void;
  notify: (text: string) => void;
  resolveEvent: (option: number) => void;
}

export const useStore = create<Store>((set, get) => ({
  screen: 'title',
  game: null,
  version: 0,
  paused: true,
  speed: 1,
  panel: 'none',
  selectedProv: null,
  selectedArmy: null,
  selectedCountry: null,
  hoverProv: null,
  mapMode: 'political',
  clickMode: 'select',
  focus: null,
  showIntro: false,
  showHelp: false,
  ordersOpen: true,
  toast: null,

  start: (scenarioId, playerId) => {
    const game = createGame(scenarioId, playerId, 1987 + Math.floor(Math.random() * 100000));
    const capital = WORLD.regions[game.countries[playerId].capital].seat;
    set({
      screen: 'game',
      game,
      version: 0,
      paused: true,
      speed: 1,
      panel: 'none',
      selectedProv: null,
      selectedArmy: null,
      selectedCountry: null,
      hoverProv: null,
      mapMode: 'political',
      clickMode: 'select',
      focus: { prov: capital, serial: 1 },
      showIntro: true,
      showHelp: false,
      ordersOpen: true,
      toast: null,
    });
  },

  quit: () => set({ screen: 'title', game: null, paused: true, panel: 'none', selectedProv: null, selectedArmy: null, selectedCountry: null }),

  step: () => {
    const { game, paused, showIntro, showHelp } = get();
    if (!game || paused || showIntro || showHelp) return;
    if (game.eventQueue.length > 0) return;
    if (game.outcome && !(game.outcome.kind === 'victory' && game.victoryAcknowledged)) return;
    tick(game);
    const state = get();
    const patch: Partial<Store> = { version: state.version + 1 };
    if (state.selectedArmy !== null && !game.armies.some((a) => a.id === state.selectedArmy)) {
      patch.selectedArmy = null;
      patch.clickMode = state.clickMode === 'march' ? 'select' : state.clickMode;
      if (state.panel === 'army') patch.panel = 'none';
    }
    if (state.selectedCountry && !game.countries[state.selectedCountry]?.alive && state.panel === 'country') patch.panel = 'none';
    set(patch);
  },

  act: (fn) => {
    const { game } = get();
    if (!game) return undefined;
    const result = fn(game);
    set((s) => ({ version: s.version + 1 }));
    return result;
  },

  setPaused: (paused) => set({ paused }),
  setSpeed: (speed) => set({ speed: Math.max(1, Math.min(5, speed)) }),

  selectProvince: (prov) => set({ selectedProv: prov, selectedArmy: null, panel: prov === null ? 'none' : 'province', clickMode: 'select' }),
  selectArmy: (id) => {
    const army = get().game?.armies.find((a) => a.id === id);
    set({ selectedArmy: id, selectedProv: army ? army.prov : get().selectedProv, panel: id === null ? 'none' : 'army', clickMode: 'select' });
  },
  selectCountry: (id) => set({ selectedCountry: id, panel: id === null ? 'none' : id === get().game?.playerId ? 'realm' : 'country', clickMode: 'select' }),
  openRealm: () => set({ panel: 'realm', clickMode: 'select' }),
  closePanel: () => set({ panel: 'none', selectedArmy: null, selectedProv: null, clickMode: 'select' }),
  setHover: (prov) => {
    if (get().hoverProv !== prov) set({ hoverProv: prov });
  },
  setMapMode: (mapMode) => set({ mapMode }),
  setClickMode: (clickMode) => set({ clickMode }),
  focusOn: (prov) => set((s) => ({ focus: { prov, serial: (s.focus?.serial ?? 0) + 1 } })),
  setShowIntro: (showIntro) => set({ showIntro }),
  setShowHelp: (showHelp) => set({ showHelp }),
  setOrdersOpen: (ordersOpen) => set({ ordersOpen }),
  notify: (text) => set((s) => ({ toast: { text, serial: (s.toast?.serial ?? 0) + 1 } })),

  resolveEvent: (option) => {
    const { game } = get();
    if (!game || game.eventQueue.length === 0) return;
    const event = game.eventQueue.shift()!;
    event.options[option]?.run(game);
    set((s) => ({ version: s.version + 1 }));
  },
}));

/** Subscribes a component to simulation changes and hands back the live game object. */
export function useGame(): GameState {
  useStore((s) => s.version);
  return useStore((s) => s.game)!;
}
