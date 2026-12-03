import { useEffect } from 'react';
import { BedroomScene } from './scene/BedroomScene';
import { useGameStore } from './store/gameStore';
import { ChronicleLog } from './ui/ChronicleLog';
import { DiplomacyPanel } from './ui/DiplomacyPanel';
import { EventModal } from './ui/EventModal';
import { ProvincePanel } from './ui/ProvincePanel';
import { TechPanel } from './ui/TechPanel';
import { TitleScreen } from './ui/TitleScreen';
import { TopBar } from './ui/TopBar';

export function App() {
  const screen = useGameStore((s) => s.screen);
  const paused = useGameStore((s) => s.paused);
  const speed = useGameStore((s) => s.speed);
  const activeTab = useGameStore((s) => s.activeTab);
  const nukeTargetingMode = useGameStore((s) => s.nukeTargetingMode);
  const tick = useGameStore((s) => s.tick);
  const togglePause = useGameStore((s) => s.togglePause);
  const toggleNukeTargeting = useGameStore((s) => s.toggleNukeTargeting);

  // Simulation tick loop
  useEffect(() => {
    if (screen !== 'playing' || paused) return;
    const intervalMs = speed === 4 ? 220 : speed === 2 ? 480 : 950;
    const id = setInterval(() => {
      tick();
    }, intervalMs);
    return () => clearInterval(id);
  }, [screen, paused, speed, tick]);

  // Spacebar pause shortcut
  useEffect(() => {
    if (screen !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault();
        togglePause();
      } else if (e.code === 'Escape' && nukeTargetingMode) {
        toggleNukeTargeting();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, togglePause, nukeTargetingMode, toggleNukeTargeting]);

  if (screen === 'title') {
    return <TitleScreen />;
  }

  return (
    <div className="relative w-full h-full bg-stone-950 overflow-hidden">
      <BedroomScene />
      <TopBar />

      {/* Nuke Targeting Banner */}
      {nukeTargetingMode && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-lg bg-red-900/95 border border-red-400 text-red-100 text-xs font-bold shadow-xl flex items-center gap-3">
          <span>NUCLEAR TARGETING ACTIVE — Click any province tile to detonate</span>
          <button
            onClick={toggleNukeTargeting}
            className="px-2 py-0.5 rounded bg-stone-950/70 hover:bg-stone-900 text-stone-200 cursor-pointer"
          >
            Cancel (Esc)
          </button>
        </div>
      )}

      {/* Left Grand Strategy Inspector Drawer */}
      <div className="fixed top-16 left-3 bottom-3 w-80 bg-stone-950/90 backdrop-blur-md border border-stone-800 rounded-xl p-3.5 overflow-y-auto z-20 shadow-2xl">
        {activeTab === 'province' && <ProvincePanel />}
        {activeTab === 'diplomacy' && <DiplomacyPanel />}
        {activeTab === 'tech' && <TechPanel />}
      </div>

      <ChronicleLog />
      <EventModal />
    </div>
  );
}

export default App;
