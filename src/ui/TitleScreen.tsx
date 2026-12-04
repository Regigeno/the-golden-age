import { useState } from 'react';
import { COUNTRY_DEFS } from '../data/countries';
import { SCENARIOS } from '../data/scenarios';
import { WORLD } from '../map/world';
import { useStore } from '../store/gameStore';

export function TitleScreen() {
  const start = useStore((s) => s.start);
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id);
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  const playable = scenario.countries.filter((c) => c.playable);
  const [playerId, setPlayerId] = useState(scenario.recommended);
  const chosen = playable.find((c) => c.id === playerId) ?? playable[0];

  return (
    <div className="title-screen flex h-full w-full overflow-auto">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-8 lg:flex-row lg:py-12">
        <div className="lg:w-[340px] lg:shrink-0">
          <p className="text-[13px] font-semibold uppercase tracking-[0.22em] text-amber-200/80">A bedroom floor, 1987 to 2007</p>
          <h1 className="mt-2 font-serif text-5xl leading-none text-stone-50">The Golden Age</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-stone-300">
            Empires rise, burn and vanish between the radiator and the bedskirt. {WORLD.provinces.length} provinces, {WORLD.regions.length} regions,
            and a clock that moves one day at a time.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            {SCENARIOS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setScenarioId(s.id);
                  setPlayerId(s.recommended);
                }}
                className={`rounded-lg border px-4 py-3 text-left ${s.id === scenario.id ? 'border-amber-300/70 bg-amber-950/40' : 'border-stone-700 bg-stone-900/60 hover:border-stone-500'}`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-serif text-[18px] text-stone-50">{s.title}</span>
                  <span className="text-[13px] text-amber-200/80">{s.year}</span>
                </div>
                <div className="mt-0.5 text-[13px] text-stone-300">{s.subtitle}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-relaxed text-stone-300">{scenario.description}</p>
          <h2 className="mb-2 mt-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-stone-400">Choose a realm</h2>
          <div className="flex flex-col gap-2">
            {playable.map((entry) => {
              const def = COUNTRY_DEFS[entry.id];
              const selected = entry.id === chosen.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setPlayerId(entry.id)}
                  className={`flex gap-3 rounded-lg border px-3 py-3 text-left ${selected ? 'border-amber-300/70 bg-stone-800/80' : 'border-stone-700 bg-stone-900/50 hover:border-stone-500'}`}
                >
                  <span className="mt-1 h-4 w-4 shrink-0 rounded-sm border border-black/40" style={{ background: def.color }} />
                  <span>
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-[16px] font-semibold text-stone-50">{entry.name ?? def.name}</span>
                      <span className="text-[13px] text-stone-400">
                        {def.ruler.name}
                        {entry.id === scenario.recommended ? ' · suggested' : ''}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-stone-300">{entry.pitch}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => start(scenario.id, chosen.id)}
            className="mt-5 rounded-lg bg-amber-200 px-5 py-3 text-[16px] font-semibold text-stone-950 hover:bg-amber-100"
          >
            Begin in {scenario.year}, paused
          </button>
          <p className="mt-2 text-[13px] text-stone-400">Nothing moves until you press play. Speed 1 is one day every 1.6 seconds.</p>
        </div>
      </div>
    </div>
  );
}
