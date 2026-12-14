import KMFigure from '@/components/vax/KMFigure';
import { DEFAULT_KM_CONFIG } from '@/lib/figureConfig';
import { useDefaultKM } from './LandingKMText';

/** The hero figure: the documented default KM analysis on the bundled illustrative table. */
const LandingKMFigure = () => {
  const r = useDefaultKM();
  if (!r) return <p className="text-sm text-muted-foreground">Figure unavailable: bundled data missing.</p>;
  return (
    <KMFigure
      data={r}
      showCI={DEFAULT_KM_CONFIG.ci}
      provenance="gse62452"
      height={320}
      title={<>Overall survival by {r.gene} expression (median split)</>}
    />
  );
};

export default LandingKMFigure;
