/**
 * Number formatting for statistical output.
 *
 * p-values follow common reporting guidance (e.g. APA / NEJM style): never print
 * "0.0000"; values below 0.001 are shown as "< 0.001"; values that round to 1
 * are shown as "> 0.999".
 */
export const formatP = (p: number | null | undefined): string => {
  if (p == null || !Number.isFinite(p)) return '—';
  if (p < 0) return '—';
  if (p < 0.001) return '< 0.001';
  if (p > 0.999) return '> 0.999';
  return p.toFixed(3);
};

/** "p = 0.042" or "p < 0.001", for inline text. */
export const formatPInline = (p: number | null | undefined): string => {
  const s = formatP(p);
  if (s === '—') return 'p = —';
  return s.startsWith('<') || s.startsWith('>') ? `p ${s}` : `p = ${s}`;
};

/** Significance stars for tables (unadjusted). */
export const pStars = (p: number | null | undefined): string => {
  if (p == null || !Number.isFinite(p)) return '—';
  return p < 0.001 ? '***' : p < 0.01 ? '**' : p < 0.05 ? '*' : 'ns';
};
