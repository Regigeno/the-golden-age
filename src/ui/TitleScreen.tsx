import { useMemo, useState } from 'react';
import { Crown, Flame, Shield, Sparkles } from 'lucide-react';
import { BOOKMARKS } from '../data/bookmarks';
import { BookmarkId } from '../sim/types';
import { useGameStore } from '../store/gameStore';

export function TitleScreen() {
  const startCampaign = useGameStore((s) => s.startCampaign);
  const [selectedBookmark, setSelectedBookmark] = useState<BookmarkId>('1989_rise');

  const bookmark = useMemo(
    () => BOOKMARKS.find((b) => b.id === selectedBookmark) ?? BOOKMARKS[0],
    [selectedBookmark]
  );

  const previewFactions = useMemo(() => {
    const data = bookmark.createInitialState();
    return Object.values(data.factions);
  }, [bookmark]);

  const [selectedFactionId, setSelectedFactionId] = useState<string>(bookmark.recommendedFactionId);

  const activeFaction =
    previewFactions.find((f) => f.id === selectedFactionId) ?? previewFactions[0];

  const handleBookmarkSelect = (id: BookmarkId) => {
    setSelectedBookmark(id);
    const bm = BOOKMARKS.find((b) => b.id === id);
    if (bm) setSelectedFactionId(bm.recommendedFactionId);
  };

  return (
    <div className="w-full h-full bg-gradient-to-b from-stone-950 via-stone-900 to-stone-950 flex flex-col items-center justify-center p-6 overflow-y-auto">
      <div className="max-w-5xl w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" />
            1987 — The Unconfirmed Years, Beneath the Plaster Stars
          </div>
          <h1 className="text-4xl md:text-5xl font-serif font-bold tracking-tight text-amber-100">
            The Golden Age
          </h1>
          <p className="text-stone-400 text-sm max-w-2xl mx-auto">
            Empires rise, burn, and vanish between the radiator and the bedskirt. Choose an era
            bookmark and lead a bedroom civilization through diplomacy, intrigue, total war, and
            nuclear dawn.
          </p>
        </div>

        {/* Era Bookmarks */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {BOOKMARKS.map((bm) => {
            const active = bm.id === selectedBookmark;
            return (
              <button
                key={bm.id}
                onClick={() => handleBookmarkSelect(bm.id)}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-950/40 border-amber-400/70 shadow-lg shadow-amber-900/20'
                    : 'bg-stone-900/70 border-stone-800 hover:border-stone-600'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    {bm.yearLabel}
                  </span>
                  {bm.id === '1994_world_war' && <Flame className="w-4 h-4 text-orange-400" />}
                </div>
                <div className="text-lg font-bold text-stone-100">{bm.title}</div>
                <div className="text-xs text-stone-400 mt-1 line-clamp-3">{bm.description}</div>
              </button>
            );
          })}
        </div>

        {/* Faction Picker */}
        <div className="bg-stone-900/80 border border-stone-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2 space-y-2">
            <div className="text-xs uppercase tracking-wider text-stone-400 font-semibold">
              Select Playable Empire
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {previewFactions.map((fac) => {
                const selected = fac.id === activeFaction?.id;
                return (
                  <button
                    key={fac.id}
                    onClick={() => setSelectedFactionId(fac.id)}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-stone-800 border-amber-400/80'
                        : 'bg-stone-950/60 border-stone-800 hover:border-stone-600'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: fac.color }}
                      />
                      <span className="text-sm font-semibold text-stone-100 truncate">
                        {fac.name}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-400 mt-1 truncate">
                      {fac.ruler.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Faction Details */}
          {activeFaction && (
            <div className="bg-stone-950/80 border border-stone-800 rounded-lg p-4 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span className="font-bold text-stone-100">{activeFaction.name}</span>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">{activeFaction.description}</p>
                <div className="pt-2 border-t border-stone-800 space-y-1 text-xs">
                  <div className="text-stone-400">
                    Ruler:{' '}
                    <span className="text-stone-100 font-medium">
                      {activeFaction.ruler.name} ({activeFaction.ruler.title})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {activeFaction.ruler.traits.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-200 text-[10px]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1 pt-2 text-[11px] text-stone-300">
                    <span>Martial: {activeFaction.ruler.martial}</span>
                    <span>Diplomacy: {activeFaction.ruler.diplomacy}</span>
                    <span>Intrigue: {activeFaction.ruler.intrigue}</span>
                    <span>Science: {activeFaction.ruler.science}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => startCampaign(selectedBookmark, activeFaction.id)}
                className="w-full py-2.5 px-4 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                Begin Campaign
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
