import { isGeo } from '@/data/gse62452';
import { useMemo, useState, useDeferredValue, useId, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Label } from 'recharts';
import { RotateCcw, Shuffle } from 'lucide-react';
import AlertBox from './AlertBox';
import DataBadge from './DataBadge';
import ChartFigure from './ChartFigure';
import InfoTooltip from './InfoTooltip';
import ReproducePanel from './ReproducePanel';
import ProvenanceLabel from './ProvenanceLabel';
import { DEFAULT_SIM_CONFIG, simFromParams, simToParams, syncUrl, buildShareUrl, isDefaultSim } from '@/lib/figureConfig';
import { DATASETS } from '@/data/provenance';
import { runVaccineBootstrap, type SimParams, type SimPatient } from '@/lib/simulation';
import { useIsMobile } from '@/hooks/use-mobile';
import type { ExpressionData, ClinicalRecord } from '@/data/gse62452';

interface SimulationProps {
  expr: ExpressionData | null;
  clin: ClinicalRecord[] | null;
}

const AXIS = '#5B6B7F';

interface SliderProps {
  id: string;
  label: string;
  help: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}

const ParamSlider = ({ id, label, help, value, min, max, step, format, onChange }: SliderProps) => (
  <div>
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={id} className="vax-label mb-0 flex items-center gap-1">
        {label} <InfoTooltip term={label} definition={help} />
      </label>
      <output htmlFor={id} className="text-[13px] font-semibold tabular-nums text-foreground">{format(value)}</output>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={e => onChange(parseFloat(e.target.value))}
      aria-valuetext={format(value)}
      className="vax-range mt-2"
    />
  </div>
);

const Simulation = ({ expr, clin }: SimulationProps) => {
  const uid = useId();
  const isMobile = useIsMobile();
  const [params, setParams] = useState<SimParams>(() =>
    simFromParams(new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '')),
  );
  useEffect(() => { syncUrl(4, simToParams(params)); }, [params]);
  const deferred = useDeferredValue(params);
  const set = <K extends keyof SimParams>(k: K, v: SimParams[K]) => setParams(p => ({ ...p, [k]: v }));

  const cohort = useMemo<SimPatient[]>(() => {
    if (!expr || !clin) return [];
    const gi = expr.genes.findIndex(g => g.toUpperCase() === 'APOC1');
    if (gi < 0) return [];
    const byId = new Map(clin.map(c => [c.sample_id, c]));
    return expr.samples
      .map((s, i) => ({ c: byId.get(s), x: expr.values[gi][i] }))
      .filter(d => d.c && d.c.time_to_event_days != null)
      .map(d => ({ time: d.c!.time_to_event_days as number, event: d.c!.event, apoc1: d.x }));
  }, [expr, clin]);

  const results = useMemo(() => (cohort.length >= 4 ? runVaccineBootstrap(cohort, deferred) : null), [cohort, deferred]);
  const stale = deferred !== params;

  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const days = (v: number) => (Number.isFinite(v) ? `${Math.round(v)} d` : '—');

  const summary = results
    ? `Distribution of the simulated change in Kaplan-Meier median survival across ${results.deltas.length} bootstrap resamples of ${results.n} patients, assuming responders have hazard ratio ${params.hazardRatio.toFixed(2)}. ` +
      `Mean change ${days(results.mean)}; 95% percentile interval ${days(results.ci[0])} to ${days(results.ci[1])}. These numbers follow from the assumptions, not from any trial.`
    : 'No simulation available.';

  return (
    <div className="space-y-6">
      <AlertBox
        variant="warning"
        title="Hypothetical model, not a prediction"
        description="No Qβ–APOC1 vaccine effect has been measured. The hazard ratio and response rates below are your assumptions. Resampling only shows how much an assumed effect would vary across cohorts of this size."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        <section className="vax-card space-y-5" aria-labelledby={`${uid}-params`}>
          <div className="flex items-center justify-between gap-2">
            <h2 id={`${uid}-params`} className="font-semibold text-sm">Assumptions</h2>
            <DataBadge kind="hypothetical" />
          </div>
          <ParamSlider id={`${uid}-hr`} label="Responder hazard ratio" value={params.hazardRatio} min={0.3} max={1} step={0.05}
            help="Assumed multiplicative effect on the hazard of death for patients who respond. 1.0 = no effect; 0.7 = 30% lower hazard."
            format={v => v.toFixed(2)} onChange={v => set('hazardRatio', v)} />
          <ParamSlider id={`${uid}-ph`} label="Response rate, APOC1-high" value={params.pHigh} min={0} max={1} step={0.05}
            help="Assumed probability that a patient with APOC1 at or above the cutoff responds."
            format={pct} onChange={v => set('pHigh', v)} />
          <ParamSlider id={`${uid}-pl`} label="Response rate, APOC1-low" value={params.pLow} min={0} max={1} step={0.05}
            help="Assumed probability that a patient below the cutoff responds."
            format={pct} onChange={v => set('pLow', v)} />
          <ParamSlider id={`${uid}-cut`} label="APOC1 cutoff percentile" value={params.cutoffPercentile} min={0.1} max={0.9} step={0.05}
            help="Percentile of APOC1 expression in the cohort that defines 'high'."
            format={v => `${Math.round(v * 100)}th${results ? ` (${results.cutoff.toFixed(2)})` : ''}`} onChange={v => set('cutoffPercentile', v)} />
          <div>
            <label htmlFor={`${uid}-reps`} className="vax-label">Bootstrap replicates</label>
            <select id={`${uid}-reps`} className="vax-input min-h-[44px]" value={params.replicates} onChange={e => set('replicates', parseInt(e.target.value))}>
              {[200, 500, 1000, 2000, 5000].map(n => <option key={n} value={n}>{n.toLocaleString()}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-seed`} className="vax-label">Random seed</label>
            <div className="flex gap-2">
              <input id={`${uid}-seed`} type="number" inputMode="numeric" className="vax-input min-h-[44px]" value={params.seed}
                onChange={e => set('seed', parseInt(e.target.value) || 0)} />
              <button type="button" className="vax-btn-secondary min-h-[44px] min-w-[44px] px-3" onClick={() => set('seed', Math.floor(Math.random() * 1e9))} aria-label="New random seed">
                <Shuffle size={16} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">Same seed and settings always reproduce the same result.</p>
          </div>
          <button type="button" className="vax-btn-ghost w-full min-h-[44px]" onClick={() => setParams(DEFAULT_SIM_CONFIG)}>
            <RotateCcw size={14} aria-hidden="true" /> Reset to defaults
          </button>
        </section>

        <div className="lg:col-span-2 space-y-4 min-w-0">
          {results ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" aria-live="polite" aria-describedby={`${uid}-prov`}>
                {[
                  { label: 'Mean Δ median OS', value: days(results.mean) },
                  { label: '95% interval', value: `${Math.round(results.ci[0])} to ${Math.round(results.ci[1])} d` },
                  { label: 'Observed median', value: results.controlMedian != null ? `${results.controlMedian} d` : 'NR' },
                  { label: 'Avg responders', value: `${results.meanResponders.toFixed(1)} / ${results.n}` },
                ].map(s => (
                  <div key={s.label} className="vax-card-compact text-center">
                    <div className="text-lg font-semibold tabular-nums text-foreground">{s.value}</div>
                    <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mt-1">{s.label}</div>
                  </div>
                ))}
              </div>
              <div id={`${uid}-prov`}><ProvenanceLabel dataset={[isGeo(expr,clin) ? 'gse62452' : 'user', 'hypothetical']} className="-mt-1" /></div>
              <ChartFigure
                title="Bootstrap distribution of Δ median survival"
                summary={summary}
                provenance={[isGeo(expr,clin) ? 'gse62452' : 'user', 'hypothetical']}
                actions={<span className={`text-[11px] text-muted-foreground transition-opacity ${stale ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true">Updating…</span>}
              >
                <ResponsiveContainer width="100%" height={isMobile ? 260 : 340}>
                  <BarChart data={results.histogram} margin={{ top: 22, right: 16, bottom: 30, left: 0 }} barCategoryGap={1}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,12%,86%)" vertical={false} />
                    <XAxis dataKey="mid" type="number" domain={['dataMin', 'dataMax']} tickFormatter={v => Math.round(v).toString()} tick={{ fontSize: 11, fill: AXIS }} stroke={AXIS}
                      label={{ value: 'Δ median overall survival (days)', position: 'insideBottom', offset: -15, style: { fontSize: 11, fill: AXIS } }} />
                    <YAxis tick={{ fontSize: 11, fill: AXIS }} stroke={AXIS} width={40} allowDecimals={false} />
                    <Tooltip
                      cursor={{ fill: 'hsl(var(--primary) / 0.06)' }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const b = payload[0].payload as { lo: number; hi: number; count: number };
                        return (
                          <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg tabular-nums">
                            <p className="font-semibold">{Math.round(b.lo)} to {Math.round(b.hi)} days</p>
                            <p className="text-muted-foreground">{b.count} replicates ({((b.count / results.deltas.length) * 100).toFixed(1)}%)</p>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="count" fill="var(--rd-s1)" radius={[8, 8, 0, 0]} isAnimationActive={false} />
                    <ReferenceLine x={results.ci[0]} stroke={AXIS} strokeDasharray="4 4"><Label value="2.5%" position="top" style={{ fontSize: 10, fill: AXIS }} /></ReferenceLine>
                    <ReferenceLine x={results.ci[1]} stroke={AXIS} strokeDasharray="4 4"><Label value="97.5%" position="top" style={{ fontSize: 10, fill: AXIS }} /></ReferenceLine>
                  </BarChart>
                </ResponsiveContainer>
              </ChartFigure>
              {results.notReachedRate > 0 && (
                <p className="text-[12px] text-muted-foreground">
                  {(results.notReachedRate * 100).toFixed(1)}% of replicates were dropped because a median was not reached.
                </p>
              )}
              <ReproducePanel
                figure="bootstrap simulation figure"
                config={{ figure: 'vlp-bootstrap', ...params, cohort: DATASETS[isGeo(expr,clin) ? 'gse62452' : 'user'].name, release: DATASETS[isGeo(expr,clin) ? 'gse62452' : 'user'].release }}
                shareUrl={buildShareUrl(4, simToParams(params))}
                isDefault={isDefaultSim(params)}
                onReproduce={() => setParams(DEFAULT_SIM_CONFIG)}
              />
              <details className="vax-card-compact text-[13px] leading-relaxed">
                <summary className="cursor-pointer font-semibold min-h-[44px] flex items-center">How this model works</summary>
                <ol className="list-decimal pl-5 space-y-1 text-muted-foreground mt-2">
                  <li>Resample {results.n} patients with replacement from the loaded cohort (non-parametric bootstrap).</li>
                  <li>Each resampled patient is a hypothetical responder with the probability set for their APOC1 group.</li>
                  <li>Under proportional hazards with a constant (exponential) baseline hazard, scaling the hazard by HR scales survival time by 1/HR, so a responder's time becomes time ÷ HR. Event status is unchanged.</li>
                  <li>Compare the Kaplan-Meier median of the modified cohort with the unmodified resample; repeat {params.replicates.toLocaleString()} times.</li>
                  <li>Report the mean and 2.5th / 97.5th percentiles (percentile bootstrap interval).</li>
                </ol>
                <p className="mt-2 text-muted-foreground">
                  Limitations: the exponential-baseline time-scaling is a simplification; response is assumed independent of prognosis; there is no control arm, toxicity or dropout; and with ~{results.n} patients the observed median itself is uncertain.
                </p>
              </details>
            </>
          ) : (
            <AlertBox variant="info" title="No cohort available" description="Load expression and clinical data containing APOC1 and survival times to run the model." />
          )}
        </div>
      </div>
    </div>
  );
};

export default Simulation;
