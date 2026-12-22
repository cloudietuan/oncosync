import { useState } from 'react';

/** Small drawn scene for the keyboard project. It illustrates the idea, it is not the original build. */
const Frame = ({ hint, children }: { hint: string; children: React.ReactNode }) => (
  <figure className="rd-solid min-w-0 overflow-hidden p-3">
    {children}
    <figcaption className="px-1 pt-3 text-[13px] text-muted-foreground">{hint} <span className="opacity-75">Drawing, not the original build.</span></figcaption>
  </figure>
);

const KEYS = ['A', 'P', 'O', 'C', '1'];

export function KeyboardScene() {
  const [presses, setPresses] = useState(0);
  const lit = Math.min(presses, 10);
  return (
    <Frame hint="Press the keys. Pressure on a piezoelectric part makes a small voltage.">
      <div className="rounded-[20px] bg-[#1E1C1B] px-4 py-7 sm:px-8 sm:py-9">
        <div className="mx-auto flex max-w-[340px] gap-1.5" role="img" aria-label={`${lit} of 10 lights on`}>
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className={`h-3 flex-1 rounded-full transition-[background-color,box-shadow] duration-200 ${i < lit ? 'bg-[var(--rd-lime)] shadow-[0_0_14px_rgba(221,242,71,.8)]' : 'bg-white/15'}`} />
          ))}
        </div>
        <div className="mx-auto mt-7 grid max-w-[340px] grid-cols-5 gap-2">
          {KEYS.map(k => (
            <button key={k} type="button" aria-label={`Key ${k}`} onClick={() => setPresses(n => (n >= 10 ? 1 : n + 1))}
              className="h-14 rounded-xl bg-[#F6F2EE] text-[18px] font-medium text-[#1E1C1B] shadow-[0_6px_0_#a79f98] transition-[transform,box-shadow] duration-75 active:translate-y-[5px] active:shadow-[0_1px_0_#a79f98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rd-lime)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1E1C1B]">
              {k}
            </button>
          ))}
        </div>
      </div>
    </Frame>
  );
}
