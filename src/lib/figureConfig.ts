/**
 * Documented default configurations for the two headline figures, plus
 * round-tripping to URL search params so any view can be shared and reproduced.
 */
import { DEFAULT_SIM_PARAMS, type SimParams } from './simulation';

export type CutoffMethod = 'median' | 'mean' | 'percentile';

export interface KMConfig {
  gene: string;
  cutoff: CutoffMethod;
  /** Percentile 10–90, used when cutoff = 'percentile'. */
  percentile: number;
  ci: boolean;
}

/** The configuration documented in Methods & Sources for the KM figure. */
export const DEFAULT_KM_CONFIG: KMConfig = { gene: 'APOC1', cutoff: 'median', percentile: 50, ci: true };
export const DEFAULT_SIM_CONFIG: SimParams = DEFAULT_SIM_PARAMS;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const num = (s: string | null) => (s == null || s.trim() === '' ? NaN : Number(s));

export const kmToParams = (c: KMConfig): Record<string, string> => ({
  gene: c.gene,
  cut: c.cutoff,
  ...(c.cutoff === 'percentile' ? { pct: String(c.percentile) } : {}),
  ci: c.ci ? '1' : '0',
});

export const kmFromParams = (p: URLSearchParams, base: KMConfig = DEFAULT_KM_CONFIG): KMConfig => {
  const cut = p.get('cut');
  const pct = num(p.get('pct'));
  return {
    gene: p.get('gene')?.trim() || base.gene,
    cutoff: cut === 'median' || cut === 'mean' || cut === 'percentile' ? cut : base.cutoff,
    percentile: Number.isFinite(pct) ? clamp(Math.round(pct), 10, 90) : base.percentile,
    ci: p.has('ci') ? p.get('ci') !== '0' : base.ci,
  };
};

export const simToParams = (s: SimParams): Record<string, string> => ({
  hr: String(s.hazardRatio),
  ph: String(s.pHigh),
  pl: String(s.pLow),
  cp: String(s.cutoffPercentile),
  reps: String(s.replicates),
  seed: String(s.seed),
});

const REPS = [200, 500, 1000, 2000, 5000];

export const simFromParams = (p: URLSearchParams, base: SimParams = DEFAULT_SIM_CONFIG): SimParams => {
  const pick = (k: string, lo: number, hi: number, fallback: number) => {
    const v = num(p.get(k));
    return Number.isFinite(v) ? clamp(v, lo, hi) : fallback;
  };
  const reps = num(p.get('reps'));
  const seed = num(p.get('seed'));
  return {
    hazardRatio: pick('hr', 0.3, 1, base.hazardRatio),
    pHigh: pick('ph', 0, 1, base.pHigh),
    pLow: pick('pl', 0, 1, base.pLow),
    cutoffPercentile: pick('cp', 0.1, 0.9, base.cutoffPercentile),
    replicates: REPS.includes(reps) ? reps : base.replicates,
    seed: Number.isInteger(seed) && seed >= 0 ? seed : base.seed,
  };
};

/** Build a shareable URL for a workspace tab with the given params. */
export const buildShareUrl = (tab: number, params: Record<string, string>, origin = window.location.origin) => {
  const q = new URLSearchParams({ tab: String(tab), ...params });
  return `${origin}/?${q.toString()}`;
};

/** Replace the current URL's query (no navigation, no history entry). */
export const syncUrl = (tab: number, params: Record<string, string>) => {
  if (typeof window === 'undefined') return;
  const q = new URLSearchParams({ tab: String(tab), ...params });
  const next = `${window.location.pathname}?${q.toString()}${window.location.hash}`;
  if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState(window.history.state, '', next);
  }
};

export const isDefaultKM = (c: KMConfig) =>
  c.gene === DEFAULT_KM_CONFIG.gene && c.cutoff === DEFAULT_KM_CONFIG.cutoff && c.ci === DEFAULT_KM_CONFIG.ci &&
  (c.cutoff !== 'percentile' || c.percentile === DEFAULT_KM_CONFIG.percentile);

export const isDefaultSim = (s: SimParams) =>
  (Object.keys(DEFAULT_SIM_CONFIG) as (keyof SimParams)[]).every(k => s[k] === DEFAULT_SIM_CONFIG[k]);
