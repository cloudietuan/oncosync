/** Average volts in a minute of typing. 20 and 40 are printed on the poster, the rest are read off its chart. */
export const TYPING_VOLTS = [
  { wpm: 10, v: 0.033 }, { wpm: 20, v: 0.0643 }, { wpm: 40, v: 0.0666 }, { wpm: 50, v: 0.051 },
  { wpm: 60, v: 0.048 }, { wpm: 80, v: 0.047 }, { wpm: 100, v: 0.043 }, { wpm: 120, v: 0.042 },
];

export function KeyboardChart() {
  return (
    <figure className="rd-solid flex min-w-0 flex-col p-5">
      <p className="text-[17px] font-medium leading-snug">Typing faster did not make more power</p>
      <p className="mt-1 text-[13px] text-muted-foreground">Average volts by typing speed</p>
      <ul className="mt-5 flex min-h-[170px] flex-1 items-stretch gap-1.5 sm:gap-2" aria-label="Average volts by typing speed">
        {TYPING_VOLTS.map(({ wpm, v }) => {
          const best = wpm === 20 || wpm === 40;
          return (
            <li key={wpm} className="flex min-w-0 flex-1 flex-col text-center" aria-label={`${wpm} words per minute, about ${v.toFixed(3)} volts`}>
              <span aria-hidden="true" className="flex flex-1 flex-col justify-end">
                <span className="mb-1 text-[11px] tabular-nums text-muted-foreground">.{String(Math.round(v * 1000)).padStart(3, '0')}</span>
                <span className={`block rounded-t-[6px] ${best ? 'bg-[var(--rd-lime)] ring-1 ring-inset ring-[#1E1C1B]/25' : 'bg-[#24348F]'}`} style={{ height: `${(v / 0.0666) * 78}%` }} />
              </span>
              <span aria-hidden="true" className="mt-1.5 text-[12px] tabular-nums">{wpm}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-1 text-center text-[12px] text-muted-foreground">Words per minute</p>
      <figcaption className="mt-4 text-[13px] leading-relaxed text-muted-foreground">
        We thought faster would always be better. It peaked at 20 to 40 words per minute. Our best guess is that you press lighter when you type fast. Three trials per speed, values read off our poster.
      </figcaption>
    </figure>
  );
}
