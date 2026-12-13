import { useId, type ReactNode } from 'react';
import ProvenanceLabel from './ProvenanceLabel';
import type { DatasetKey } from '@/data/provenance';

interface ChartFigureProps {
  title: ReactNode;
  /** One- or two-sentence plain-text description of what the chart shows (read by screen readers and shown as a caption). */
  summary: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Show the summary visually as well as to assistive tech. */
  showSummary?: boolean;
  /** Dataset release(s) the figure is drawn from. */
  provenance?: DatasetKey | DatasetKey[];
}

/**
 * Accessible wrapper for charts: the SVG is hidden from assistive tech and a
 * text summary is provided instead (WCAG 1.1.1 text alternative).
 */
const ChartFigure = ({ title, summary, actions, children, className = '', showSummary = true, provenance }: ChartFigureProps) => {
  const id = useId();
  return (
    <figure className={`vax-card min-w-0 ${className}`} aria-labelledby={`${id}-t`} aria-describedby={`${id}-d`}>
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <h3 id={`${id}-t`} className="font-semibold text-sm flex items-center gap-2">
          {title}
        </h3>
        {actions}
      </div>
      <div aria-hidden="true" className="min-w-0">
        {children}
      </div>
      <figcaption id={`${id}-d`} className={showSummary ? 'mt-3 text-[12px] leading-relaxed text-muted-foreground' : 'sr-only'}>
        {summary}
      </figcaption>
      {provenance && <ProvenanceLabel dataset={provenance} className="mt-2" />}
    </figure>
  );
};

export default ChartFigure;
