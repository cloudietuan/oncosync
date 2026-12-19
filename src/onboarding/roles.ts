/**
 * Onboarding roles and their first-minute tasks. The role switch is a local demo setting:
 * in production, role, site and study rights come from the institution (see /access).
 * Built from Second Brain work/research/oncosync-clinician-onboarding.md (Dec 18, 2026).
 */
export type RoleId = 'physician' | 'nurse' | 'coordinator';

export interface Step {
  id: string;
  label: string;
  hint: string;
}

export interface Role {
  id: RoleId;
  title: string;
  who: string;
  task: string;
  data: 'geo' | 'fictional';
  steps: Step[];
}

export const ROLES: Role[] = [
  {
    id: 'physician',
    title: 'Physician',
    who: 'Oncologists and investigators',
    task: 'Review a sourced result and its limitations',
    data: 'geo',
    steps: [
      { id: 'read', label: 'Read the result and its source', hint: 'One survival comparison from public GEO data, with the accession linked.' },
      { id: 'limits', label: 'Check the limitations', hint: 'Open the four limitations before you judge the result.' },
      { id: 'review', label: 'Record your review', hint: 'Pick a conclusion. It is saved in this browser and goes on the sample export.' },
    ],
  },
  {
    id: 'nurse',
    title: 'Nurse or vaccine administrator',
    who: 'RNs, MAs and immunization staff',
    task: 'Document a fictional dose and hand off a safety note',
    data: 'fictional',
    steps: [
      { id: 'open', label: 'Open the next visit on your list', hint: 'Product, lot and site come from the fictional order. Nothing is typed twice.' },
      { id: 'confirm', label: 'Confirm the dose documentation', hint: 'Check the prefilled fields and confirm.' },
      { id: 'handoff', label: 'Hand the safety note to a reviewer', hint: 'A demo handoff with a timestamp. Nothing is reported anywhere.' },
    ],
  },
  {
    id: 'coordinator',
    title: 'Research coordinator',
    who: 'CRCs and study staff',
    task: 'Clear a query and move a record to ready for export',
    data: 'fictional',
    steps: [
      { id: 'find', label: 'Find the record with an open query', hint: 'Status shows on every row: draft, open query, reviewed, ready for export.' },
      { id: 'resolve', label: 'Resolve the query', hint: 'The missing visit date is already in the documentation handoff. Accept it.' },
      { id: 'ready', label: 'Mark the record ready for export', hint: 'Then export the sample study record as CSV or PDF.' },
    ],
  },
];

export const roleById = (id: RoleId) => ROLES.find((r) => r.id === id)!;
