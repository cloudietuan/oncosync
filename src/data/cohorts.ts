import raw from './cohorts.json';
import type { ClinicalRecord, ExpressionData } from './gse62452';

/** Four more patient groups, built by scripts/more_cohorts.py. Each is analysed on its own: APOC1 is on a different scale in every study. */
export type CohortKey = 'gse71729' | 'gse57495' | 'gse79668' | 'emtab6134';
const KEYS: Record<string, CohortKey> = { GSE71729: 'gse71729', GSE57495: 'gse57495', GSE79668: 'gse79668', 'E-MTAB-6134': 'emtab6134' };

export const COHORTS = Object.fromEntries(raw.map(c => [KEYS[c.id], {
  expr: { genes: ['APOC1'], samples: c.samples.map(s => s.id), values: [c.samples.map(s => s.apoc1)] },
  clin: c.samples.map(s => ({ sample_id: s.id, time_to_event_days: Math.round(s.months * 365.25 / 12), event: s.status, age: null, sex: null, stage: null })),
}])) as unknown as Record<CohortKey, { expr: ExpressionData; clin: ClinicalRecord[] }>;
