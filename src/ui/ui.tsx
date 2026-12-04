import { ReactNode } from 'react';
import { X } from 'lucide-react';

export function Panel({ title, onClose, children }: { title: string; onClose?: () => void; children: ReactNode }) {
  return (
    <div className="pointer-events-auto flex h-full flex-col overflow-hidden rounded-lg border border-stone-600/70 bg-stone-950/90 shadow-2xl backdrop-blur-md">
      <div className="flex items-center gap-2 border-b border-stone-700/80 px-3 py-2">
        <h2 className="min-w-0 flex-1 truncate font-serif text-[17px] text-stone-50">{title}</h2>
        {onClose && (
          <button type="button" onClick={onClose} className="rounded p-1 text-stone-300 hover:bg-stone-800 hover:text-white" aria-label="Close">
            <X size={16} />
          </button>
        )}
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-3 py-2">{children}</div>
    </div>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <div className="mb-1 mt-3 text-[12px] font-semibold uppercase tracking-[0.13em] text-stone-400 first:mt-0">{children}</div>;
}

export function Action({
  label,
  hint,
  disabled,
  onClick,
  tone = 'default',
}: {
  label: string;
  hint?: string;
  disabled?: boolean;
  onClick: () => void;
  tone?: 'default' | 'danger' | 'good';
}) {
  const tones = {
    default: 'border-stone-600 bg-stone-800 hover:bg-stone-700',
    danger: 'border-red-900 bg-red-950 hover:bg-red-900',
    good: 'border-emerald-900 bg-emerald-950 hover:bg-emerald-900',
  };
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`mb-1.5 w-full rounded-md border px-3 py-2 text-left disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]}`}
    >
      <div className="text-[14px] font-semibold text-stone-50">{label}</div>
      {hint && <div className="mt-0.5 text-[13px] leading-snug text-stone-300">{hint}</div>}
    </button>
  );
}

export function Bar({ value, max = 100, color }: { value: number; max?: number; color: string }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-stone-800">
      <div className="h-full" style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%`, background: color }} />
    </div>
  );
}

export function Swatch({ color }: { color: string }) {
  return <span className="inline-block h-3 w-3 shrink-0 rounded-sm border border-black/40" style={{ background: color }} />;
}

export function signed(n: number): string {
  return n >= 0 ? `+${n}` : String(n);
}
