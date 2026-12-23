import { useMemo, useRef, useState } from 'react';
import { TISSUE_PATIENTS, pancreas, type Reading } from '@/data/tissue';

const ROWS: Reading[] = ['High', 'Medium', 'Low', 'Not detected'];
const CANCERS = [...new Set(TISSUE_PATIENTS.map(p => p.cancer))].sort();
const pct = (v: number) => `${Math.round(v * 100)}%`;
const jitter = (i: number) => ((i * 0.618034) % 1) * 64 + 18;

/** "10 patients: 8 not detected, 2 low." */
export const cancerSummary = (cancer: string) => {
  const list = TISSUE_PATIENTS.filter(p => p.cancer === cancer);
  const parts = ROWS.map(r => [r, list.filter(p => p.reading === r).length] as const).filter(([, n]) => n);
  return parts.length === 1 ? `All ${list.length} were read as ${parts[0][0].toLowerCase()}.` : `${list.length} patients: ${parts.map(([r, n]) => `${n} ${r.toLowerCase()}`).join(', ')}.`;
};

/** Every patient as a dot: how brown the photo measured against what the pathologist said. */
export function PatientPlot({ share }: { share: number | null }) {
  const plot = useRef<HTMLDivElement>(null);
  const [cancer, setCancer] = useState('Pancreatic cancer'), [hot, setHot] = useState<number | null>(null);
  const rows = useMemo(() => ROWS.map(row => ({ row, list: TISSUE_PATIENTS.map((p, i) => ({ p, i })).filter(({ p }) => p.reading === row) })), []);
  const nearest = (e: React.PointerEvent) => {
    let best = 28, hit: number | null = null;
    plot.current?.querySelectorAll<HTMLElement>('[data-dot]').forEach(d => {
      const r = d.getBoundingClientRect(), gap = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
      if (gap < best) { best = gap; hit = +d.dataset.dot!; }
    });
    setHot(hit);
  };
  const who = hot === null ? null : TISSUE_PATIENTS[hot];
  return (
    <figure>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
        <label className="flex min-w-0 max-w-full items-center gap-2.5 text-[13px]"><span className="h-3 w-3 shrink-0 rounded-full bg-[#E8602C]" aria-hidden="true" /><span className="shrink-0">Show</span>
          <select value={cancer} onChange={e => { setCancer(e.target.value); setHot(null); }} className="h-11 min-w-0 rounded-full border border-foreground/15 bg-white/80 pl-4 pr-2 text-[16px] font-medium sm:text-[14px]">
            {CANCERS.map(c => <option key={c}>{c}</option>)}
          </select>
        </label>
        <p className="text-[13px] text-muted-foreground" aria-live="polite">{cancerSummary(cancer)}</p>
      </div>
      <div ref={plot} onPointerMove={nearest} onPointerDown={nearest} onPointerLeave={e => { if (e.pointerType === 'mouse') setHot(null); }} role="img"
        aria-label={`${TISSUE_PATIENTS.length} patients placed by how brown their tissue measured, in four rows by pathologist reading. All ${pancreas.length} pancreatic cancer patients are in the not detected row.${share === null ? '' : ` This photo measures ${pct(share)}.`}`} className={`relative ${share === null ? '' : 'pt-8'}`}>
        {rows.map(({ row, list }) => (
          <div key={row} className="grid grid-cols-[84px_1fr] items-center border-t border-foreground/10 sm:grid-cols-[120px_1fr]">
            <p className="text-[12.5px] leading-tight sm:text-[13px]"><span className="font-medium">{row}</span><span className="block text-muted-foreground">{list.length} {list.length === 1 ? 'patient' : 'patients'}</span></p>
            <div className={`relative ${row === 'Not detected' ? 'h-[120px]' : 'h-[54px]'}`}>
              {list.map(({ p, i }, k) => {
                const on = p.cancer === cancer;
                return <span key={i} data-dot={i} className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-[background-color,box-shadow] ${on ? 'z-[1] h-3 w-3 bg-[#E8602C] ring-2 ring-white' : 'h-[9px] w-[9px] bg-[#1E1C1B]/25'} ${hot === i ? 'z-[2] !bg-[#1E1C1B] !ring-4 !ring-[var(--rd-lime)]' : ''}`} style={{ left: `${p.share * 100}%`, top: `${jitter(k)}%` }} />;
              })}
            </div>
          </div>
        ))}
        {share !== null && (
          <div className="pointer-events-none absolute inset-y-0 left-[84px] right-0 sm:left-[120px]">
            <span className="absolute inset-y-0 w-[2px] bg-[#3B5BFF] transition-[left] duration-500" style={{ left: `${share * 100}%` }}><span className={`absolute top-0 whitespace-nowrap rounded-full bg-[#3B5BFF] px-2.5 py-1 text-[11.5px] font-medium leading-none text-white ${share > 0.55 ? 'right-0' : 'left-0'}`}>this photo {pct(share)}</span></span>
          </div>
        )}
      </div>
      <div className="ml-[84px] mt-1 flex justify-between gap-2 text-[12px] text-muted-foreground sm:ml-[120px]" aria-hidden="true"><span>0%</span><span className="text-center">share of the tissue that is brown</span><span>100%</span></div>
      <figcaption className="mt-3 min-h-[40px] rounded-2xl bg-white/60 px-4 py-2.5 text-[13.5px] leading-snug">
        {who ? <><b className="font-medium">{who.cancer}</b> · read as {who.reading.toLowerCase()} · {pct(who.share)} brown</> : <span className="text-muted-foreground">Point at a dot, or tap one, to see who it is.</span>}
      </figcaption>
    </figure>
  );
}
