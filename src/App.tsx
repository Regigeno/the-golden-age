import { useEffect } from 'react';
import { GameScene } from './scene/GameScene';
import { SPEED_MS, useStore } from './store/gameStore';
import { Modals } from './ui/Modals';
import { Outliner } from './ui/Outliner';
import { SidePanel } from './ui/SidePanel';
import { TitleScreen } from './ui/TitleScreen';
import { TopBar } from './ui/TopBar';

export function App() {
  const screen = useStore((s) => s.screen);
  useClock();
  useKeys();
  if (screen === 'title') return <TitleScreen />;
  return (
    <div className="relative h-full w-full">
      <GameScene />
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col">
        <div className="pointer-events-auto">
          <TopBar />
        </div>
        <div className="relative min-h-0 flex-1">
          <div className="pointer-events-none absolute bottom-3 left-3 top-3 w-[340px]">
            <SidePanel />
          </div>
          <div className="pointer-events-none absolute bottom-3 right-3 top-3 w-[270px]">
            <Outliner />
          </div>
        </div>
      </div>
      <Modals />
    </div>
  );
}

function blocked(): boolean {
  const s = useStore.getState();
  const game = s.game;
  if (s.screen !== 'game' || !game) return true;
  if (s.paused || s.showIntro || s.showHelp) return true;
  if (game.eventQueue.length > 0) return true;
  if (game.outcome && !(game.outcome.kind === 'victory' && game.victoryAcknowledged)) return true;
  return false;
}

function useClock() {
  useEffect(() => {
    let frame = 0;
    let acc = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(80, now - last);
      last = now;
      if (!blocked()) {
        acc += dt;
        const ms = SPEED_MS[useStore.getState().speed - 1];
        let steps = 0;
        while (acc >= ms && steps < 3) {
          useStore.getState().step();
          acc -= ms;
          steps++;
        }
      } else {
        acc = 0;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);
}

function useKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement) return;
      const s = useStore.getState();
      if (s.screen !== 'game') return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!s.showIntro && !s.showHelp && !s.game?.eventQueue.length) s.setPaused(!s.paused);
      } else if (e.code >= 'Digit1' && e.code <= 'Digit5') {
        s.setSpeed(Number(e.code.slice(5)));
      } else if (e.code === 'Escape') {
        if (s.clickMode !== 'select') s.setClickMode('select');
        else if (s.showHelp) s.setShowHelp(false);
        else if (s.showIntro) s.setShowIntro(false);
        else if (s.panel !== 'none') s.closePanel();
      } else if (e.code === 'KeyH') {
        s.setShowHelp(!s.showHelp);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
