/**
 * Dataset release labels, in the spirit of DepMap release names ("DepMap Public 24Q2"):
 * every figure, metric group and export states which dataset and which version it used.
 *
 * Dates come from the git history of the files that hold the data
 * (src/data/gse62452.ts, src/data/immuneData.ts). Bump the release and add a
 * changelog entry whenever bundled values change.
 */
export type DatasetKey = 'gse62452' | 'tcga' | 'gse71729' | 'gse57495' | 'gse79668' | 'emtab6134' | 'hpa' | 'simulated' | 'hypothetical' | 'user' | 'fictional';

export interface DatasetRelease {
  key: DatasetKey;
  /** Short dataset name shown on figures. */
  name: string;
  /** Release label, e.g. "OncoSync Bundled 26Q1 r2". */
  release: string;
  /** ISO date of the data values in this release. */
  date: string;
  status: 'public' | 'simulated' | 'assumption' | 'user-supplied';
  source: string;
}

export interface DataChange {
  release: string;
  date: string;
  commit: string;
  summary: string;
}

export const DATASETS: Record<DatasetKey, DatasetRelease> = {
  gse62452: {
    key: 'gse62452',
    name: 'NCBI GEO GSE62452',
    release: 'GPL6244 r1',
    date: '2026-12-15',
    status: 'public',
    source: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE62452',
  },
  tcga: {
    key: 'tcga',
    name: 'TCGA-PAAD (PanCancer Atlas)',
    release: 'cBioPortal r1',
    date: '2026-12-22',
    status: 'public',
    source: 'https://www.cbioportal.org/study/summary?id=paad_tcga_pan_can_atlas_2018',
  },
  gse71729: {
    key: 'gse71729', name: 'NCBI GEO GSE71729', release: 'Agilent, APOC1 r1', date: '2026-12-22', status: 'public',
    source: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE71729',
  },
  gse57495: {
    key: 'gse57495', name: 'NCBI GEO GSE57495', release: 'Merck array, APOC1 r1', date: '2026-12-22', status: 'public',
    source: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE57495',
  },
  gse79668: {
    key: 'gse79668', name: 'NCBI GEO GSE79668', release: 'RNA-seq, APOC1 r1', date: '2026-12-22', status: 'public',
    source: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE79668',
  },
  emtab6134: {
    key: 'emtab6134', name: 'ArrayExpress E-MTAB-6134', release: 'GPL13667, APOC1 r1', date: '2026-12-22', status: 'public',
    source: 'https://www.ebi.ac.uk/biostudies/arrayexpress/studies/E-MTAB-6134',
  },
  hpa: {
    key: 'hpa',
    name: 'Human Protein Atlas, APOC1 stain',
    release: 'HPA v26, HPA051518',
    date: '2026-12-22',
    status: 'public',
    source: 'https://www.proteinatlas.org/ENSG00000130208-APOC1/cancer',
  },
  simulated: {
    key: 'simulated',
    name: 'Simulated demo records',
    release: 'OncoSync Demo 26Q1 r1',
    date: '2026-02-10',
    status: 'simulated',
    source: 'Invented examples written for the app (VLP batches, adverse events, immune markers).',
  },
  fictional: {
    key: 'fictional',
    name: 'Fictional sample records',
    release: 'OncoSync Onboarding 26Q4 r1',
    date: '2026-12-18',
    status: 'simulated',
    source: 'Invented people, visits and study records written for the onboarding walkthrough. No real patient, participant or clinician.',
  },
  hypothetical: {
    key: 'hypothetical',
    name: 'Hypothetical model',
    release: 'User-set assumptions',
    date: 'n/a',
    status: 'assumption',
    source: 'Effect sizes entered by the user; nothing measured.',
  },
  user: {
    key: 'user',
    name: 'Your uploaded data',
    release: 'Session upload',
    date: 'this session',
    status: 'user-supplied',
    source: 'Files or values entered in this browser session.',
  },
};

/** Change history of the bundled GSE62452-labelled table (from git history). */
export const GSE62452_CHANGELOG: DataChange[] = [{
  release: DATASETS.gse62452.release, date: DATASETS.gse62452.date,
  commit: 'scripts/geo.py',
  summary: 'Replaced the undocumented P-series table with the GEO matrix and GPL6244 annotation. Retired the unsourced demographics.',
}];

/** One-line provenance string, e.g. for figure footers and CSV headers. */
export const provenanceLine = (key: DatasetKey, extra?: string) => {
  const d = DATASETS[key];
  const date = d.date === 'n/a' ? '' : ` · ${d.date}`;
  return `${d.name} · ${d.release}${date}${extra ? ` · ${extra}` : ''}`;
};
