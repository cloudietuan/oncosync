import geo from './geo.json';
export const GSE62452_GENES = geo.genes.map(g => g.symbol);
export const GSE62452_SAMPLES = geo.samples.map(s => s.id);
export const GSE62452_EXPR = geo.genes.map(g => g.values);

export interface ClinicalRecord {
  sample_id: string;
  time_to_event_days: number | null;
  event: number;
  age: number | null;
  sex: string | null;
  stage: string | null;
}

// Only tumour arrays with both outcome fields can contribute to survival.
// Preserve all source fields, including missing values, in geo.json.
export const tumors = geo.samples.filter(s => s.tissue === 'Pancreatic tumor');
export const GSE62452_CLIN: ClinicalRecord[] = tumors.flatMap(s =>
  s.months == null || s.status == null ? [] : [{
    sample_id: s.id, time_to_event_days: Math.round(s.months * 365.25 / 12),
    event: s.status, stage: s.stage, age: null, sex: null,
  }]);
export const geoSummary = {
  samples: geo.samples.length, genes: geo.genes.length, tumors: tumors.length,
  adjacent: geo.samples.length - tumors.length, eligible: GSE62452_CLIN.length,
  events: GSE62452_CLIN.filter(c => c.event === 1).length,
  censored: GSE62452_CLIN.filter(c => c.event === 0).length,
  missing: tumors.length - GSE62452_CLIN.length,
};
export const isGeo = (expr: ExpressionData | null, clin: ClinicalRecord[] | null) =>
  expr?.samples === GSE62452_SAMPLES && clin === GSE62452_CLIN;

export interface SafetyLog {
  profile_id: string;
  dose: number;
  date: string;
  symptom: string;
  severity: 'mild' | 'moderate' | 'severe';
  ts: string;
}

export const DEMO_LOGS: SafetyLog[] = [
  { profile_id:'SIM-001', dose:1, date:'2024-10-01', symptom:'Injection site pain', severity:'mild', ts:'2024-10-01T10:00:00Z' },
  { profile_id:'SIM-001', dose:1, date:'2024-10-01', symptom:'Fatigue', severity:'mild', ts:'2024-10-01T18:00:00Z' },
  { profile_id:'SIM-001', dose:2, date:'2024-10-15', symptom:'Headache', severity:'mild', ts:'2024-10-15T14:00:00Z' },
  { profile_id:'SIM-001', dose:3, date:'2024-10-29', symptom:'Injection site swelling', severity:'moderate', ts:'2024-10-29T11:00:00Z' },
  { profile_id:'SIM-002', dose:1, date:'2024-10-03', symptom:'Fatigue', severity:'mild', ts:'2024-10-03T09:00:00Z' },
  { profile_id:'SIM-002', dose:1, date:'2024-10-03', symptom:'Myalgia', severity:'mild', ts:'2024-10-03T20:00:00Z' },
  { profile_id:'SIM-002', dose:2, date:'2024-10-17', symptom:'Fever', severity:'moderate', ts:'2024-10-17T22:00:00Z' },
  { profile_id:'SIM-002', dose:3, date:'2024-10-31', symptom:'Injection site pain', severity:'mild', ts:'2024-10-31T10:00:00Z' },
  { profile_id:'SIM-003', dose:1, date:'2024-10-05', symptom:'Headache', severity:'mild', ts:'2024-10-05T16:00:00Z' },
  { profile_id:'SIM-003', dose:2, date:'2024-10-19', symptom:'Nausea', severity:'moderate', ts:'2024-10-19T08:00:00Z' },
  { profile_id:'SIM-003', dose:2, date:'2024-10-19', symptom:'Fatigue', severity:'severe', ts:'2024-10-19T12:00:00Z' },
  { profile_id:'SIM-003', dose:3, date:'2024-11-02', symptom:'Injection site pain', severity:'mild', ts:'2024-11-02T10:00:00Z' }
];

export interface ExpressionData {
  genes: string[];
  samples: string[];
  values: number[][];
  fileName?: string;
}
