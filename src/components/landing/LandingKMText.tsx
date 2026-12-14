import { useMemo } from 'react';
import { Download, FileJson } from 'lucide-react';
import { computeKMFigure, kmFigureCsv, type KMFigureData } from '@/lib/kmAnalysis';
import { DEFAULT_KM_CONFIG } from '@/lib/figureConfig';
import { DATASETS, provenanceLine } from '@/data/provenance';
import { formatPInline } from '@/lib/format';
import { GSE62452_GENES, GSE62452_SAMPLES, GSE62452_EXPR, GSE62452_CLIN } from '@/data/gse62452';

const download = (content: string, type: string, name: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};

export const useDefaultKM = (): KMFigureData | null =>
  useMemo(
    () => computeKMFigure({ genes: GSE62452_GENES, samples: GSE62452_SAMPLES, values: GSE62452_EXPR }, GSE62452_CLIN, DEFAULT_KM_CONFIG),
    [],
  );

const fmtDays = (d: number | null) => (d == null ? 'not reached' : `${Math.round(d)} days`);

/** One-sentence result, computed live from the same figure (nothing hard-coded). */
export const LandingKMResult = () => {
  const r = useDefaultKM();
  if (!r) return null;
  return (
    <p className="text-[15px] leading-relaxed">
      In this {r.n}-patient table, patients with high {r.gene} had a median overall survival of {fmtDays(r.medianHigh)} versus {fmtDays(r.medianLow)} for
      low {r.gene} (log-rank χ² = {r.logRank.chi2.toFixed(1)}, {formatPInline(r.logRank.p)}).
    </p>
  );
};

export const LandingDownloads = () => {
  const r = useDefaultKM();
  if (!r) return null;
  const config = { ...DEFAULT_KM_CONFIG, dataset: DATASETS.gse62452.name, release: DATASETS.gse62452.release };
  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <button
        type="button"
        className="vax-btn-secondary min-h-[44px] text-[14px]"
        onClick={() => download(kmFigureCsv(r, provenanceLine('gse62452'), JSON.stringify(config)), 'text/csv', `oncosync_km_${r.gene}_median.csv`)}
      >
        <Download size={15} aria-hidden="true" /> Figure data (CSV)
      </button>
      <button
        type="button"
        className="vax-btn-secondary min-h-[44px] text-[14px]"
        onClick={() => download(JSON.stringify(config, null, 2), 'application/json', 'oncosync_km_config.json')}
      >
        <FileJson size={15} aria-hidden="true" /> Figure config (JSON)
      </button>
    </div>
  );
};

