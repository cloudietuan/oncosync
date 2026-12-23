import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, type PointerEvent } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { kaplanMeier, logRankTest, survivalAt, type KMPoint } from '@/lib/statistics';
import type { KMCohortRow, KMFigureData } from '@/lib/kmAnalysis';

const HIGH = '#8FA2F0', LOW = '#F08A5D', LIME = '#DDF247';
const MIN_GROUP = 5, PLAY_MS = 11000;
const days = (r: KMCohortRow) => r.c.time_to_event_days ?? 0;

/** Every way to split the cohort into two groups of at least 5, with its log-rank p. Rows sorted high to low. */
export function allSplits(rows: KMCohortRow[]) {
  const out: { k: number; p: number }[] = [];
  for (let k = MIN_GROUP; k <= rows.length - MIN_GROUP; k++) {
    if (rows[k - 1].x === rows[k].x) continue; // a cutoff cannot separate equal values
    const hi = rows.slice(0, k), lo = rows.slice(k);
    out.push({ k, p: logRankTest(hi.map(days), hi.map(r => r.c.event), lo.map(days), lo.map(r => r.c.event)).p });
  }
  return out;
}

type Geo = { w: number; padL: number; maxT: number; rowH: number; top: number; kmTop: number; kmH: number };
const xOf = (g: Geo, t: number) => g.padL + (t / g.maxT) * (g.w - g.padL - 14);
const stepPath = (curve: KMPoint[], g: Geo, end: number) => {
  let d = '';
  curve.forEach((p, i) => { const x = xOf(g, p.t).toFixed(1), y = (g.kmTop + (1 - p.S) * g.kmH).toFixed(1); d += i ? `H${x}V${y}` : `M${x} ${y}`; });
  return `${d}H${xOf(g, end).toFixed(1)}`;
};

const Marks = memo(function Marks({ rows, k, g, km }: { rows: KMCohortRow[]; k: number; g: Geo; km: { hi: KMPoint[]; lo: KMPoint[] } }) {
  const last = (r: KMCohortRow[]) => Math.max(...r.map(days));
  return (
    <>
      {rows.map((r, i) => {
        const m = Math.min(3, g.rowH * 0.6), y = g.top + i * g.rowH + g.rowH / 2 + (i >= k ? 14 : 0), c = i < k ? HIGH : LOW, x = xOf(g, days(r));
        return (
          <g key={r.i}>
            <line x1={g.padL} x2={x} y1={y} y2={y} stroke={c} strokeWidth={Math.min(2, g.rowH * 0.45)} opacity=".55" />
            {r.c.event === 1 ? <circle cx={x} cy={y} r={m} fill={c} /> : <path d={`M${x - m} ${y - m}l${m * 1.7} ${m}l${-m * 1.7} ${m}`} fill="none" stroke={c} strokeWidth="1.5" />}
          </g>
        );
      })}
      <path d={stepPath(km.lo, g, last(rows.slice(k)))} fill="none" stroke={LOW} strokeWidth="2.5" />
      <path d={stepPath(km.hi, g, last(rows.slice(0, k)))} fill="none" stroke={HIGH} strokeWidth="2.5" />
    </>
  );
});

/** Play real follow-ups through time and move the cutoff. Lifelines and curves share one time axis. */
export function CohortPlayer({ r }: { r: KMFigureData }) {
  const clip = useId();
  const calm = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null);
  const [w, setW] = useState(900);
  const rows = useMemo(() => [...r.cohort].sort((a, b) => b.x - a.x), [r]);
  const splits = useMemo(() => allSplits(rows), [rows]);
  const maxT = useMemo(() => Math.max(...rows.map(days)), [rows]);
  const home = useMemo(() => Math.max(0, splits.findIndex(s => s.k === r.highN)), [splits, r]);
  const [si, setSi] = useState(home);
  const [t, setT] = useState(maxT);
  const [playing, setPlaying] = useState(false);
  const dragging = useRef(false);
  const { k, p } = splits[si];
  const km = useMemo(() => {
    const f = (g: KMCohortRow[]) => kaplanMeier(g.map(days), g.map(x => x.c.event));
    return { hi: f(rows.slice(0, k)), lo: f(rows.slice(k)) };
  }, [rows, k]);

  useEffect(() => {
    const el = wrap.current; if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => { if (e.contentRect.width > 0) setW(Math.round(e.contentRect.width)); });
    ro.observe(el); return () => ro.disconnect();
  }, []);
  // Play once by itself the first time it is properly on screen.
  useEffect(() => {
    const el = svg.current; if (!el || calm) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setT(0); setPlaying(true); } }, { threshold: 0.45 });
    io.observe(el); return () => io.disconnect();
  }, [calm]);
  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => { const dt = now - last; last = now; setT(v => Math.min(maxT, v + (dt / PLAY_MS) * maxT)); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [playing, maxT]);
  useEffect(() => { if (playing && t >= maxT) setPlaying(false); }, [playing, t, maxT]);

  const g = useMemo<Geo>(() => { const rowH = Math.min(w < 560 ? 5 : 6, (rows.length > 200 ? 620 : 440) / rows.length); const top = 8; return { w, padL: w < 560 ? 34 : 46, maxT, rowH, top, kmTop: top + rows.length * rowH + 44, kmH: w < 560 ? 150 : 210 }; }, [w, maxT, rows.length]);
  const H = g.kmTop + g.kmH + 26, cutY = g.top + k * g.rowH + 7, headX = xOf(g, t);
  const nearest = useCallback((want: number) => splits.reduce((b, s, i) => (Math.abs(s.k - want) < Math.abs(splits[b].k - want) ? i : b), 0), [splits]);
  const dragCut = (e: PointerEvent) => { if (!dragging.current) return; const b = svg.current!.getBoundingClientRect(); setSi(nearest(Math.round((e.clientY - b.top - g.top - 7) / g.rowH))); };
  const died = (a: KMCohortRow[]) => a.filter(x => x.c.event === 1 && days(x) <= t).length;
  const best = splits.reduce((a, b) => (b.p < a.p ? b : a)), under = splits.filter(s => s.p < 0.05).length;
  const pText = p < 0.001 ? '<0.001' : p.toFixed(3);
  const logY = (v: number) => 6 + (Math.log10(Math.max(v, 0.005)) / Math.log10(0.005)) * 58;

  return (
    <div className="rounded-[32px] bg-[#1E1C1B] p-4 text-[#F6F2EE] shadow-[var(--rd-shadow-lg)] sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="flex items-center gap-4">
          <button type="button" aria-label={playing ? 'Pause' : 'Play follow-up'} onClick={() => { if (!playing && t >= maxT) setT(0); setPlaying(v => !v); }}
            className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[var(--rd-lime)] text-[#1E1C1B] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            {playing ? <Pause size={24} fill="currentColor" aria-hidden="true" /> : <Play size={24} fill="currentColor" className="ml-1" aria-hidden="true" />}
          </button>
          <div><p className="text-[13px] text-white/70">Day</p><p className="rd-dot text-[44px] sm:text-[60px]">{String(Math.round(t)).padStart(4, '0')}</p></div>
        </div>
        <dl className="flex gap-5 sm:gap-12">
          {([['High APOC1', HIGH, rows.slice(0, k), km.hi], ['Low APOC1', LOW, rows.slice(k), km.lo]] as const).map(([name, c, grp, curve]) => (
            <div key={name}>
              <dt className="text-[13px]" style={{ color: c }}>{name}</dt>
              <dd className="rd-dot text-[30px] sm:text-[40px]">{Math.round(survivalAt(curve, t) * 100)}%</dd>
              <dd className="mt-1 text-[12.5px] text-white/70">{died(grp)} of {grp.length} died<br />{grp.filter(x => days(x) >= t).length} still followed</dd>
            </div>
          ))}
          <div>
            <dt className="text-[13px] text-white/70">p value</dt>
            <dd className={`rd-dot text-[30px] sm:text-[40px] ${p < 0.05 ? 'text-[#E27BB8]' : ''}`}>{pText}</dd>
            <dd className="mt-1 text-[12.5px] text-white/70">at this cutoff</dd>
          </div>
        </dl>
      </div>

      <div ref={wrap} className="mt-6">
        <svg ref={svg} width={w} height={H} viewBox={`0 0 ${w} ${H}`} className="block w-full" role="img"
          aria-label={`Follow-up of ${rows.length} patients as lines, with survival curves for ${k} high and ${rows.length - k} low APOC1 patients below.`}>
          <defs><clipPath id={clip}><rect x="0" y="0" width={headX + 4} height={H} /></clipPath></defs>
          {[0, 0.5, 1].map(v => <g key={v}><line x1={g.padL} x2={w - 14} y1={g.kmTop + (1 - v) * g.kmH} y2={g.kmTop + (1 - v) * g.kmH} stroke="#fff" opacity=".12" /><text x={g.padL - 8} y={g.kmTop + (1 - v) * g.kmH + 4} textAnchor="end" fontSize="11.5" fill="#fff" opacity=".7">{v * 100}%</text></g>)}
          {Array.from({ length: Math.floor(maxT / 365.25) + 1 }, (_, y) => <text key={y} x={xOf(g, y * 365.25)} y={H - 6} textAnchor={y ? 'middle' : 'start'} fontSize="11.5" fill="#fff" opacity=".7">{y ? `${y} yr` : 'Start'}</text>)}
          <g clipPath={`url(#${clip})`}><Marks rows={rows} k={k} g={g} km={km} /></g>
          <line x1={headX} x2={headX} y1="0" y2={g.kmTop + g.kmH} stroke={LIME} strokeWidth="1.5" />
          {/* cutoff handle: drag up or down to move patients between groups */}
          <g className="cursor-ns-resize" style={{ touchAction: 'none' }}
            onPointerDown={e => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={dragCut}
            onPointerUp={() => { dragging.current = false; }} onPointerCancel={() => { dragging.current = false; }}>
            <rect x="0" y={cutY - 22} width={w} height="44" fill="transparent" />
            <line x1="0" x2={w} y1={cutY} y2={cutY} stroke="#fff" strokeDasharray="4 5" opacity=".85" />
            <rect x={w - 118} y={cutY - 14} width="112" height="28" rx="14" fill="#fff" />
            {/* Drawn, not typed: phones turn the arrow character into a blue emoji. */}
            <path d={`M${w - 103} ${cutY - 3}l4 -4l4 4M${w - 103} ${cutY + 3}l4 4l4 -4M${w - 99} ${cutY - 6}v12`} fill="none" stroke="#1E1C1B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <text x={w - 88} y={cutY + 4.5} fontSize="12.5" fontWeight="600" fill="#1E1C1B">Drag cutoff</text>
          </g>
        </svg>
        <input type="range" min={0} max={maxT} step={1} value={Math.round(t)} aria-label="Day of follow-up" onChange={e => { setPlaying(false); setT(+e.target.value); }} className="h-11 w-full cursor-pointer accent-[#DDF247]" />
        <p className="text-[12.5px] text-white/70">One line per patient, highest APOC1 at the top. A dot means they died. An arrow means they were alive when last checked.</p>
      </div>

      <div className="mt-7 grid items-center gap-5 border-t border-white/10 pt-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] sm:gap-10">
        <div aria-live="polite">
          <p className="text-[13px] text-white/70">Log-rank p at this cutoff</p>
          <p className="rd-dot mt-1 text-[44px]" data-testid="cohort-p">{pText}</p>
          <p className="mt-2 text-[14.5px] leading-relaxed text-white/85">
            {p < 0.05 ? 'This looks like a result, but you got here by trying cutoffs until one worked. That is how false findings happen.'
              : si === home ? `No clear difference. This is the median split, ${k} against ${rows.length - k}, and it is the one used everywhere else on this site.`
              : 'No clear difference at this cutoff either.'}
          </p>
          {si !== home && <button type="button" onClick={() => setSi(home)} className="mt-3 min-h-[44px] rounded-full bg-white/15 px-5 text-[14px] font-medium hover:bg-white/20">Back to the median</button>}
        </div>
        <div>
          <label htmlFor={`${clip}-cut`} className="text-[13px] text-white/70">All {splits.length} possible cutoffs. {under === 0 ? 'None' : under} of them {under === 1 ? 'gets' : 'get'} under 0.05. Lowest is {best.p.toFixed(3)}.</label>
          <svg viewBox={`0 0 ${splits.length * 10} 70`} preserveAspectRatio="none" className="mt-3 block h-[84px] w-full" aria-hidden="true">
            {splits.map((s, i) => <rect key={s.k} x={i * 10 + 1.5} y={70 - logY(s.p)} width="7" height={logY(s.p)} rx="1.5" fill={i === si ? LIME : s.p < 0.05 ? '#E27BB8' : '#fff'} opacity={i === si || s.p < 0.05 ? 1 : 0.28} />)}
            <line x1="0" x2={splits.length * 10} y1={70 - logY(0.05)} y2={70 - logY(0.05)} stroke="#fff" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" opacity=".8" />
          </svg>
          <input id={`${clip}-cut`} type="range" min={0} max={splits.length - 1} value={si} aria-label="Cutoff between high and low APOC1" aria-valuetext={`${k} high, ${rows.length - k} low, p ${pText}`} onChange={e => setSi(+e.target.value)} className="h-11 w-full cursor-pointer accent-[#DDF247]" />
          <p className="text-[12.5px] text-white/70">Taller bar, lower p. The dashed line is 0.05.</p>
        </div>
      </div>
    </div>
  );
}
