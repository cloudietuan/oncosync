/**
 * Fictional records for the onboarding walkthrough. Every ID starts with FICT so it can never be
 * mistaken for a real patient, participant, lot or study. None of this is clinical guidance.
 */
export interface FictionalVisit {
  id: string;
  name: string;
  time: string;
  product: string;
  lot: string;
  route: string;
  site: string;
  dose: string;
  orderedBy: string;
  note?: { grade: number; term: string; onset: string };
}

export const WORKLIST: FictionalVisit[] = [
  {
    id: 'FICT-0142', name: 'Sample Patient A', time: '09:30', product: 'Study product X (fictional)', lot: 'FICT-LOT-7731', route: 'Intramuscular', site: 'Left deltoid', dose: 'Dose 2 of 3',
    orderedBy: 'Dr. Sample (fictional)', note: { grade: 2, term: 'Injection site swelling, about 6 cm', onset: '20 min after dose' },
  },
  { id: 'FICT-0143', name: 'Sample Patient B', time: '10:00', product: 'Study product X (fictional)', lot: 'FICT-LOT-7731', route: 'Intramuscular', site: 'Right deltoid', dose: 'Dose 1 of 3', orderedBy: 'Dr. Sample (fictional)' },
  { id: 'FICT-0144', name: 'Sample Patient C', time: '10:30', product: 'Study product X (fictional)', lot: 'FICT-LOT-7731', route: 'Intramuscular', site: 'Left deltoid', dose: 'Dose 3 of 3', orderedBy: 'Dr. Sample (fictional)' },
];

export type RecordStatus = 'draft' | 'query' | 'reviewed' | 'ready';

export const STATUS_LABEL: Record<RecordStatus, string> = {
  draft: 'Draft',
  query: 'Open query',
  reviewed: 'Reviewed',
  ready: 'Ready for export',
};

export interface StudyRecord {
  id: string;
  visit: string;
  visitDate: string | null;
  status: RecordStatus;
  query?: string;
}

export const STUDY = { id: 'FICT-STUDY-01', title: 'Sample observational study (fictional)', site: 'Sample site 001 (fictional)' };

export const STUDY_RECORDS: StudyRecord[] = [
  { id: 'FICT-S-001', visit: 'Baseline', visitDate: '2026-11-02', status: 'ready' },
  { id: 'FICT-S-002', visit: 'Dose 1', visitDate: '2026-11-16', status: 'reviewed' },
  { id: 'FICT-S-003', visit: 'Dose 2', visitDate: null, status: 'query', query: 'Visit date missing' },
  { id: 'FICT-S-004', visit: 'Dose 3', visitDate: null, status: 'draft' },
];

/** Value the coordinator accepts to resolve the query: it already exists in the nurse handoff. */
export const HANDOFF_VISIT_DATE = '2026-12-14';
