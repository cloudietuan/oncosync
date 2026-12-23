import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { KMCohortRow } from '@/lib/kmAnalysis';

const HIGH = '#3F51C8', LOW = '#C2643A';
const mo = (d: number) => `${Math.round(d / 30.44)} mo`;

/**
 * Every patient as one stalk, sorted by gene level (low left, high right).
 * Stalk height = follow-up time. Filled head = died, ring = alive at last check.
 * Hover, drag, tap or use the arrow keys to read one patient. Real data, so solid styling.
 */
export function PatientStrip({ cohort, threshold, gene = 'APOC1', className = '' }: { cohort: KMCohortRow[]; threshold: number; gene?: string; className?: string }) {
  const reduce = useReducedMotion();
  const rows = useMemo(() => [...cohort].sort((a, b) => a.x - b.x), [cohort]);
  const [sel, setSel] = useState<number | null>(null);
  const box = useRef<SVGSVGElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  useEffect(() => {
    const el = wrap.current; if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => { const v = Math.round(e.contentRect.width); if (v > 0) setW(v); });
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const n = rows.length;
  if (!n) return null;
  const W = w, H = 120, top = 10, base = H - 14;
  const maxT = Math.max(...rows.map(r => r.c.time_to_event_days ?? 0)) || 1;
  const step = W / n;
  const cut = rows.findIndex(r => r.x >= threshold);
  const cutX = (cut < 0 ? n : cut) * step;
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const r = box.current?.getBoundingClientRect(); if (!r) return;
    setSel(Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * n))));
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setSel(s => Math.min(n - 1, Math.max(0, (s ?? (e.key === 'ArrowRight' ? -1 : n)) + (e.key === 'ArrowRight' ? 1 : -1))));
    } else if (e.key === 'Escape') setSel(null);
  };
  const cur = sel != null ? rows[sel] : null;
  const curHigh = cur ? cur.x >= threshold : false;
  const deaths = (g: KMCohortRow[]) => g.filter(r => r.c.event === 1).length;
  const lowRows = rows.slice(0, cut < 0 ? n : cut), highRows = rows.slice(cut < 0 ? n : cut);

  return (
    <div className={className}>
      <div ref={wrap} tabIndex={0} onKeyDown={key} onBlur={() => setSel(null)} role="group"
        aria-label={`${n} patients sorted by ${gene} level. Use left and right arrow keys to read each one.`}
        className="rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--rd-s1)] focus-visible:ring-offset-2">
        <svg ref={box} viewBox={`0 0 ${W} ${H}`} className="block w-full h-[120px] touch-pan-y cursor-crosshair"
          onPointerMove={pick} onPointerDown={pick} onPointerLeave={e => e.pointerType === 'mouse' && setSel(null)} aria-hidden="true">
          <line x1="0" x2={W} y1={base} y2={base} stroke="rgba(30,28,27,.15)" />
          <rect x={cutX} y="0" width={W - cutX} height={H} fill="rgba(63,81,200,.05)" />
          {rows.map((r, k) => {
            const x = (k + 0.5) * step, t = r.c.time_to_event_days ?? 0;
            const y = base - (t / maxT) * (base - top);
            const hi = r.x >= threshold, col = hi ? HIGH : LOW, on = sel === k, died = r.c.event === 1;
            return (
              <g key={r.i} style={reduce ? undefined : { animation: `rdGrow .6s var(--rd-ease) ${k * 12}ms both`, transformBox: 'fill-box', transformOrigin: '50% 100%' }}>
                <g opacity={sel == null || on ? 1 : 0.4}>
                <line x1={x} x2={x} y1={base} y2={y} stroke={col} strokeOpacity={on ? 0.9 : 0.35} strokeWidth={on ? 2 : 1.25} vectorEffect="non-scaling-stroke" />
                <circle className="rd-pt" data-on={on} cx={x} cy={y} r={Math.min(3.6, step * 0.38)} fill={died ? col : '#fff'} stroke={col} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                </g>
              </g>
            );
          })}
          <line x1={cutX} x2={cutX} y1="2" y2={H - 2} stroke="#1E1C1B" strokeDasharray="4 4" strokeOpacity=".6" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
        <span className="order-1">← lower {gene}</span>
        <span className="order-3 sm:order-2 inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-foreground/70" />died</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border-[1.5px] border-foreground/70" />alive at last check</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-0 border-l border-dashed border-foreground/70" />cutoff</span>
        </span>
        <span className="order-2 sm:order-3">higher {gene} →</span>
      </div>
      <p aria-live="polite" className="mt-2 min-h-[44px] rounded-2xl bg-white/70 px-4 py-2.5 text-[13px] leading-snug">
        {cur ? (
          <>
            <strong className="font-semibold" style={{ color: curHigh ? HIGH : LOW }}>{curHigh ? 'High' : 'Low'} group</strong>
            {` · ${gene} ${cur.x.toFixed(2)} · ${cur.c.event === 1 ? 'died' : 'alive at last check'} after ${cur.c.time_to_event_days} days (${mo(cur.c.time_to_event_days ?? 0)})`}
          </>
        ) : (
          <span className="text-muted-foreground">
            Low group: {deaths(lowRows)} of {lowRows.length} died. High group: {deaths(highRows)} of {highRows.length} died. Hover or tap a stalk to read one patient.
          </span>
        )}
      </p>
    </div>
  );
}
