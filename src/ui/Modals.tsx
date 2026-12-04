import { ReactNode, useEffect, useState } from 'react';
import { SCENARIO_BY_ID } from '../data/scenarios';
import { WORLD } from '../map/world';
import { seatsNeededToWin } from '../sim/query';
import { useGame, useStore } from '../store/gameStore';

export function Modals() {
  return (
    <>
      <Intro />
      <Help />
      <EventModal />
      <Outcome />
      <Toast />
      <ClickBanner />
      <HoverReadout />
    </>
  );
}

function Intro() {
  const show = useStore((s) => s.showIntro);
  const setShowIntro = useStore((s) => s.setShowIntro);
  const setShowHelp = useStore((s) => s.setShowHelp);
  const game = useGame();
  if (!show) return null;
  const scenario = SCENARIO_BY_ID[game.scenarioId];
  const you = game.countries[game.playerId];
  return (
    <Overlay>
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-amber-200/80">{scenario.year}</p>
      <h2 className="mt-1 font-serif text-[28px] leading-tight text-stone-50">{scenario.title}</h2>
      <p className="mt-3 text-[16px] leading-relaxed text-stone-200">{scenario.intro}</p>
      <p className="mt-3 text-[15px] leading-relaxed text-stone-300">
        You are {you.ruler.name} of {you.name}. The clock is paused. Press play, then select an army and right-click where it should march. Hold {seatsNeededToWin()} of the room's {WORLD.ownableSeats.length} seats to win.
      </p>
      <div className="mt-5 flex gap-2">
        <button type="button" onClick={() => setShowIntro(false)} className="rounded-md bg-amber-200 px-4 py-2 text-[15px] font-semibold text-stone-950">
          To the map
        </button>
        <button
          type="button"
          onClick={() => {
            setShowIntro(false);
            setShowHelp(true);
          }}
          className="rounded-md border border-stone-600 px-4 py-2 text-[15px] text-stone-100"
        >
          How to play
        </button>
      </div>
    </Overlay>
  );
}

function Help() {
  const show = useStore((s) => s.showHelp);
  const setShowHelp = useStore((s) => s.setShowHelp);
  if (!show) return null;
  return (
    <Overlay>
      <h2 className="font-serif text-[26px] text-stone-50">How the floor works</h2>
      <div className="mt-3 space-y-2 text-[15px] leading-relaxed text-stone-200">
        <p>The game starts paused and advances one day at a time. Speed 1 is a day every 1.6 seconds. Space pauses. Keys 1 to 5 set the speed.</p>
        <p>Drag to pan, scroll to zoom, and drag with the middle button to tilt the room. WASD pans. Click a province to inspect it.</p>
        <p>Select one of your armies, then right-click a province to march, or press March and left-click. Armies move for several days per province. They may cross your land, your allies, your enemies and empty ground. Neutral land is closed, and the curtain to the Moon has to be researched.</p>
        <p>Standing unopposed on an enemy province takes it. A seat must be besieged, and taking the seat takes the whole region. Empty seats can be settled by an army of 100 or more, which costs buttons.</p>
        <p>Battles resolve over days. An army that loses half its strength retreats; one with nowhere to go is destroyed. The dark under the bed cannot be owned and kills a twentieth of any army there each day.</p>
        <p>Buttons pay for troops, forts and gifts, once a month. Recruit at a seat you hold. Research one subject at a time. At stability 0 your farthest region revolts.</p>
        <p>Wars, alliances and unions are on a realm's diplomacy page. Peace leaves the borders where the armies stand and brings a two-year truce.</p>
      </div>
      <button type="button" onClick={() => setShowHelp(false)} className="mt-5 rounded-md bg-amber-200 px-4 py-2 text-[15px] font-semibold text-stone-950">
        Back to the map
      </button>
    </Overlay>
  );
}

function EventModal() {
  const game = useGame();
  const resolveEvent = useStore((s) => s.resolveEvent);
  const event = game.eventQueue[0];
  if (!event) return null;
  return (
    <Overlay>
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-amber-200/80">{event.kicker}</p>
      <h2 className="mt-1 font-serif text-[26px] leading-tight text-stone-50">{event.title}</h2>
      <p className="mt-3 whitespace-pre-line text-[16px] leading-relaxed text-stone-200">{event.body}</p>
      <div className="mt-5 flex flex-col gap-2">
        {event.options.map((option, i) => (
          <button key={option.label} type="button" onClick={() => resolveEvent(i)} className="rounded-md border border-stone-600 bg-stone-800 px-4 py-2.5 text-left hover:bg-stone-700">
            <span className="block text-[15px] font-semibold text-stone-50">{option.label}</span>
            {option.hint && <span className="mt-0.5 block text-[13px] text-stone-300">{option.hint}</span>}
          </button>
        ))}
      </div>
    </Overlay>
  );
}

function Outcome() {
  const game = useGame();
  const act = useStore((s) => s.act);
  const quit = useStore((s) => s.quit);
  const outcome = game.outcome;
  if (!outcome) return null;
  if (outcome.kind === 'victory' && game.victoryAcknowledged) return null;
  return (
    <Overlay>
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-amber-200/80">{outcome.kind === 'victory' ? 'Victory' : 'Defeat'}</p>
      <h2 className="mt-1 font-serif text-[28px] text-stone-50">{outcome.kind === 'victory' ? 'The floor is yours' : 'Your banner is gone'}</h2>
      <p className="mt-3 text-[16px] leading-relaxed text-stone-200">{outcome.text}</p>
      <div className="mt-5 flex gap-2">
        {outcome.kind === 'victory' && (
          <button type="button" onClick={() => act((g) => (g.victoryAcknowledged = true))} className="rounded-md bg-amber-200 px-4 py-2 text-[15px] font-semibold text-stone-950">
            Keep playing
          </button>
        )}
        <button type="button" onClick={quit} className="rounded-md border border-stone-600 px-4 py-2 text-[15px] text-stone-100">
          Return to the title
        </button>
      </div>
    </Overlay>
  );
}

function Overlay({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
      <div className="scroll-thin max-h-[86vh] w-full max-w-xl overflow-y-auto rounded-xl border border-stone-600 bg-stone-950 px-6 py-5 shadow-2xl">{children}</div>
    </div>
  );
}

function Toast() {
  const toast = useStore((s) => s.toast);
  const [shown, setShown] = useState(toast);
  useEffect(() => {
    if (!toast) return;
    setShown(toast);
    const timer = window.setTimeout(() => setShown(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);
  if (!shown) return null;
  return <div className="pointer-events-none fixed bottom-6 left-1/2 z-30 max-w-md -translate-x-1/2 rounded-lg border border-stone-600 bg-stone-950/95 px-4 py-2 text-center text-[14px] text-stone-100 shadow-xl">{shown.text}</div>;
}

function ClickBanner() {
  const mode = useStore((s) => s.clickMode);
  const setClickMode = useStore((s) => s.setClickMode);
  if (mode === 'select') return null;
  return (
    <button type="button" onClick={() => setClickMode('select')} className="fixed bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-full border border-amber-200/50 bg-stone-950/95 px-4 py-2 text-[14px] text-amber-100">
      {mode === 'march' ? 'Click a province to march' : 'Click a province to launch'} · cancel
    </button>
  );
}

function HoverReadout() {
  const game = useGame();
  const hover = useStore((s) => s.hoverProv);
  if (hover === null) return null;
  const prov = WORLD.provinces[hover];
  const owner = game.owner[hover];
  return (
    <div className="pointer-events-none fixed bottom-3 left-3 z-20 rounded-md bg-stone-950/80 px-3 py-1.5 text-[13px] text-stone-200">
      <span className="text-stone-50">{prov.name}</span>
      <span className="text-stone-400"> · {WORLD.regions[prov.region].name} · </span>
      {owner ? game.countries[owner].name : 'unclaimed'}
    </div>
  );
}
