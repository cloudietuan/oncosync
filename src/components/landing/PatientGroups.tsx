import { GROUPS, analyseGroup, combined, type GroupKey } from './groups';

/** Picks which patient group is on screen. */
export function GroupSwitch({ value, onChange }: { value: GroupKey; onChange: (k: GroupKey) => void }) {
  return (
    <div role="group" aria-label="Patient group" className="grid w-full max-w-3xl grid-cols-3 gap-1 rounded-[28px] border border-white/80 bg-white/70 p-1 sm:grid-cols-6">
      {GROUPS.map(g => (
        <button key={g.key} type="button" aria-pressed={value === g.key} onClick={() => onChange(g.key)}
          className={`min-h-[56px] min-w-0 rounded-[24px] px-2 text-[14px] font-medium leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${value === g.key ? 'bg-[#1E1C1B] text-white' : 'hover:bg-white'}`}>
          {g.name}<span className={`block text-[12.5px] font-normal ${value === g.key ? 'text-white/75' : 'text-muted-foreground'}`}>{analyseGroup(g.key)?.n} patients</span>
        </button>
      ))}
    </div>
  );
}

const MIN = 0.4, MAX = 3.2;
const at = (hr: number) => (Math.log(Math.min(MAX, Math.max(MIN, hr)) / MIN) / Math.log(MAX / MIN)) * 100;
const cols = 'grid sm:grid-cols-[170px_minmax(0,1fr)_90px] sm:gap-6';

function Row({ name, note, hr, ci, p, active, all }: { name: string; note: string; hr: number; ci: [number, number]; p?: number; active?: boolean; all?: boolean }) {
  const tone = all ? 'bg-[#1E1C1B]' : 'bg-[#3F51C8]';
  return (
    <div className={`${cols} gap-2 rounded-[20px] py-2 sm:items-center ${active ? 'bg-white sm:-mx-4 sm:px-4' : ''}`}>
      <p className="flex items-baseline justify-between gap-3 text-[15px] sm:block"><span className="font-medium">{name}</span><span className="text-[13px] text-muted-foreground sm:block">{note}</span></p>
      <div role="img" aria-label={`${name}: hazard ratio ${hr.toFixed(2)}, 95% range ${ci[0].toFixed(2)} to ${ci[1].toFixed(2)}`} className="relative h-9 rounded-full bg-black/[.045]">
        <span className="absolute inset-y-[-8px] w-px bg-[#1E1C1B]" style={{ left: `${at(1)}%` }} />
        <span className={`absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full opacity-35 ${tone}`} style={{ left: `${at(ci[0])}%`, width: `${at(ci[1]) - at(ci[0])}%` }} />
        <span className={`absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 border-[3px] border-white shadow ${tone} ${all ? 'rotate-45' : 'rounded-full'}`} style={{ left: `${at(hr)}%` }} />
      </div>
      <p className="text-[13px] text-muted-foreground"><span className="rd-dot mr-2 text-[22px] text-foreground sm:block">{p === undefined ? hr.toFixed(2) : p.toFixed(3)}</span>{p === undefined ? 'average ratio' : 'p value'}</p>
    </div>
  );
}

/** Every group's hazard ratio on one scale, so you can see each range cross "no difference". */
export function PatientGroups({ active, onPick }: { active?: GroupKey; onPick?: (k: GroupKey) => void }) {
  const all = combined();
  return (
    <figure className="rd-solid min-w-0 p-5 sm:p-8" data-testid="patient-groups">
      <h3 className="text-[22px] font-light tracking-tight sm:text-[28px]">Same test, six separate groups</h3>
      <ul className="mt-6 space-y-3 sm:space-y-1">
        {GROUPS.map(g => {
          const r = analyseGroup(g.key);
          if (!r) return null;
          const row = <Row name={`${g.name} · ${g.source}`} note={`${r.n} patients, ${r.events} deaths`} hr={r.hrGroup} ci={r.hrGroupCI} p={r.logRank.p} active={active === g.key} />;
          return <li key={g.key}>{onPick ? <button type="button" onClick={() => onPick(g.key)} aria-label={`Show ${g.name} above. ${g.source}, ${r.n} patients, ${r.events} deaths, hazard ratio ${r.hrGroup.toFixed(2)}, 95% range ${r.hrGroupCI[0].toFixed(2)} to ${r.hrGroupCI[1].toFixed(2)}, p value ${r.logRank.p.toFixed(3)}`} className="block w-full rounded-[20px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{row}</button> : row}</li>;
        })}
        <li className="border-t border-foreground/10 pt-3"><Row name="All six averaged" note="results, not patients" hr={all.hr} ci={all.ci} all /></li>
      </ul>
      <div aria-hidden="true" className={`mt-4 ${cols}`}>
        <div className="relative h-10 text-[12.5px] leading-tight text-muted-foreground sm:col-start-2">
          <span className="absolute left-0 max-w-[30%]">← High APOC1 lived longer</span>
          <span className="absolute -translate-x-1/2 text-center text-foreground" style={{ left: `${at(1)}%` }}>No<br />difference</span>
          <span className="absolute right-0 max-w-[34%] text-right">High APOC1 died sooner →</span>
        </div>
      </div>
      <figcaption className="mt-5 max-w-[66ch] text-[14.5px] leading-relaxed text-muted-foreground">
        The dot is the best estimate (the hazard ratio) and the bar is the 95% range. Every bar crosses the middle line, and the dots lean both ways. So we can't say APOC1 is linked to survival. A small effect could still be hiding in there.
      </figcaption>
    </figure>
  );
}
