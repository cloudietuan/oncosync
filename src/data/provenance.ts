/**
 * Dataset release labels, in the spirit of DepMap release names ("DepMap Public 24Q2"):
 * every figure, metric group and export states which dataset and which version it used.
 *
 * Dates come from the git history of the files that hold the data
 * (src/data/gse62452.ts, src/data/immuneData.ts). Bump the release and add a
 * changelog entry whenever bundled values change.
 */
export type DatasetKey = 'gse62452' | 'simulated' | 'hypothetical' | 'user';

export interface DatasetRelease {
  key: DatasetKey;
  /** Short dataset name shown on figures. */
  name: string;
  /** Release label, e.g. "OncoSync Bundled 26Q1 r2". */
  release: string;
  /** ISO date of the data values in this release. */
  date: string;
  status: 'unverified' | 'simulated' | 'assumption' | 'user-supplied';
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
    name: 'GSE62452 illustrative subset',
    release: 'OncoSync Bundled 26Q1 r2',
    date: '2026-03-24',
    status: 'unverified',
    source: 'Labelled as NCBI GEO GSE62452 (public 2016-07-01; Yang et al., Cancer Res 2016). Derivation undocumented.',
  },
  simulated: {
    key: 'simulated',
    name: 'Simulated demo records',
    release: 'OncoSync Demo 26Q1 r1',
    date: '2026-02-10',
    status: 'simulated',
    source: 'Invented examples written for the app (VLP batches, adverse events, immune markers).',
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
export const GSE62452_CHANGELOG: DataChange[] = [
  {
    release: 'OncoSync Bundled 26Q1 r1',
    date: '2026-02-10',
    commit: '8aa7243',
    summary: 'Table added: 30 samples × 10 genes with survival time, event and stage; age and sex empty.',
  },
  {
    release: 'OncoSync Bundled 26Q1 r2',
    date: '2026-03-24',
    commit: '30ac9b1, 5cb769e',
    summary:
      'APOC1 expression row replaced (commit titled "Adjust KM curve interpretation") and age/sex values filled in. No source is recorded for either change. ' +
      'Before the change APOC1 showed no association with survival order (higher APOC1 died sooner in 175 of 376 comparable pairs, concordance ≈ 0.47); after it, 372 of 376 (≈ 0.99).',
  },
];

/** One-line provenance string, e.g. for figure footers and CSV headers. */
export const provenanceLine = (key: DatasetKey, extra?: string) => {
  const d = DATASETS[key];
  const date = d.date === 'n/a' ? '' : ` · ${d.date}`;
  return `${d.name} · ${d.release}${date}${extra ? ` · ${extra}` : ''}`;
};
