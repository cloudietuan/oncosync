import { Download, FileJson } from 'lucide-react';
import { kmFigureCsv, type KMFigureData } from '@/lib/kmAnalysis';
import { DEFAULT_KM_CONFIG } from '@/lib/figureConfig';
import { DATASETS, provenanceLine } from '@/data/provenance';
import { formatPInline } from '@/lib/format';
import { useGroup } from './groups';

const download = (content: string, type: string, name: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};

export const useDefaultKM = (): KMFigureData | null => useGroup('gse62452');

const fmtDays = (d: number | null) => (d == null ? 'not reached' : `${Math.round(d)} days`);

/** One-sentence result, computed live from the same figure (nothing hard-coded). */
export const LandingKMResult = () => {
  const r = useDefaultKM();
  if (!r) return null;
  return (
    <p className="text-[15px] leading-relaxed">
      In {r.n} GEO tumours with complete follow-up, patients with high {r.gene} had a median overall survival of {fmtDays(r.medianHigh)} versus {fmtDays(r.medianLow)} for
      low {r.gene} (log-rank χ² = {r.logRank.chi2.toFixed(1)}, {formatPInline(r.logRank.p)}; hazard ratio high vs low {r.hrGroup.toFixed(2)}, 95% CI{' '}
      {r.hrGroupCI[0].toFixed(2)} to {r.hrGroupCI[1].toFixed(2)}).{' '}
      {r.logRank.p >= 0.05
        ? `This difference is not statistically significant, so this cohort does not show that ${r.gene} expression is associated with survival.`
        : 'The difference is nominally significant at this one exploratory cutpoint.'}
      {(r.hrGroup > 1) !== ((r.medianHigh ?? Infinity) < (r.medianLow ?? Infinity)) &&
        ' The hazard ratio and the medians point in opposite directions because the curves cross.'}
    </p>
  );
};

/** The same sentence for the second group. */
export const SecondGroupResult = () => {
  const r = useGroup('tcga');
  if (!r) return null;
  return (
    <p className="text-[15px] leading-relaxed">
      In a second, separate group of {r.n} TCGA patients ({r.events} deaths), the same test gave {fmtDays(r.medianHigh)} for high {r.gene} versus {fmtDays(r.medianLow)} for low
      ({formatPInline(r.logRank.p)}; hazard ratio {r.hrGroup.toFixed(2)}, 95% CI {r.hrGroupCI[0].toFixed(2)} to {r.hrGroupCI[1].toFixed(2)}).{' '}
      {r.logRank.p >= 0.05 ? 'Not statistically significant here either.' : 'This one is nominally significant.'}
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

