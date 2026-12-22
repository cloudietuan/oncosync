import {
  ComposedChart, Line, Area, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Label,
} from 'recharts';
import type { ReactNode } from 'react';
import ChartFigure from './ChartFigure';
import type { KMFigureData } from '@/lib/kmAnalysis';
import type { KMPoint } from '@/lib/statistics';
import type { DatasetKey } from '@/data/provenance';
import { formatP, formatPInline } from '@/lib/format';

export const KM_HIGH_COLOR = '#3F51C8';
export const KM_LOW_COLOR = '#C2643A';
const AXIS = '#6B6460';
const GRID = 'rgba(30,28,27,0.08)';

const fmtDays = (d: number | null) => (d == null ? 'not reached' : `${Math.round(d)} d`);
const fmtNum = (v: number, digits = 2) => (Number.isFinite(v) ? v.toFixed(digits) : '—');

const Cross = ({ cx, cy, color }: { cx?: number; cy?: number; color: string }) =>
  cx == null || cy == null ? null : <path d={`M${cx - 4},${cy} h8 M${cx},${cy - 5} v10`} stroke={color} strokeWidth={1.75} />;

interface KMFigureProps {
  data: KMFigureData;
  showCI: boolean;
  title: ReactNode;
  provenance: DatasetKey | DatasetKey[];
  actions?: ReactNode;
  height?: number;
  /** Hide the number-at-risk table (never hidden in the main analysis view). */
  hideRiskTable?: boolean;
}

/** Kaplan-Meier figure: step curves, 95% CI bands, censor marks, legend, stats and number-at-risk table. */
const KMFigure = ({ data: r, showCI, title, provenance, actions, height = 380, hideRiskTable = false }: KMFigureProps) => {
  const summary =
    `Kaplan-Meier overall survival for ${r.n} patients split at ${r.gene} = ${r.threshold.toFixed(2)}. ` +
    `High group (n=${r.highN}) median ${fmtDays(r.medianHigh)}; low group (n=${r.lowN}) median ${fmtDays(r.medianLow)}. ` +
    `Log-rank chi-square ${r.logRank.chi2.toFixed(2)}, ${formatPInline(r.logRank.p)}. ` +
    `${r.events} deaths, ${r.censored} censored${r.excluded ? `, ${r.excluded} excluded for missing follow-up` : ''}.`;

  const KMTooltip = ({ active, label }: { active?: boolean; label?: number }) => {
    if (!active || label == null) return null;
    const row = (name: string, curve: KMPoint[], color: string) => {
      let p = curve[0];
      for (const c of curve) { if (c.t <= label) p = c; else break; }
      return (
        <p className="tabular-nums" style={{ color }}>
          {name}: <span className="font-semibold">{(p.S * 100).toFixed(1)}%</span>
          <span className="text-muted-foreground"> (95% CI {(p.lower * 100).toFixed(0)}–{(p.upper * 100).toFixed(0)}%)</span>
        </p>
      );
    };
    return (
      <div className="rounded-xl border border-border bg-card px-3 py-2.5 text-[13px] space-y-0.5" style={{ boxShadow: 'var(--rd-shadow-md)' }}>
        <p className="font-semibold text-foreground">Day {Math.round(label)}</p>
        {row(`High ${r.gene}`, r.kmHigh, KM_HIGH_COLOR)}
        {row(`Low ${r.gene}`, r.kmLow, KM_LOW_COLOR)}
      </div>
    );
  };

  return (
    <ChartFigure title={title} summary={summary} actions={actions} provenance={provenance}>
      <div className="flex flex-wrap gap-2 mb-3 text-xs tabular-nums">
        {/* Neutral chip whatever the result: never accent, green or red (Rondesign spec) */}
        <span className="rd-pchip">
          Log-rank χ² = {r.logRank.chi2.toFixed(2)}, {formatPInline(r.logRank.p)}{r.logRank.p >= 0.05 ? ' · not significant' : ''}
        </span>
        <span className="rd-pchip">
          {r.groupConverged
            ? <>HR high vs low = {fmtNum(r.hrGroup)} <span className="text-muted-foreground">(95% CI {fmtNum(r.hrGroupCI[0])}–{fmtNum(r.hrGroupCI[1])}; Wald p {formatP(r.hrGroupP)})</span></>
            : <>HR high vs low: not estimable (groups fully separated)</>}
        </span>
      </div>

      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={r.chart} margin={{ top: 8, right: 12, bottom: 30, left: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="t" type="number" domain={[0, Math.ceil(r.maxT / r.step) * r.step]} ticks={r.riskTimes} tick={{ fontSize: 12, fill: AXIS }} stroke={GRID} tickLine={false}
            label={{ value: 'Time (days)', position: 'insideBottom', offset: -15, style: { fontSize: 11, fill: AXIS } }} />
          <YAxis domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={v => `${Math.round(v * 100)}%`} width={44} tick={{ fontSize: 12, fill: AXIS }} stroke={GRID} tickLine={false} />
          <Tooltip content={<KMTooltip />} />
          <ReferenceLine y={0.5} stroke={AXIS} strokeDasharray="4 4" strokeWidth={1}>
            <Label value="50%" position="insideTopRight" style={{ fontSize: 10, fill: AXIS }} />
          </ReferenceLine>
          {showCI && <Area type="stepAfter" dataKey="highBand" stroke="none" fill={KM_HIGH_COLOR} fillOpacity={0.12} isAnimationActive={false} activeDot={false} />}
          {showCI && <Area type="stepAfter" dataKey="lowBand" stroke="none" fill={KM_LOW_COLOR} fillOpacity={0.12} isAnimationActive={false} activeDot={false} />}
          <Line type="stepAfter" dataKey="high" stroke={KM_HIGH_COLOR} strokeWidth={2.75} dot={false} isAnimationActive={false} />
          <Line type="stepAfter" dataKey="low" stroke={KM_LOW_COLOR} strokeWidth={2} dot={false} isAnimationActive={false} />
          <Scatter data={r.censHigh} dataKey="S" isAnimationActive={false} shape={(p: { cx?: number; cy?: number }) => <Cross {...p} color={KM_HIGH_COLOR} />} />
          <Scatter data={r.censLow} dataKey="S" isAnimationActive={false} shape={(p: { cx?: number; cy?: number }) => <Cross {...p} color={KM_LOW_COLOR} />} />
        </ComposedChart>
      </ResponsiveContainer>

      {/* Explicit legend so line style, bands and censor marks are all explained */}
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-foreground" data-testid="km-legend">
        <li className="flex items-center gap-1.5">
          <svg width="24" height="8" aria-hidden="true"><line x1="0" y1="4" x2="24" y2="4" stroke={KM_HIGH_COLOR} strokeWidth="3" strokeLinecap="round" /></svg>
          High {r.gene} (n={r.highN})
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="24" height="8" aria-hidden="true"><line x1="0" y1="4" x2="24" y2="4" stroke={KM_LOW_COLOR} strokeWidth="2" strokeLinecap="round" /></svg>
          Low {r.gene} (n={r.lowN})
        </li>
        {showCI && (
          <li className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-5 rounded-sm" style={{ background: 'hsl(220 9% 40% / 0.2)' }} aria-hidden="true" />
            95% CI (Greenwood, log-log)
          </li>
        )}
        <li className="flex items-center gap-1.5">
          <svg width="12" height="12" aria-hidden="true"><path d="M2,6 h8 M6,1 v10" stroke={AXIS} strokeWidth="1.75" /></svg>
          Censored ({r.censored === 0 ? 'none in this dataset' : `n=${r.censored}`})
        </li>
      </ul>

      {!hideRiskTable && (
        <div className="mt-4">
          <h4 className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Number at risk</h4>
          <div className="overflow-x-auto -mx-1 px-1" tabIndex={0} role="region" aria-label="Number at risk table, scrollable">
            <table className="tabular-nums rd-mono text-[12px]">
              <caption className="sr-only">Patients still at risk at each time point, by {r.gene} group</caption>
              <thead>
                <tr>
                  <th scope="col">Group</th>
                  {r.riskTimes.map(t => <th key={t} scope="col" className="text-right whitespace-nowrap">Day {t}</th>)}
                </tr>
              </thead>
              <tbody>
                {([['High', r.atRisk.high, KM_HIGH_COLOR], ['Low', r.atRisk.low, KM_LOW_COLOR]] as const).map(([name, vals, color]) => (
                  <tr key={name}>
                    <th scope="row" className="!bg-transparent !normal-case !text-[13px] !tracking-normal font-medium whitespace-nowrap" style={{ color, borderBottom: '1px solid hsl(var(--foreground) / 0.08)' }}>{name}</th>
                    {vals.map((v, i) => <td key={i} className="text-right">{v}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </ChartFigure>
  );
};

export default KMFigure;
