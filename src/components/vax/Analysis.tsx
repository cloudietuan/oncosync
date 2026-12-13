import { useState, useMemo, useDeferredValue, useId } from 'react';
import {
  ComposedChart, Line, Area, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend, BarChart, Bar,
  ResponsiveContainer, Cell, ReferenceLine, Label, ScatterChart, ZAxis,
} from 'recharts';
import { AlertTriangle } from 'lucide-react';
import StatCard from './StatCard';
import FileUpload from './FileUpload';
import AlertBox from './AlertBox';
import InfoTooltip from './InfoTooltip';
import DataBadge from './DataBadge';
import ChartFigure from './ChartFigure';
import { StaggerGrid, StaggerItem, FadeSection } from './MotionWrappers';
import {
  jStat, quantile, kaplanMeier, kmMedian, survivalAt, censorTimes, numberAtRisk, logRankTest,
  coxPH, coxMultivariate, welchTTest, type MultiCoxResult, type KMPoint,
} from '@/lib/statistics';
import { useIsMobile } from '@/hooks/use-mobile';
import type { ExpressionData, ClinicalRecord } from '@/data/gse62452';

interface AnalysisProps {
  expr: ExpressionData | null;
  setExpr: (data: ExpressionData) => void;
  clin: ClinicalRecord[] | null;
  setClin: (data: ClinicalRecord[]) => void;
}

type SplitMethod = 'median' | 'mean' | 'percentile';

const HIGH_COLOR = 'hsl(12, 76%, 41%)';
const LOW_COLOR = 'hsl(200, 75%, 33%)';
const AXIS = 'hsl(220, 9%, 40%)';
const GRID = 'hsl(220, 12%, 86%)';

const fmtP = (p: number) => (!Number.isFinite(p) ? '—' : p < 0.001 ? '< 0.001' : p.toFixed(3));
const fmtDays = (d: number | null) => (d == null ? 'Not reached' : `${Math.round(d)} d`);
const fmtNum = (v: number | null | undefined, digits = 2) => (v == null || !Number.isFinite(v) ? '—' : v.toFixed(digits));

const stageToOrdinal = (s: string | null) => {
  if (!s) return null;
  if (s.includes('IV')) return 4;
  if (s.includes('III')) return 3;
  if (s.includes('II')) return 2;
  return 1;
};

const TABS = [
  { key: 'km', label: 'Kaplan-Meier' },
  { key: 'cox', label: 'Cox Regression' },
  { key: 'volcano', label: 'Differential' },
  { key: 'correlation', label: 'Correlations' },
  { key: 'multivariate', label: 'Multivariable' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

const Analysis = ({ expr, setExpr, clin, setClin }: AnalysisProps) => {
  const isMobile = useIsMobile();
  const uid = useId();
  const [targetGene, setTargetGene] = useState('APOC1');
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('median');
  const [percentile, setPercentile] = useState(50);
  const [showCI, setShowCI] = useState(true);
  const [covariates, setCovariates] = useState({ age: false, sex: false, stage: true });
  const [analysisTab, setAnalysisTab] = useState<TabKey>('km');
  const [userData, setUserData] = useState(false);
  // Keep the slider responsive: heavy recomputation uses the deferred value.
  const deferredPercentile = useDeferredValue(percentile);

  const handleExprUpload = (data: Record<string, string>[]) => {
    const geneCol = Object.keys(data[0]).find(k => ['gene', 'Gene', 'GENE'].includes(k));
    if (!geneCol) return;
    const samples = Object.keys(data[0]).filter(k => k !== geneCol);
    const geneNames = data.map(r => r[geneCol]);
    const values = data.map(r => samples.map(g => parseFloat(r[g]) || 0));
    setExpr({ genes: geneNames, samples, values });
    setUserData(true);
  };

  const handleClinUpload = (data: Record<string, string>[]) => {
    const parsed: ClinicalRecord[] = data.map(r => ({
      sample_id: r.sample_id || r.Sample_ID || r.patient_id,
      time_to_event_days: parseFloat(r.time_to_event_days || r.OS_days || r.survival_days) || null,
      event: parseInt(r.event || r.OS_status || r.status) || 0,
      age: parseFloat(r.age || r.Age) || null,
      sex: r.sex || r.Sex || r.gender || null,
      stage: r.stage || r.Stage || r.tumor_stage || null,
    }));
    setClin(parsed);
    setUserData(true);
  };

  const analysisResults = useMemo(() => {
    if (!expr || !clin) return null;
    const geneIdx = expr.genes.findIndex(g => g.toUpperCase() === targetGene.toUpperCase());
    if (geneIdx === -1) return null;
    const geneExpr = expr.values[geneIdx];

    // Pair expression with clinical records; keep only samples with usable follow-up.
    const clinById = new Map(clin.map(c => [c.sample_id, c]));
    const paired = expr.samples
      .map((s, i) => ({ i, x: geneExpr[i], c: clinById.get(s) }))
      .filter((d): d is { i: number; x: number; c: ClinicalRecord } => !!d.c);
    const cohort = paired.filter(d => d.c.time_to_event_days != null);
    const excluded = paired.length - cohort.length;
    if (cohort.length < 4) return null;

    const xs = cohort.map(d => d.x);
    const threshold =
      splitMethod === 'mean' ? jStat.mean(xs)
      : splitMethod === 'percentile' ? quantile(xs, deferredPercentile / 100)
      : quantile(xs, 0.5);
    const high = cohort.filter(d => d.x >= threshold);
    const low = cohort.filter(d => d.x < threshold);
    const times = (g: typeof cohort) => g.map(d => d.c.time_to_event_days);
    const evts = (g: typeof cohort) => g.map(d => d.c.event);

    const kmHigh = kaplanMeier(times(high), evts(high));
    const kmLow = kaplanMeier(times(low), evts(low));
    const logRank = logRankTest(times(high), evts(high), times(low), evts(low));
    const groupCox = coxPH(times(cohort), evts(cohort), cohort.map(d => (d.x >= threshold ? 1 : 0)));
    // Binary indicator is z-scored inside coxPH; convert back to high-vs-low HR.
    const sdInd = jStat.stdev(cohort.map(d => (d.x >= threshold ? 1 : 0))) || 1;
    const hrGroup = Math.exp(groupCox.beta / sdInd);
    const hrGroupCI: [number, number] = [
      Math.exp((groupCox.beta - 1.96 * groupCox.se) / sdInd),
      Math.exp((groupCox.beta + 1.96 * groupCox.se) / sdInd),
    ];
    const cox = coxPH(times(cohort), evts(cohort), xs);

    const correlations = expr.genes
      .map((g, idx) => ({ g, idx }))
      .filter(({ g }) => g.toUpperCase() !== targetGene.toUpperCase())
      .map(({ g, idx }) => {
        const { r, p } = jStat.pearson(geneExpr, expr.values[idx]);
        return { gene: g, r, p };
      })
      .sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

    // Differential expression, high vs low groups. Values are assumed to be on a
    // log2 scale (as RMA-normalised arrays are), so log2FC = difference of means.
    const highIdx = high.map(d => d.i);
    const lowIdx = low.map(d => d.i);
    const volcanoData = expr.genes
      .map((g, gi) => {
        const vals = expr.values[gi];
        const w = welchTTest(highIdx.map(i => vals[i]), lowIdx.map(i => vals[i]));
        const log2FC = w.meanDiff;
        const p = Number.isFinite(w.p) ? w.p : 1;
        const sig = Math.abs(log2FC) > 0.5 && p < 0.05 ? (log2FC > 0 ? 'up' : 'down') : 'ns';
        return { gene: g, log2FC, negLog10P: -Math.log10(Math.max(p, 1e-12)), p, sig, isTarget: gi === geneIdx };
      });

    let multiResults: Record<string, MultiCoxResult> | null = null;
    if (Object.values(covariates).some(v => v)) {
      const covData: Record<string, (number | null)[]> = {};
      covData[targetGene] = xs;
      if (covariates.stage) covData['Stage (ordinal)'] = cohort.map(d => stageToOrdinal(d.c.stage));
      if (covariates.age) covData['Age (years)'] = cohort.map(d => d.c.age);
      if (covariates.sex) covData['Sex (male = 1)'] = cohort.map(d => {
        const s = d.c.sex?.toLowerCase();
        return s === 'm' || s === 'male' ? 1 : s ? 0 : null;
      });
      multiResults = coxMultivariate(times(cohort), evts(cohort), covData, [targetGene]);
    }

    // Chart data on a common time grid.
    const grid = Array.from(new Set([0, ...kmHigh.map(p => p.t), ...kmLow.map(p => p.t), ...censorTimes(times(cohort), evts(cohort))])).sort((a, b) => a - b);
    const at = (curve: KMPoint[], t: number) => {
      let pt = curve[0];
      for (const p of curve) { if (p.t <= t) pt = p; else break; }
      return pt;
    };
    const kmData = grid.map(t => {
      const h = at(kmHigh, t);
      const l = at(kmLow, t);
      return { t, high: h.S, low: l.S, highBand: [h.lower, h.upper], lowBand: [l.lower, l.upper] };
    });
    const censHigh = censorTimes(times(high), evts(high)).map(t => ({ t, S: survivalAt(kmHigh, t) }));
    const censLow = censorTimes(times(low), evts(low)).map(t => ({ t, S: survivalAt(kmLow, t) }));
    const maxT = Math.max(...cohort.map(d => d.c.time_to_event_days as number));
    const step = maxT > 1200 ? 250 : maxT > 600 ? 100 : 50;
    const riskTimes = Array.from({ length: Math.floor(maxT / step) + 1 }, (_, i) => i * step);
    const atRisk = {
      high: numberAtRisk(times(high), riskTimes),
      low: numberAtRisk(times(low), riskTimes),
    };

    return {
      kmData, censHigh, censLow, kmHigh, kmLow, logRank, cox, hrGroup, hrGroupCI, hrGroupP: groupCox.p, groupConverged: groupCox.converged, correlations, volcanoData,
      highN: high.length, lowN: low.length, threshold, n: cohort.length, excluded,
      events: cohort.filter(d => d.c.event === 1).length,
      medianHigh: kmMedian(kmHigh), medianLow: kmMedian(kmLow),
      multiResults, riskTimes, atRisk, maxT, step,
      range: [Math.min(...xs), Math.max(...xs)] as [number, number],
    };
  }, [expr, clin, targetGene, splitMethod, deferredPercentile, covariates]);

  const hasAnyCovariates = Object.values(covariates).some(v => v);
  const visibleTabs = TABS.filter(t => t.key !== 'multivariate' || hasAnyCovariates);
  const r = analysisResults;
  const kmSummary = r
    ? `Kaplan-Meier overall survival for ${r.n} patients split at ${targetGene} = ${r.threshold.toFixed(2)}. ` +
      `High group (n=${r.highN}) median ${fmtDays(r.medianHigh)}; low group (n=${r.lowN}) median ${fmtDays(r.medianLow)}. ` +
      `Log-rank chi-square ${r.logRank.chi2.toFixed(2)}, p ${fmtP(r.logRank.p)}.`
    : '';

  const KMTooltip = ({ active, label }: { active?: boolean; label?: number }) => {
    if (!active || label == null || !r) return null;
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
      <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg space-y-0.5">
        <p className="font-semibold text-foreground">Day {Math.round(label)}</p>
        {row(`High ${targetGene}`, r.kmHigh, HIGH_COLOR)}
        {row(`Low ${targetGene}`, r.kmLow, LOW_COLOR)}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <AlertBox
        variant={userData ? 'success' : 'info'}
        title={userData ? 'Using your uploaded data' : 'Bundled GSE62452-derived subset loaded'}
        description={
          userData
            ? 'Analyses below use the files you uploaded in this browser session.'
            : `${expr?.genes?.length || 0} genes × ${expr?.samples?.length || 0} samples bundled with the app as an illustrative subset associated with GEO GSE62452 (full series: 130 arrays). Provenance of this subset is not documented in the repository; see Methods & Sources before citing any number.`
        }
      />

      <section aria-labelledby={`${uid}-controls`} className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <h2 id={`${uid}-controls`} className="sr-only">Analysis settings</h2>
        <div className="vax-card-compact lg:col-span-3 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor={`${uid}-gene`} className="vax-label flex items-center gap-1">
                Target gene <InfoTooltip term="Target gene" definition="The gene whose expression stratifies patients into high and low groups." />
              </label>
              <select id={`${uid}-gene`} className="vax-input" value={targetGene} onChange={e => setTargetGene(e.target.value)}>
                {expr?.genes?.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <fieldset>
              <legend className="vax-label flex items-center gap-1">
                Cutoff <InfoTooltip term="Cutoff" definition="Patients with expression at or above the cutoff are 'high'. The median is the conventional, pre-specified choice." />
              </legend>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-background/60 p-1" role="radiogroup" aria-label="Cutoff method">
                {(['median', 'mean', 'percentile'] as const).map(m => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={splitMethod === m}
                    onClick={() => setSplitMethod(m)}
                    className={`min-h-[40px] rounded-md text-[13px] font-medium capitalize ${splitMethod === m ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    {m === 'percentile' ? 'Custom' : m}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={`${uid}-pct`} className="vax-label mb-0">
                Custom cutoff percentile
              </label>
              <output htmlFor={`${uid}-pct`} className="text-[13px] font-semibold tabular-nums text-foreground">
                {splitMethod === 'percentile' ? `${percentile}th` : splitMethod} {r ? `· ${targetGene} ≥ ${r.threshold.toFixed(2)}` : ''}
              </output>
            </div>
            <input
              id={`${uid}-pct`}
              type="range"
              min={10}
              max={90}
              step={1}
              value={percentile}
              onChange={e => { setPercentile(parseInt(e.target.value)); setSplitMethod('percentile'); }}
              className="vax-range mt-2"
              aria-valuetext={`${percentile}th percentile`}
            />
            <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
              <span>10th</span><span>50th</span><span>90th</span>
            </div>
            {splitMethod !== 'median' && (
              <p className="mt-2 flex gap-1.5 text-[12px] leading-relaxed text-amber-800 dark:text-amber-300">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                Exploring cutoffs is useful for intuition, but choosing the cutoff that gives the smallest p-value inflates false positives. P-values shown are not adjusted for cutpoint selection.
              </p>
            )}
          </div>

          <fieldset>
            <legend className="vax-label flex items-center gap-1">
              Multivariable covariates <InfoTooltip term="Covariates" definition="Clinical variables fitted jointly with the gene in a multivariable Cox model, so each hazard ratio is adjusted for the others." />
            </legend>
            <div className="flex flex-wrap gap-2">
              {(['age', 'sex', 'stage'] as const).map(c => (
                <label key={c} className="flex min-h-[44px] items-center gap-2 rounded-lg bg-background/60 px-3 text-[13px] text-foreground cursor-pointer">
                  <input type="checkbox" checked={covariates[c]} onChange={e => setCovariates({ ...covariates, [c]: e.target.checked })} className="w-4 h-4 accent-[hsl(var(--primary))]" />
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 content-start">
          <FileUpload label="Upload Expression CSV" onLoad={handleExprUpload} hint="Rows = genes (column 'gene'), columns = sample IDs" />
          <FileUpload label="Upload Clinical CSV" onLoad={handleClinUpload} hint="sample_id, time_to_event_days, event (1 = death)" />
        </div>
      </section>

      {!r ? (
        <AlertBox variant="warning" title="Not enough data" description="The selected gene was not found or fewer than 4 samples have matching survival data." />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
            <DataBadge kind={userData ? 'user' : 'geo'} />
            <span>n = {r.n} with follow-up · {r.events} deaths{r.excluded > 0 ? ` · ${r.excluded} excluded (missing survival time)` : ''}</span>
          </div>

          <StaggerGrid className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StaggerItem><StatCard label="High expression" value={r.highN} sub={`${targetGene} ≥ ${r.threshold.toFixed(2)}`} /></StaggerItem>
            <StaggerItem><StatCard label="Low expression" value={r.lowN} sub={`${targetGene} < ${r.threshold.toFixed(2)}`} /></StaggerItem>
            <StaggerItem><StatCard label="Median OS (high)" value={fmtDays(r.medianHigh)} tooltip={{ term: 'Median overall survival', definition: 'Earliest time at which the Kaplan-Meier estimate falls to 50% or below. "Not reached" means it never does in follow-up.' }} /></StaggerItem>
            <StaggerItem><StatCard label="Median OS (low)" value={fmtDays(r.medianLow)} /></StaggerItem>
          </StaggerGrid>

          <div className="vax-tab-bar overflow-x-auto" role="tablist" aria-label="Analysis views">
            {visibleTabs.map(t => (
              <button
                key={t.key}
                role="tab"
                id={`${uid}-tab-${t.key}`}
                aria-selected={analysisTab === t.key}
                aria-controls={`${uid}-panel`}
                onClick={() => setAnalysisTab(t.key)}
                className={`vax-tab-btn whitespace-nowrap ${analysisTab === t.key ? 'active' : ''}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tab-${analysisTab}`}>
          {analysisTab === 'km' && (
            <FadeSection>
              <ChartFigure
                title={<>Kaplan-Meier overall survival by {targetGene} <InfoTooltip term="Kaplan-Meier curve" definition="Non-parametric estimate of the probability of surviving past each time. Steps occur at deaths; tick marks show censored patients. Shaded bands are pointwise 95% confidence intervals." /></>}
                summary={kmSummary}
                actions={
                  <label className="flex min-h-[44px] items-center gap-2 text-[13px] text-muted-foreground cursor-pointer">
                    <input type="checkbox" checked={showCI} onChange={e => setShowCI(e.target.checked)} className="w-4 h-4 accent-[hsl(var(--primary))]" />
                    95% CI bands
                  </label>
                }
              >
                <div className="flex flex-wrap gap-2 mb-3 text-xs tabular-nums">
                  <span className={`px-2 py-1 rounded font-medium ${r.logRank.p < 0.05 ? 'vax-badge-green' : 'bg-background text-foreground'}`}>
                    Log-rank χ² = {r.logRank.chi2.toFixed(2)}, p = {fmtP(r.logRank.p)}
                  </span>
                  <span className="px-2 py-1 rounded bg-background font-medium text-foreground">
                    {r.groupConverged
                      ? <>HR high vs low = {fmtNum(r.hrGroup)} <span className="text-muted-foreground">(95% CI {fmtNum(r.hrGroupCI[0])}–{fmtNum(r.hrGroupCI[1])})</span></>
                      : <>HR high vs low: not estimable (groups fully separated)</>}
                  </span>
                </div>
                <ResponsiveContainer width="100%" height={isMobile ? 300 : 400}>
                  <ComposedChart data={r.kmData} margin={{ top: 5, right: 12, bottom: 30, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                    <XAxis dataKey="t" type="number" domain={[0, Math.ceil(r.maxT / r.step) * r.step]} ticks={r.riskTimes} tick={{ fontSize: 11, fill: AXIS }} stroke={AXIS}
                      label={{ value: 'Time (days)', position: 'insideBottom', offset: -15, style: { fontSize: 11, fill: AXIS } }} />
                    <YAxis domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={v => `${Math.round(v * 100)}%`} width={44} tick={{ fontSize: 11, fill: AXIS }} stroke={AXIS} />
                    <Tooltip content={<KMTooltip />} />
                    <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: 12 }} />
                    <ReferenceLine y={0.5} stroke={AXIS} strokeDasharray="4 4" strokeWidth={1}>
                      <Label value="50%" position="insideTopRight" style={{ fontSize: 10, fill: AXIS }} />
                    </ReferenceLine>
                    {showCI && <Area type="stepAfter" dataKey="highBand" stroke="none" fill={HIGH_COLOR} fillOpacity={0.12} isAnimationActive={false} legendType="none" activeDot={false} />}
                    {showCI && <Area type="stepAfter" dataKey="lowBand" stroke="none" fill={LOW_COLOR} fillOpacity={0.12} isAnimationActive={false} legendType="none" activeDot={false} />}
                    <Line type="stepAfter" dataKey="high" name={`High ${targetGene} (n=${r.highN})`} stroke={HIGH_COLOR} strokeWidth={2.25} dot={false} isAnimationActive={false} />
                    <Line type="stepAfter" dataKey="low" name={`Low ${targetGene} (n=${r.lowN})`} stroke={LOW_COLOR} strokeWidth={2.25} strokeDasharray="6 3" dot={false} isAnimationActive={false} />
                    <Scatter data={r.censHigh} dataKey="S" fill={HIGH_COLOR} legendType="none" isAnimationActive={false}
                      shape={(p: { cx?: number; cy?: number }) => <path d={`M${(p.cx ?? 0) - 4},${p.cy} h8 M${p.cx},${(p.cy ?? 0) - 4} v8`} stroke={HIGH_COLOR} strokeWidth={1.5} />} />
                    <Scatter data={r.censLow} dataKey="S" fill={LOW_COLOR} legendType="none" isAnimationActive={false}
                      shape={(p: { cx?: number; cy?: number }) => <path d={`M${(p.cx ?? 0) - 4},${p.cy} h8 M${p.cx},${(p.cy ?? 0) - 4} v8`} stroke={LOW_COLOR} strokeWidth={1.5} />} />
                  </ComposedChart>
                </ResponsiveContainer>
              </ChartFigure>

              <div className="vax-card mt-4">
                <h3 className="font-semibold text-sm mb-3">Number at risk</h3>
                <div className="overflow-x-auto -mx-1 px-1" tabIndex={0} role="region" aria-label="Number at risk table, scrollable">
                  <table className="tabular-nums">
                    <caption className="sr-only">Patients still at risk at each time point, by {targetGene} group</caption>
                    <thead>
                      <tr>
                        <th scope="col">Group</th>
                        {r.riskTimes.map(t => <th key={t} scope="col" className="text-right whitespace-nowrap">Day {t}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th scope="row" className="!bg-transparent !normal-case !text-[13px] !tracking-normal font-medium whitespace-nowrap" style={{ color: HIGH_COLOR, borderBottom: '1px solid hsl(var(--foreground) / 0.08)' }}>High</th>
                        {r.atRisk.high.map((v, i) => <td key={i} className="text-right">{v}</td>)}
                      </tr>
                      <tr>
                        <th scope="row" className="!bg-transparent !normal-case !text-[13px] !tracking-normal font-medium whitespace-nowrap" style={{ color: LOW_COLOR }}>Low</th>
                        {r.atRisk.low.map((v, i) => <td key={i} className="text-right">{v}</td>)}
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-[12px] text-muted-foreground leading-relaxed">
                  With {r.n} patients and {r.events} deaths, confidence bands are wide and late portions of the curves rest on very few patients. Treat any difference as hypothesis-generating.
                </p>
              </div>
            </FadeSection>
          )}

          {analysisTab === 'cox' && (
            <FadeSection>
              <div className="vax-card">
                <h3 className="font-semibold text-sm mb-1 flex items-center gap-2">
                  Cox proportional hazards — univariate
                  <InfoTooltip term="Cox regression" definition="Models the hazard of death as a function of expression. HR > 1 means higher expression is associated with higher risk. HR here is per one standard deviation of expression." />
                </h3>
                <p className="text-[12px] text-muted-foreground mb-3">Continuous {targetGene} expression, HR per 1 SD increase. Breslow ties, Wald 95% CI and p-value. n = {r.cox.n}, events = {r.cox.events}.</p>
                <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Cox regression results, scrollable">
                  <table className="tabular-nums">
                    <thead><tr><th scope="col">Variable</th><th scope="col">HR (per SD)</th><th scope="col">95% CI</th><th scope="col">p-value</th><th scope="col" className="min-w-[160px]">Direction</th></tr></thead>
                    <tbody>
                      <tr>
                        <td className="font-medium">{targetGene}</td>
                        <td>{r.cox.converged ? fmtNum(r.cox.hr, 3) : 'n.e.'}</td>
                        <td className="whitespace-nowrap">{r.cox.converged ? `${fmtNum(r.cox.ci[0])} – ${fmtNum(r.cox.ci[1])}` : 'n.e.'}</td>
                        <td>{r.cox.converged ? fmtP(r.cox.p) : 'n.e.'}</td>
                        <td className="text-muted-foreground">{r.cox.hr > 1 ? 'Higher expression, higher hazard' : 'Higher expression, lower hazard'}</td>
                      </tr>
                      <tr>
                        <td className="font-medium whitespace-nowrap">{targetGene} high vs low</td>
                        <td>{r.groupConverged ? fmtNum(r.hrGroup, 3) : 'n.e.'}</td>
                        <td className="whitespace-nowrap">{r.groupConverged ? `${fmtNum(r.hrGroupCI[0])} – ${fmtNum(r.hrGroupCI[1])}` : 'n.e.'}</td>
                        <td>{r.groupConverged ? fmtP(r.hrGroupP) : 'n.e.'}</td>
                        <td className="text-muted-foreground">Dichotomised at {r.threshold.toFixed(2)} (Wald p)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                {(!r.cox.converged || !r.groupConverged) && (
                  <div className="mt-4">
                    <AlertBox
                      variant="warning"
                      title="Hazard ratio not estimable (n.e.)"
                      description={`The partial likelihood keeps increasing without a maximum: ${targetGene} ranks the survival times almost perfectly (monotone likelihood / complete separation). The coefficient diverges to infinity, so no finite HR, CI or Wald p-value exists. This is a property of the data, not a software error; with real tumour cohorts it is very unusual and usually signals too few patients or constructed data. Use the log-rank test or Firth-penalised Cox regression instead.`}
                    />
                  </div>
                )}
                <ForestPlot
                  rows={[
                    ...(r.cox.converged ? [{ name: `${targetGene} (per SD)`, hr: r.cox.hr, lo: r.cox.ci[0], hi: r.cox.ci[1], p: r.cox.p }] : []),
                    ...(r.groupConverged ? [{ name: `${targetGene} high vs low`, hr: r.hrGroup, lo: r.hrGroupCI[0], hi: r.hrGroupCI[1], p: r.hrGroupP }] : []),
                  ]}
                />
              </div>
            </FadeSection>
          )}

          {analysisTab === 'volcano' && (
            <FadeSection>
              <ChartFigure
                title={<>Differential expression, high vs low {targetGene} <InfoTooltip term="Volcano plot" definition="Each point is a gene: x is the difference in mean log2 expression (high minus low group), y is −log10 of a Welch t-test p-value. With only 10 genes this is illustrative, and the target gene differs by construction." /></>}
                summary={(() => {
                  const sig = r.volcanoData.filter(d => d.sig !== 'ns' && !d.isTarget);
                  return `${r.volcanoData.length} genes compared with Welch t-tests between high (n=${r.highN}) and low (n=${r.lowN}) ${targetGene} groups. ` +
                    (sig.length ? `Genes passing |log2FC| > 0.5 and p < 0.05 (unadjusted): ${sig.map(d => d.gene).join(', ')}.` : 'No other gene passes |log2FC| > 0.5 and p < 0.05 (unadjusted).');
                })()}
              >
                <ResponsiveContainer width="100%" height={isMobile ? 300 : 380}>
                  <ScatterChart margin={{ top: 10, right: 15, bottom: 35, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                    <XAxis dataKey="log2FC" type="number" name="log2FC" domain={['auto', 'auto']} tick={{ fontSize: 11, fill: AXIS }} stroke={AXIS}
                      label={{ value: 'log₂ fold change (high − low)', position: 'insideBottom', offset: -15, style: { fontSize: 11, fill: AXIS } }} />
                    <YAxis dataKey="negLog10P" type="number" name="-log10 p" tick={{ fontSize: 11, fill: AXIS }} stroke={AXIS} width={40}
                      label={{ value: '−log₁₀ p', angle: -90, position: 'insideLeft', offset: 10, style: { fontSize: 11, fill: AXIS } }} />
                    <ZAxis range={[60, 60]} />
                    <ReferenceLine x={-0.5} stroke={AXIS} strokeDasharray="4 4" />
                    <ReferenceLine x={0.5} stroke={AXIS} strokeDasharray="4 4" />
                    <ReferenceLine y={-Math.log10(0.05)} stroke={AXIS} strokeDasharray="4 4">
                      <Label value="p = 0.05" position="insideTopRight" style={{ fontSize: 10, fill: AXIS }} />
                    </ReferenceLine>
                    <Tooltip content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg tabular-nums">
                          <p className="font-semibold">{d.gene}{d.isTarget ? ' (target)' : ''}</p>
                          <p className="text-muted-foreground">log₂FC {d.log2FC.toFixed(3)}</p>
                          <p className="text-muted-foreground">Welch p {fmtP(d.p)}</p>
                        </div>
                      );
                    }} />
                    <Scatter name="Not significant" data={r.volcanoData.filter(d => d.sig === 'ns')} fill="hsl(220, 9%, 55%)" />
                    <Scatter name="Higher in high group" data={r.volcanoData.filter(d => d.sig === 'up')} fill={HIGH_COLOR} />
                    <Scatter name="Lower in high group" data={r.volcanoData.filter(d => d.sig === 'down')} fill={LOW_COLOR} />
                    <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: 12 }} />
                  </ScatterChart>
                </ResponsiveContainer>
              </ChartFigure>
              <div className="vax-card mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Differential expression table, scrollable">
                <table className="tabular-nums">
                  <thead><tr><th scope="col">Gene</th><th scope="col">log₂FC</th><th scope="col">Welch p</th></tr></thead>
                  <tbody>
                    {[...r.volcanoData].sort((a, b) => a.p - b.p).map(d => (
                      <tr key={d.gene}>
                        <td className="font-medium">{d.gene}{d.isTarget ? <span className="ml-1 text-muted-foreground">(target)</span> : null}</td>
                        <td>{d.log2FC.toFixed(3)}</td>
                        <td>{fmtP(d.p)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </FadeSection>
          )}

          {analysisTab === 'correlation' && (
            <FadeSection>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ChartFigure
                  title={`Pearson correlation with ${targetGene}`}
                  summary={`Top correlates of ${targetGene} across ${expr?.samples.length} samples: ${r.correlations.slice(0, 3).map(c => `${c.gene} r = ${c.r.toFixed(2)}`).join('; ')}.`}
                >
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={r.correlations.slice(0, 8)} margin={{ top: 5, right: 10, bottom: 50, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                      <XAxis dataKey="gene" stroke={AXIS} tick={{ fontSize: 11, fill: AXIS }} angle={-40} textAnchor="end" height={60} interval={0} />
                      <YAxis domain={[-1, 1]} width={40} tick={{ fontSize: 11, fill: AXIS }} stroke={AXIS} />
                      <Tooltip formatter={(value: number) => [value.toFixed(3), 'Pearson r']} />
                      <ReferenceLine y={0} stroke={AXIS} />
                      <Bar dataKey="r" name="Pearson r">
                        {r.correlations.slice(0, 8).map((entry, index) => (
                          <Cell key={index} fill={entry.r > 0 ? LOW_COLOR : HIGH_COLOR} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartFigure>
                <div className="vax-card min-w-0">
                  <h3 className="font-semibold text-sm mb-3">Correlation table</h3>
                  <div className="max-h-80 overflow-auto" tabIndex={0} role="region" aria-label="Correlation table, scrollable">
                    <table className="tabular-nums">
                      <thead><tr><th scope="col">Gene</th><th scope="col">r</th><th scope="col">p</th></tr></thead>
                      <tbody>
                        {r.correlations.map(c => (
                          <tr key={c.gene}>
                            <td className="font-medium">{c.gene}</td>
                            <td>{c.r.toFixed(3)}</td>
                            <td>{fmtP(c.p)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-3 text-[12px] text-muted-foreground">Two-sided t-test on r, df = n − 2. Not adjusted for multiple comparisons.</p>
                </div>
              </div>
            </FadeSection>
          )}

          {analysisTab === 'multivariate' && r.multiResults && (
            <FadeSection>
              <div className="vax-card">
                <h3 className="font-semibold text-sm mb-1">Multivariable Cox regression</h3>
                <p className="text-[12px] text-muted-foreground mb-3">
                  All variables fitted jointly on complete cases; each HR is adjusted for the others. {targetGene} is per SD; other covariates per unit as labelled.
                  With ~{r.events} events, more than 2–3 covariates risks overfitting (a common rule of thumb is ≥ 10 events per variable).
                </p>
                <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Multivariable Cox results, scrollable">
                  <table className="tabular-nums">
                    <thead><tr><th scope="col">Variable</th><th scope="col">HR</th><th scope="col">95% CI</th><th scope="col">p</th><th scope="col">N</th></tr></thead>
                    <tbody>
                      {Object.entries(r.multiResults).map(([name, res]) => (
                        <tr key={name}>
                          <td className="font-medium whitespace-nowrap">{name}{res.unit === 'per SD' ? ' (per SD)' : ''}</td>
                          <td>{res.converged === false ? 'n.e.' : fmtNum(res.hr, 3)}</td>
                          <td className="whitespace-nowrap">{res.converged === false ? 'n.e.' : res.ci[0] != null ? `${res.ci[0].toFixed(2)} – ${res.ci[1]!.toFixed(2)}` : '—'}</td>
                          <td>{res.converged === false ? 'n.e.' : res.p != null ? fmtP(res.p) : '—'}</td>
                          <td>{res.n}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {Object.values(r.multiResults).some(m => m.converged === false) && (
                  <p className="mt-3 text-[12px] text-amber-800 dark:text-amber-300">The model did not converge (monotone likelihood / separation), so estimates are not shown. See the Cox Regression tab for an explanation.</p>
                )}
                <ForestPlot
                  rows={Object.entries(r.multiResults)
                    .filter(([, m]) => m.converged !== false && m.hr != null && m.ci[0] != null)
                    .map(([name, m]) => ({ name, hr: m.hr!, lo: m.ci[0]!, hi: m.ci[1]!, p: m.p ?? NaN }))}
                />
              </div>
            </FadeSection>
          )}
          </div>
        </>
      )}
    </div>
  );
};

interface ForestRow { name: string; hr: number; lo: number; hi: number; p: number }

/** Log-scale forest plot drawn with plain SVG-free markup so it scales on any width. */
const ForestPlot = ({ rows }: { rows: ForestRow[] }) => {
  const valid = rows.filter(d => [d.hr, d.lo, d.hi].every(Number.isFinite) && d.lo > 0);
  if (!valid.length) return null;
  const logMin = Math.min(...valid.map(d => Math.log(d.lo)), Math.log(0.25));
  const logMax = Math.max(...valid.map(d => Math.log(d.hi)), Math.log(4));
  const range = logMax - logMin || 1;
  const x = (v: number) => Math.max(1, Math.min(99, ((Math.log(v) - logMin) / range) * 100));
  const ref = x(1);
  return (
    <figure className="mt-6" aria-label="Forest plot of hazard ratios">
      <h4 className="font-semibold text-xs mb-2">Forest plot (log scale)</h4>
      <div className="space-y-1">
        {valid.map(d => {
          const color = d.p < 0.05 ? (d.hr > 1 ? HIGH_COLOR : LOW_COLOR) : 'hsl(220, 9%, 45%)';
          return (
            <div key={d.name} className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_auto] sm:grid-cols-[10rem_minmax(0,1fr)_8rem] items-center gap-2 py-1.5">
              <span className="text-[12px] font-medium truncate" title={d.name}>{d.name}</span>
              <div className="relative h-6 min-w-0" aria-hidden="true">
                <div className="absolute inset-y-0 w-px bg-foreground/30" style={{ left: `${ref}%` }} />
                <div className="absolute top-1/2 h-[2px] -translate-y-1/2" style={{ left: `${x(d.lo)}%`, width: `${Math.max(x(d.hi) - x(d.lo), 0.5)}%`, background: color }} />
                <div className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45" style={{ left: `${x(d.hr)}%`, background: color }} />
              </div>
              <span className="text-[12px] text-right tabular-nums whitespace-nowrap">
                {d.hr.toFixed(2)} <span className="text-muted-foreground hidden sm:inline">({d.lo.toFixed(2)}–{d.hi.toFixed(2)})</span>
              </span>
            </div>
          );
        })}
      </div>
      <figcaption className="mt-2 text-[11px] text-muted-foreground">Vertical line: HR = 1 (no association). Diamonds: point estimates; bars: 95% CI.</figcaption>
    </figure>
  );
};

export default Analysis;
