import { GROUPS, useGroup, type GroupKey } from './groups';

/** Picks which patient group is on screen. */
export function GroupSwitch({ value, onChange }: { value: GroupKey; onChange: (k: GroupKey) => void }) {
  const n = { gse62452: useGroup('gse62452')?.n, tcga: useGroup('tcga')?.n };
  return (
    <div role="group" aria-label="Patient group" className="flex w-fit max-w-full gap-1 rounded-full border border-white/80 bg-white/70 p-1">
      {GROUPS.map(g => (
        <button key={g.key} type="button" aria-pressed={value === g.key} onClick={() => onChange(g.key)}
          className={`min-h-[44px] rounded-full px-4 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-6 ${value === g.key ? 'bg-[#1E1C1B] text-white' : 'hover:bg-white'}`}>
          {g.name} <span className={value === g.key ? 'text-white/75' : 'text-muted-foreground'}>{n[g.key]} patients</span>
        </button>
      ))}
    </div>
  );
}

const MIN = 0.4, MAX = 3.2;
const at = (hr: number) => (Math.log(Math.min(MAX, Math.max(MIN, hr)) / MIN) / Math.log(MAX / MIN)) * 100;

/** Both hazard ratios on one line, so you can see each group's range cross "no difference". */
export function TwoGroups() {
  const data = { gse62452: useGroup('gse62452'), tcga: useGroup('tcga') };
  return (
    <figure className="rd-solid min-w-0 p-5 sm:p-8" data-testid="two-groups">
      <h3 className="text-[22px] font-light tracking-tight sm:text-[28px]">Same test, two separate groups</h3>
      <ul className="mt-6 space-y-7">
        {GROUPS.map(g => {
          const r = data[g.key];
          if (!r) return null;
          const [lo, hi] = r.hrGroupCI;
          return (
            <li key={g.key} className="grid gap-3 sm:grid-cols-[150px_minmax(0,1fr)_90px] sm:items-center sm:gap-6">
              <p className="flex items-baseline justify-between text-[15px] sm:block"><span className="font-medium">{g.name}</span><span className="text-[13px] text-muted-foreground sm:block">{r.n} patients, {r.events} deaths</span></p>
              <div role="img" aria-label={`${g.name}: hazard ratio ${r.hrGroup.toFixed(2)}, 95% range ${lo.toFixed(2)} to ${hi.toFixed(2)}`} className="relative h-12 rounded-full bg-black/[.045]">
                <span className="absolute inset-y-[-8px] w-px bg-[#1E1C1B]" style={{ left: `${at(1)}%` }} />
                <span className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-[#3F51C8]/35" style={{ left: `${at(lo)}%`, width: `${at(hi) - at(lo)}%` }} />
                <span className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#3F51C8] shadow" style={{ left: `${at(r.hrGroup)}%` }} />
              </div>
              <p className="text-[13px] text-muted-foreground"><span className="rd-dot mr-2 text-[24px] text-foreground sm:block">{r.logRank.p.toFixed(3)}</span>p value</p>
            </li>
          );
        })}
      </ul>
      <div aria-hidden="true" className="mt-4 grid sm:grid-cols-[150px_minmax(0,1fr)_90px] sm:gap-6">
        <div className="relative h-10 text-[12.5px] leading-tight text-muted-foreground sm:col-start-2">
          <span className="absolute left-0 max-w-[30%]">← High APOC1 lived longer</span>
          <span className="absolute -translate-x-1/2 text-center text-foreground" style={{ left: `${at(1)}%` }}>No<br />difference</span>
          <span className="absolute right-0 max-w-[34%] text-right">High APOC1 died sooner →</span>
        </div>
      </div>
      <figcaption className="mt-5 max-w-[64ch] text-[14.5px] leading-relaxed text-muted-foreground">
        The dot is my best estimate (the hazard ratio) and the bar is the 95% range. Both bars cross the middle line, and the dots lean opposite ways. So I can't say APOC1 is linked to survival. A small effect could still be hiding in there.
      </figcaption>
    </figure>
  );
}
