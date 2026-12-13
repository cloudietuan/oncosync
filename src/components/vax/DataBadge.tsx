import { Database, FlaskConical, Lightbulb, Upload } from 'lucide-react';

export type DataKind = 'geo' | 'simulated' | 'hypothetical' | 'user';

const config: Record<DataKind, { label: string; className: string; Icon: typeof Database; title: string }> = {
  geo: {
    label: 'GSE62452 subset (unverified)',
    className: 'vax-badge-blue',
    Icon: Database,
    title: 'Bundled 30-sample table labelled GSE62452 (NCBI GEO). Its derivation from the public series is undocumented; see Methods & Sources.',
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
  return (
    <span className={`${cls} gap-1 whitespace-nowrap ${className}`} title={title}>
      <Icon size={11} aria-hidden="true" />
      {label}
    </span>
  );
};

export default DataBadge;
