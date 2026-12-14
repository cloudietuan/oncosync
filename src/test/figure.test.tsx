import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import KMFigure from '@/components/vax/KMFigure';
import Analysis from '@/components/vax/Analysis';
import { computeKMFigure } from '@/lib/kmAnalysis';
import type { ClinicalRecord } from '@/data/gse62452';
import { GSE62452_GENES, GSE62452_SAMPLES, GSE62452_EXPR, GSE62452_CLIN } from '@/data/gse62452';

const realExpr = { genes: GSE62452_GENES, samples: GSE62452_SAMPLES, values: GSE62452_EXPR };
const noop = () => {};

// Synthetic cohort with censoring so censor marks have something to show.
const samples = Array.from({ length: 12 }, (_, i) => `S${i}`);
const synthExpr = { genes: ['G1'], samples, values: [samples.map((_, i) => i)] };
const synthClin: ClinicalRecord[] = samples.map((s, i) => ({
  sample_id: s, time_to_event_days: 100 + i * 50, event: i % 3 === 0 ? 0 : 1, age: null, sex: null, stage: null,
}));

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

describe('computeKMFigure', () => {
  it('splits at the median and collects censor marks per group', () => {
    const d = computeKMFigure(synthExpr, synthClin, { gene: 'G1', cutoff: 'median', percentile: 50 })!;
    expect(d.n).toBe(12);
    expect(d.highN + d.lowN).toBe(12);
    expect(d.censored).toBe(4);
    expect(d.censHigh.length + d.censLow.length).toBe(4);
    expect(d.atRisk.high[0] + d.atRisk.low[0]).toBe(12);
  });
});

describe('KMFigure', () => {
  it('shows censor legend with count and the number-at-risk table', () => {
    const d = computeKMFigure(synthExpr, synthClin, { gene: 'G1', cutoff: 'median', percentile: 50 })!;
    render(<KMFigure data={d} showCI title="t" provenance="simulated" />);
    expect(screen.getByTestId('km-legend').textContent).toMatch(/Censored \(n=4\)/);
    expect(screen.getByText(/Number at risk/)).toBeInTheDocument();
    expect(screen.getByText(/OncoSync Demo 26Q1 r1/)).toBeInTheDocument();
  });

  it('never prints p = 0.0000', () => {
    const d = computeKMFigure(realExpr, GSE62452_CLIN, { gene: 'APOC1', cutoff: 'median', percentile: 50 })!;
    const { container } = render(<KMFigure data={d} showCI title="t" provenance="gse62452" />);
    expect(container.textContent).not.toMatch(/0\.0000/);
  });
});

describe('Reproduce this figure', () => {
  it('reads the KM config from URL params and resets to documented defaults', () => {
    window.history.replaceState(null, '', '/?tab=3&gene=APOC1&cut=percentile&pct=30&ci=0');
    render(<Analysis expr={realExpr} setExpr={noop} clin={GSE62452_CLIN} setClin={noop} />);
    expect(screen.getByText(/Settings differ from the documented defaults/)).toBeInTheDocument();
    expect(window.location.search).toMatch(/pct=30/);
    fireEvent.click(screen.getByRole('button', { name: /Use documented defaults/ }));
    expect(screen.getByText(/Showing the documented default configuration/)).toBeInTheDocument();
    expect(window.location.search).toMatch(/cut=median/);
    expect(window.location.search).toMatch(/ci=1/);
  });
});
