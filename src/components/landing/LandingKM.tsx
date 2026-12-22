import KMFigure from '@/components/vax/KMFigure';
import { DEFAULT_KM_CONFIG } from '@/lib/figureConfig';
import { useGroup, type GroupKey } from './groups';

/** The documented default KM analysis on one patient group. */
const LandingKMFigure = ({ group = 'gse62452' }: { group?: GroupKey }) => {
  const r = useGroup(group);
  if (!r) return <p className="text-sm text-muted-foreground">Figure unavailable: bundled data missing.</p>;
  return (
    <KMFigure
      data={r}
      showCI={DEFAULT_KM_CONFIG.ci}
      provenance={group}
      height={320}
      title={<>Overall survival by {r.gene} expression (median split)</>}
    />
  );
};

export default LandingKMFigure;
