import tcga from './tcga.json';
import type { ClinicalRecord, ExpressionData } from './gse62452';

/** Second cohort, always analysed on its own. Never pooled with GSE62452: the expression scales differ. */
export const TCGA_EXPR: ExpressionData = {
  genes: ['APOC1'], samples: tcga.samples.map(s => s.id), values: [tcga.samples.map(s => s.apoc1)],
};
export const TCGA_CLIN: ClinicalRecord[] = tcga.samples.map(s => ({
  sample_id: s.id, time_to_event_days: Math.round(s.months * 365.25 / 12), event: s.status, age: null, sex: null, stage: null,
}));
export const tcgaSummary = {
  profiled: tcga.profiled, eligible: TCGA_CLIN.length,
  events: TCGA_CLIN.filter(c => c.event === 1).length,
  censored: TCGA_CLIN.filter(c => c.event === 0).length,
};
