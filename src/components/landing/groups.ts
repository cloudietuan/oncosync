import { computeKMFigure, type KMFigureData } from '@/lib/kmAnalysis';
import { DEFAULT_KM_CONFIG } from '@/lib/figureConfig';
import { GSE62452_CLIN, GSE62452_EXPR, GSE62452_GENES, GSE62452_SAMPLES } from '@/data/gse62452';
import type { ClinicalRecord, ExpressionData } from '@/data/gse62452';
import { TCGA_CLIN, TCGA_EXPR } from '@/data/tcga';
import { COHORTS, type CohortKey } from '@/data/cohorts';

export type GroupKey = 'gse62452' | 'tcga' | CohortKey;
export const GROUPS: { key: GroupKey; name: string; source: string }[] = [
  { key: 'gse62452', name: 'Group 1', source: 'GSE62452' },
  { key: 'tcga', name: 'Group 2', source: 'TCGA-PAAD' },
  { key: 'gse71729', name: 'Group 3', source: 'GSE71729' },
  { key: 'gse57495', name: 'Group 4', source: 'GSE57495' },
  { key: 'gse79668', name: 'Group 5', source: 'GSE79668' },
  { key: 'emtab6134', name: 'Group 6', source: 'E-MTAB-6134' },
];

const input: Record<GroupKey, { expr: ExpressionData; clin: ClinicalRecord[] }> = {
  gse62452: { expr: { genes: GSE62452_GENES, samples: GSE62452_SAMPLES, values: GSE62452_EXPR }, clin: GSE62452_CLIN },
  tcga: { expr: TCGA_EXPR, clin: TCGA_CLIN },
  ...COHORTS,
};
const done = new Map<GroupKey, KMFigureData | null>();

/** The same documented analysis, run on each patient group separately (once, then remembered). */
export const analyseGroup = (key: GroupKey): KMFigureData | null => {
  if (!done.has(key)) done.set(key, computeKMFigure(input[key].expr, input[key].clin, DEFAULT_KM_CONFIG));
  return done.get(key)!;
};
export const useGroup = analyseGroup;

const everyone = GROUPS.flatMap(g => input[g.key].clin);
export const PATIENTS_CHECKED = everyone.length;
export const DEATHS = everyone.filter(c => c.event === 1).length;

/**
 * The six hazard ratios averaged, with more weight on the more certain ones (DerSimonian-Laird random effects).
 * Patients are never mixed: only each group's finished result goes in.
 */
export function combined() {
  const s = GROUPS.map(g => { const r = analyseGroup(g.key)!; return { y: Math.log(r.hrGroup), v: (Math.log(r.hrGroupCI[1] / r.hrGroupCI[0]) / 3.92) ** 2 }; });
  const sum = (f: (x: { y: number; v: number }) => number) => s.reduce((a, x) => a + f(x), 0);
  const w = sum(x => 1 / x.v), m = sum(x => x.y / x.v) / w;
  const q = sum(x => (x.y - m) ** 2 / x.v);
  const tau = Math.max(0, (q - (s.length - 1)) / (w - sum(x => 1 / x.v ** 2) / w));
  const W = sum(x => 1 / (x.v + tau)), M = sum(x => x.y / (x.v + tau)) / W, se = W ** -0.5;
  return { hr: Math.exp(M), ci: [Math.exp(M - 1.96 * se), Math.exp(M + 1.96 * se)] as [number, number], q, tau };
}
