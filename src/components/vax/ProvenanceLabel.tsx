import { Tag } from 'lucide-react';
import { DATASETS, type DatasetKey } from '@/data/provenance';

interface ProvenanceLabelProps {
  dataset: DatasetKey | DatasetKey[];
  className?: string;
}

/** Small "Data: name · release · date" line, DepMap-release style. */
const ProvenanceLabel = ({ dataset, className = '' }: ProvenanceLabelProps) => {
  const keys = Array.isArray(dataset) ? dataset : [dataset];
  return (
    <p className={`flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] leading-snug text-muted-foreground ${className}`}>
      <Tag size={11} aria-hidden="true" className="shrink-0" />
      <span className="font-medium">Data:</span>
      {keys.map((k, i) => {
        const d = DATASETS[k];
        return (
          <span key={k} title={d.source}>
            {d.name} · <span className="font-medium text-foreground/80">{d.release}</span>
            {d.date !== 'n/a' ? ` · ${d.date}` : ''}
            {i < keys.length - 1 ? ' +' : ''}
          </span>
        );
      })}
    </p>
  );
};

export default ProvenanceLabel;
