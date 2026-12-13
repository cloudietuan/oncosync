/**
 * Builds everything needed to draw and describe a two-group Kaplan-Meier figure
 * (curves, CI bands, censor marks, number at risk, log-rank, KM medians, HR)
 * from an expression matrix and clinical table.
 */
import {
  jStat, quantile, kaplanMeier, kmMedian, survivalAt, censorTimes, numberAtRisk, logRankTest, coxPH,
  type KMPoint, type LogRankResult,
} from './statistics';
import type { KMConfig } from './figureConfig';
import type { ExpressionData, ClinicalRecord } from '@/data/gse62452';

export interface KMCohortRow { i: number; x: number; c: ClinicalRecord }

export interface KMFigureData {
  gene: string;
  threshold: number;
  n: number;
  events: number;
  censored: number;
  excluded: number;
  highN: number;
  lowN: number;
  kmHigh: KMPoint[];
  kmLow: KMPoint[];
  chart: { t: number; high: number; low: number; highBand: [number, number]; lowBand: [number, number] }[];
  censHigh: { t: number; S: number }[];
  censLow: { t: number; S: number }[];
  logRank: LogRankResult;
  medianHigh: number | null;
  medianLow: number | null;
  hrGroup: number;
  hrGroupCI: [number, number];
  hrGroupP: number;
  groupConverged: boolean;
  riskTimes: number[];
  atRisk: { high: number[]; low: number[] };
  maxT: number;
  step: number;
  /** Rows with expression + survival time, for downstream models. */
  cohort: KMCohortRow[];
  geneIdx: number;
}

const stepAt = (curve: KMPoint[], t: number) => {
  let pt = curve[0];
  for (const p of curve) {
    if (p.t <= t) pt = p;
    else break;
  }
  return pt;
};

export const computeKMFigure = (
  expr: ExpressionData,
  clin: ClinicalRecord[],
  cfg: Pick<KMConfig, 'gene' | 'cutoff' | 'percentile'>,
): KMFigureData | null => {
  const geneIdx = expr.genes.findIndex(g => g.toUpperCase() === cfg.gene.toUpperCase());
  if (geneIdx === -1) return null;
  const geneExpr = expr.values[geneIdx];
  const clinById = new Map(clin.map(c => [c.sample_id, c]));
  const paired = expr.samples
    .map((s, i) => ({ i, x: geneExpr[i], c: clinById.get(s) }))
    .filter((d): d is KMCohortRow => !!d.c);
  const cohort = paired.filter(d => d.c.time_to_event_days != null);
  if (cohort.length < 4) return null;

  const xs = cohort.map(d => d.x);
  const threshold =
    cfg.cutoff === 'mean' ? jStat.mean(xs)
    : cfg.cutoff === 'percentile' ? quantile(xs, cfg.percentile / 100)
    : quantile(xs, 0.5);
  const high = cohort.filter(d => d.x >= threshold);
  const low = cohort.filter(d => d.x < threshold);
  const times = (g: KMCohortRow[]) => g.map(d => d.c.time_to_event_days);
  const evts = (g: KMCohortRow[]) => g.map(d => d.c.event);

  const kmHigh = kaplanMeier(times(high), evts(high));
  const kmLow = kaplanMeier(times(low), evts(low));
  const logRank = logRankTest(times(high), evts(high), times(low), evts(low));

  const indicator = cohort.map(d => (d.x >= threshold ? 1 : 0));
  const groupCox = coxPH(times(cohort), evts(cohort), indicator);
  // coxPH z-scores its input; convert back to a high-vs-low hazard ratio.
  const sdInd = jStat.stdev(indicator) || 1;
  const hrGroup = Math.exp(groupCox.beta / sdInd);
  const hrGroupCI: [number, number] = [
    Math.exp((groupCox.beta - 1.96 * groupCox.se) / sdInd),
    Math.exp((groupCox.beta + 1.96 * groupCox.se) / sdInd),
  ];

  const allCens = censorTimes(times(cohort), evts(cohort));
  const grid = Array.from(new Set([0, ...kmHigh.map(p => p.t), ...kmLow.map(p => p.t), ...allCens])).sort((a, b) => a - b);
  const chart = grid.map(t => {
    const h = stepAt(kmHigh, t);
    const l = stepAt(kmLow, t);
    return { t, high: h.S, low: l.S, highBand: [h.lower, h.upper] as [number, number], lowBand: [l.lower, l.upper] as [number, number] };
  });
  const maxT = Math.max(...cohort.map(d => d.c.time_to_event_days as number));
  const step = maxT > 1200 ? 250 : maxT > 600 ? 100 : 50;
  const riskTimes = Array.from({ length: Math.floor(maxT / step) + 1 }, (_, i) => i * step);

  return {
    gene: expr.genes[geneIdx],
    threshold,
    n: cohort.length,
    events: cohort.filter(d => d.c.event === 1).length,
    censored: allCens.length,
    excluded: paired.length - cohort.length,
    highN: high.length,
    lowN: low.length,
    kmHigh,
    kmLow,
    chart,
    censHigh: censorTimes(times(high), evts(high)).map(t => ({ t, S: survivalAt(kmHigh, t) })),
    censLow: censorTimes(times(low), evts(low)).map(t => ({ t, S: survivalAt(kmLow, t) })),
    logRank,
    medianHigh: kmMedian(kmHigh),
    medianLow: kmMedian(kmLow),
    hrGroup,
    hrGroupCI,
    hrGroupP: groupCox.p,
    groupConverged: groupCox.converged,
    riskTimes,
    atRisk: { high: numberAtRisk(times(high), riskTimes), low: numberAtRisk(times(low), riskTimes) },
    maxT,
    step,
    cohort,
    geneIdx,
  };
};

/** Tidy CSV of the curves (one row per step) with a provenance header. */
export const kmFigureCsv = (d: KMFigureData, provenance: string, config: string) => {
  const head = [
    `# OncoSync Kaplan-Meier figure data`,
    `# Provenance: ${provenance}`,
    `# Config: ${config}`,
    `# Research prototype - not for clinical use`,
    'group,time_days,survival,ci_lower,ci_upper,n_at_risk,n_event,n_censor',
  ];
  const rows = [
    ...d.kmHigh.map(p => ['high', p.t, p.S, p.lower, p.upper, p.nRisk, p.nEvent, p.nCensor]),
    ...d.kmLow.map(p => ['low', p.t, p.S, p.lower, p.upper, p.nRisk, p.nEvent, p.nCensor]),
  ].map(r => r.map(v => (typeof v === 'number' ? +v.toFixed(6) : v)).join(','));
  return [...head, ...rows].join('\n') + '\n';
};
