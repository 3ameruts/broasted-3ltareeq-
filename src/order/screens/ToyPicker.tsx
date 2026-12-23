import { Check, Plus } from 'lucide-react';
import type { Toys } from '../toys';
import { cn } from '../ui/cn';

const KINDS = [['boy', 'ولد'], ['girl', 'بنت']] as const;

// boys = how many of the meals are for boys; null = not chosen yet
export function ToyPicker({ qty, boys, onChange, need }: { qty: number; boys: number | null; onChange: (boys: number) => void; need: boolean }) {
  const count = (k: keyof Toys) => (boys === null ? 0 : k === 'boy' ? boys : qty - boys);
  return (
    <div id="toy-choice" className="flex flex-col gap-2">
      <p className={cn('flex flex-wrap items-center gap-2 font-bold', need && 'text-brand-deep')}>
        اللعبة لمين؟ <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white">إجباري</span>
        {need && <span className="text-sm" role="alert">اختار عشان تكمّل</span>}
      </p>
      <div className={cn('grid grid-cols-2 gap-3 rounded-3xl', need && 'shadow-[0_0_0_2px_var(--color-brand)]')} role="group" aria-label="اللعبة لولد ولا بنت">
        {KINDS.map(([k, label]) => {
          const n = count(k), on = n > 0;
          return (
            <button key={k} type="button" aria-pressed={on} onClick={() => onChange(k === 'boy' ? qty : 0)}
              className={cn('relative flex flex-col items-center gap-1 overflow-hidden rounded-3xl border-2 px-2 pb-3 pt-4 transition-colors active:scale-[0.98]',
                on ? 'border-brand-deep bg-mustard/25' : 'border-line bg-white')}>
              {on && (
                <span className="absolute start-2 top-2 grid h-7 min-w-7 place-items-center rounded-full bg-brand-deep px-1.5 text-sm font-bold text-white">
                  {qty > 1 ? <span className="num">{n}</span> : <Check size={16} strokeWidth={3} />}
                </span>
              )}
              <Face key={on ? 'on' : 'off'} girl={k === 'girl'} className={cn('size-24', on && 'toy-pop')} />
              <span className={cn('text-lg font-bold', on && 'text-brand-deep')}>{label}</span>
            </button>
          );
        })}
      </div>
      {qty > 1 && boys !== null && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white p-2 ps-4 shadow-[0_0_0_2px_var(--color-line)]">
          <p className="text-sm font-bold" aria-live="polite"><span className="num">{boys}</span> ولد، <span className="num">{qty - boys}</span> بنت</p>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="ولد أكثر" disabled={boys >= qty} onClick={() => onChange(boys + 1)}
              className="flex h-11 items-center gap-1 rounded-full bg-paper px-3 text-sm font-bold disabled:opacity-40"><Plus size={16} /> ولد</button>
            <button type="button" aria-label="بنت أكثر" disabled={boys <= 0} onClick={() => onChange(boys - 1)}
              className="flex h-11 items-center gap-1 rounded-full bg-paper px-3 text-sm font-bold disabled:opacity-40"><Plus size={16} /> بنت</button>
          </div>
        </div>
      )}
    </div>
  );
}

// a small drawn face in the brand colours (same look on every phone, unlike emoji)
function Face({ girl, className }: { girl: boolean; className?: string }) {
  const hair = '#4a2c1d', skin = '#f6c79b';
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {girl && <>
        <path d="M22 44C8 50 6 72 16 82c8-2 13-12 13-24zM78 44c14 6 16 28 6 38-8-2-13-12-13-24z" fill={hair} />
        <circle cx="24" cy="49" r="5" fill="#fcb712" /><circle cx="76" cy="49" r="5" fill="#fcb712" />
      </>}
      <path d="M26 100c0-14 10-21 24-21s24 7 24 21z" fill={girl ? '#fcb712' : '#e0263a'} />
      <circle cx="24" cy="54" r="6" fill={skin} /><circle cx="76" cy="54" r="6" fill={skin} />
      <circle cx="50" cy="52" r="27" fill={skin} />
      {girl
        ? <path d="M22 52C20 28 34 18 50 18s30 10 28 34c-6-4-10-10-12-17-8 8-26 12-44 17z" fill={hair} />
        : <path d="M23 48c-2-16 8-27 27-27 17 0 29 10 27 27-3-3-5-6-6-9H29c-1 3-3 6-6 9z" fill={hair} />}
      {girl
        ? <g fill="#e0263a"><path d="M50 19 36 11v16zM50 19l14-8v16z" /><circle cx="50" cy="19" r="4.5" fill="#b21017" /></g>
        : <g><path d="M24 36c0-16 11-25 26-25s26 9 26 25z" fill="#e0263a" /><path d="M20 35c0-3 2-5 5-5h28v9H24c-2 0-4-2-4-4z" fill="#b21017" /><circle cx="50" cy="11" r="3" fill="#fcb712" /></g>}
      <circle cx="40" cy="55" r="3.4" fill="#2a2528" /><circle cx="60" cy="55" r="3.4" fill="#2a2528" />
      <circle cx="33" cy="63" r="4" fill="#ef8f7a" opacity=".6" /><circle cx="67" cy="63" r="4" fill="#ef8f7a" opacity=".6" />
      <path d="M41 64c4 7 14 7 18 0z" fill="#fff" stroke="#2a2528" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
