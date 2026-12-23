import { Database, FlaskConical, Lightbulb, Microscope, Upload, VenetianMask } from 'lucide-react';
import { DATASETS, type DatasetKey } from '@/data/provenance';

export type DataKind = 'geo' | 'hpa' | 'cohorts' | 'simulated' | 'hypothetical' | 'user' | 'fictional';

export const KIND_TO_DATASET: Record<DataKind, DatasetKey> = { geo: 'gse62452', hpa: 'hpa', cohorts: 'tcga', simulated: 'simulated', hypothetical: 'hypothetical', user: 'user', fictional: 'fictional' };

const config: Record<DataKind, { label: string; className: string; Icon: typeof Database; title: string }> = {
  geo: {
    label: 'NCBI GEO GSE62452',
    className: 'vax-badge-blue rd-badge-observed',
    Icon: Database,
    title: 'Public expression and follow-up from NCBI GEO GSE62452. See Methods & Sources.',
  },
  cohorts: {
    label: 'Five public studies',
    className: 'vax-badge-blue rd-badge-observed',
    Icon: Database,
    title: 'Public APOC1 expression and follow-up from TCGA, GEO and ArrayExpress. See Methods & Sources.',
  },
  hpa: {
    label: 'Human Protein Atlas',
    className: 'vax-badge-blue rd-badge-observed',
    Icon: Microscope,
    title: 'Real stained tumour photos and pathologist readings from the Human Protein Atlas. See Methods & Sources.',
  },
  simulated: {
    label: 'Simulated demo data',
    className: 'vax-badge-amber',
    Icon: FlaskConical,
    title: 'Invented example records for demonstration. Not measured in any patient or experiment.',
  },
  hypothetical: {
    label: 'Hypothetical model',
    className: 'vax-badge-violet',
    Icon: Lightbulb,
    title: 'Outputs depend entirely on assumed parameters. No treatment effect has been measured.',
  },
  fictional: {
    label: 'Fictional sample records',
    className: 'vax-badge-rose',
    Icon: VenetianMask,
    title: 'Invented people and study records for the walkthrough. Not a real patient, participant or clinician.',
  },
  user: {
    label: 'Your uploaded data',
    className: 'vax-badge-green',
    Icon: Upload,
    title: 'Data you loaded in this browser session. Never sent to a server.',
  },
};

interface DataBadgeProps {
  kind: DataKind;
  className?: string;
}

/** Plain-language label that says where the numbers on screen come from. */
const DataBadge = ({ kind, className = '' }: DataBadgeProps) => {
  const { label, className: cls, Icon, title } = config[kind];
  const d = DATASETS[KIND_TO_DATASET[kind]];
  return (
    <span className={`${cls} gap-1 whitespace-nowrap ${className}`} title={`${title} Release: ${d.release}${d.date !== 'n/a' ? ` (${d.date})` : ''}.`}>
      <Icon size={12} aria-hidden="true" />
      {(kind === 'geo' || kind === 'cohorts') && <span className="opacity-80">Observed ·</span>}
      <span>{label}</span>
    </span>
  );
};

export default DataBadge;
