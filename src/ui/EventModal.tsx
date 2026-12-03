import { BookOpen, Trophy } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

export function EventModal() {
  const activeEvent = useGameStore((s) => s.activeEvent);
  const victoryMessage = useGameStore((s) => s.victoryMessage);
  const resolveEventChoice = useGameStore((s) => s.resolveEventChoice);
  const dismissVictory = useGameStore((s) => s.dismissVictory);
  const returnToTitle = useGameStore((s) => s.returnToTitle);

  if (victoryMessage) {
    return (
      <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-stone-950 border border-amber-400/70 rounded-xl p-6 space-y-4 shadow-2xl text-center">
          <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
          <h2 className="text-2xl font-serif font-bold text-amber-100">The Golden Age Secured</h2>
          <p className="text-sm text-stone-300 leading-relaxed">{victoryMessage}</p>
          <div className="flex gap-2 justify-center pt-2">
            <button
              onClick={dismissVictory}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs cursor-pointer"
            >
              Keep Playing
            </button>
            <button
              onClick={returnToTitle}
              className="px-4 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold text-xs cursor-pointer"
            >
              New Bookmark
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!activeEvent) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-stone-950 border border-amber-500/60 rounded-xl p-6 space-y-4 shadow-2xl">
        <div className="flex items-center gap-2 text-amber-400 text-xs uppercase tracking-widest font-semibold">
          <BookOpen className="w-4 h-4" />
          Chronicle Event · {activeEvent.year}
        </div>
        <div>
          <h2 className="text-2xl font-serif font-bold text-amber-100">{activeEvent.title}</h2>
          <div className="text-xs text-stone-400 mt-0.5">{activeEvent.subtitle}</div>
        </div>
        <p className="text-sm text-stone-200 leading-relaxed bg-stone-900/70 p-3.5 rounded-lg border border-stone-800">
          {activeEvent.body}
        </p>

        <div className="space-y-2 pt-1">
          {activeEvent.choices.map((choice) => (
            <button
              key={choice.id}
              onClick={() => resolveEventChoice(choice.id)}
              className="w-full text-left p-3 rounded-lg bg-stone-900 hover:bg-amber-950/50 border border-stone-700 hover:border-amber-400/70 transition-all cursor-pointer"
            >
              <div className="font-bold text-amber-200 text-sm">{choice.label}</div>
              <div className="text-xs text-stone-400 mt-0.5">{choice.tooltip}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
