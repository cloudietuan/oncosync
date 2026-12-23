import { useRef, type KeyboardEvent } from 'react';
import { ArrowDown } from 'lucide-react';
import { GROUPS, analyseGroup } from './groups';

export type ShelfYear = { id: string; num: string; label: string; year: string; short: string; poster?: string; won?: string; tone: string };

const spot = (hr: number) => `${((Math.log(hr) - Math.log(0.4)) / Math.log(3.2 / 0.4)) * 100}%`;
/** Behind the last door, which has no poster: the real result from each of the six groups. */
const SixGroups = () => (
  <span aria-hidden="true" className="shelf-art">
    <i style={{ left: spot(1) }} />
    {GROUPS.map(g => {
      const r = analyseGroup(g.key)!;
      return <span key={g.key}><b style={{ left: spot(r.hrGroupCI[0]), right: `calc(100% - ${spot(r.hrGroupCI[1])})` }} /><em style={{ left: spot(r.hrGroup) }} /></span>;
    })}
  </span>
);

/** Five doors in a row, one for each year, with that year's poster behind it. The one you pick swings wide and its story is underneath. */
export function YearShelf({ years, value, onPick, onRead }: { years: readonly ShelfYear[]; value: number; onPick: (i: number) => void; onRead: () => void }) {
  const row = useRef<HTMLDivElement>(null);
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? years.length - 1 : step ? (value + step + years.length) % years.length : -1;
    if (to < 0) return;
    e.preventDefault(); onPick(to);
    row.current?.querySelectorAll<HTMLElement>('[role=tab]')[to]?.focus({ preventScroll: true });
  };
  return (
    <div className="relative">
      <div ref={row} role="tablist" aria-label="Pick a year" onKeyDown={keys} className="shelf">
        {years.map((y, i) => {
          const on = i === value;
          return (
            <button key={y.id} type="button" role="tab" id={`tab-${y.id}`} aria-selected={on} aria-controls="year-story" tabIndex={on ? 0 : -1}
              aria-label={`${y.label}, ${y.year}: ${y.short}${y.won ? `, ${y.won}` : ''}`} onClick={() => (on ? onRead() : onPick(i))} className={`shelf-door ${y.tone}`}>
              {y.poster && <img src={`${import.meta.env.BASE_URL}science-fair/${y.poster}${on ? '' : '-sm'}.webp`} alt="" decoding="async" />}
              {!y.poster && <SixGroups />}
              <span className="shelf-num rd-dot">{y.num}</span>
              <span className="shelf-name">{y.short}</span>
              <span className="shelf-open"><span className="block text-[14px] text-white/85">{y.label}, {y.year}{y.won && <span className="ml-2 rounded-full bg-[var(--rd-lime)] px-2.5 py-0.5 text-[13px] font-medium text-[#1E1C1B]">{y.won}</span>}</span><span className="mt-1 flex items-end justify-between gap-3 text-[30px] font-light leading-none tracking-tight sm:text-[46px]">{y.short}<ArrowDown size={26} strokeWidth={1.5} className="shrink-0" /></span></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
