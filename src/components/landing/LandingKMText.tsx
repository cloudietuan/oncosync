import { Download, FileJson } from 'lucide-react';
import { kmFigureCsv, type KMFigureData } from '@/lib/kmAnalysis';
import { DEFAULT_KM_CONFIG } from '@/lib/figureConfig';
import { DATASETS, provenanceLine } from '@/data/provenance';
import { formatPInline } from '@/lib/format';
import { GROUPS, analyseGroup, combined, useGroup } from './groups';

const download = (content: string, type: string, name: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000); // Safari cancels the save if this runs straight away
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

/** The other groups in one table, computed live. */
export const OtherGroupsResult = () => {
  const all = combined();
  return (
    <>
      <p className="text-[15px] leading-relaxed">The same test on five more separate groups:</p>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Results for the other patient groups, scrollable">
        <table className="w-full text-[13px] tabular-nums max-lg:[&_:is(th,td)]:!pl-0 max-lg:[&_:is(th,td)]:!pr-2 max-lg:[&_:is(th,td):last-child]:!pr-0 max-lg:[&_th]:!normal-case max-lg:[&_th]:!tracking-normal">
          <thead><tr>{['Study', 'Patients', 'Hazard ratio (95% CI)', 'p'].map(h => <th key={h} scope="col" className="py-1.5 pr-3 text-left font-medium text-foreground">{h}</th>)}</tr></thead>
          <tbody>
            {GROUPS.slice(1).map(g => {
              const r = analyseGroup(g.key)!;
              return <tr key={g.key} className="border-t border-foreground/10"><td className="whitespace-nowrap py-1.5 pr-3">{g.source}</td><td className="pr-3">{r.n}</td><td className="py-1.5 pr-3">{r.hrGroup.toFixed(2)} <span className="whitespace-nowrap">({r.hrGroupCI[0].toFixed(2)} to {r.hrGroupCI[1].toFixed(2)})</span></td><td>{r.logRank.p.toFixed(3)}</td></tr>;
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[15px] leading-relaxed">None is statistically significant. Averaging the six results gives a hazard ratio of {all.hr.toFixed(2)} (95% CI {all.ci[0].toFixed(2)} to {all.ci[1].toFixed(2)}).</p>
    </>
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

