import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Analysis from '@/components/vax/Analysis';
import Simulation from '@/components/vax/Simulation';
import MethodsSources from '@/components/vax/MethodsSources';
import Landing from '@/pages/Landing';
import { GSE62452_GENES, GSE62452_SAMPLES, GSE62452_EXPR, GSE62452_CLIN } from '@/data/gse62452';

const expr = { genes: GSE62452_GENES, samples: GSE62452_SAMPLES, values: GSE62452_EXPR };
const noop = () => {};

describe('Expression Analysis', () => {
  it('renders KM summary, at-risk table and responds to the cutoff slider', () => {
    render(<Analysis expr={expr} setExpr={noop} clin={GSE62452_CLIN} setClin={noop} />);
    expect(screen.getByText(/Number at risk/)).toBeInTheDocument();
    expect(screen.getAllByText(/Log-rank χ²/).length).toBeGreaterThan(0);
    const slider = screen.getByRole('slider', { name: /Custom cutoff percentile/ });
    fireEvent.change(slider, { target: { value: '30' } });
    expect(screen.getByText(/not adjusted for cutpoint selection/)).toBeInTheDocument();
  });

  it('flags separation in a deliberately ordered test fixture', () => {
    window.history.replaceState(null, '', '/?tab=3&gene=APOC1&cut=median');
    const samples = Array.from({ length: 20 }, (_, i) => 'test-' + i);
    const ordered = samples.map((sample_id, i) => ({
      sample_id, time_to_event_days: 20 - i, event: 1, age: null, sex: null, stage: null,
    }));
    render(<Analysis expr={{samples, genes: ['APOC1'], values: [samples.map((_, i) => i)]}}
      setExpr={noop} clin={ordered} setClin={noop} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Cox Regression' }));
    expect(screen.getByText(/Hazard ratio not estimable/)).toBeInTheDocument();
  });

  it('reproduces the GEO high vs low group hazard ratio', () => {
    window.history.replaceState(null, '', '/?tab=3&gene=APOC1&cut=median');
    render(<Analysis expr={expr} setExpr={noop} clin={GSE62452_CLIN} setClin={noop} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Cox Regression' }));
    expect(screen.getByText('1.453')).toBeInTheDocument();
  });
});

describe('VLP Simulation', () => {
  it('runs the bootstrap immediately with labelled assumptions', () => {
    render(<Simulation expr={expr} clin={GSE62452_CLIN} />);
    expect(screen.getByText(/Hypothetical model, not a prediction/)).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: /Responder hazard ratio/ })).toBeInTheDocument();
    expect(screen.getByText(/Mean Δ median OS/)).toBeInTheDocument();
  });
});

describe('Methods & Sources', () => {
  it('states the clinical-use disclaimer and cites the GEO accession', () => {
    render(<MethodsSources />);
    expect(screen.getByText(/Research prototype. Not for clinical use./)).toBeInTheDocument();
    expect(screen.getAllByText(/GSE62452/).length).toBeGreaterThan(0);
    expect(screen.getByText(/CTCAE\) Version 5.0/)).toBeInTheDocument();
  });
});

describe('Landing', () => {
  it('is a research-project page: one h1, two CTAs, flow sections and a contribution placeholder', async () => {
    render(<MemoryRouter><Landing /></MemoryRouter>);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/APOC1/);
    expect(screen.getByText(/research prototype, exploratory analysis of public tumour data/)).toBeInTheDocument();
    const brief = screen.getAllByRole('link', { name: /Study brief/ });
    expect(brief.some(a => a.getAttribute('href') === '#study-brief')).toBe(true);
    const explore = screen.getByRole('link', { name: /Explore example/ });
    expect(explore.getAttribute('href')).toMatch(/tab=3/);
    expect(explore.getAttribute('href')).toMatch(/gene=APOC1/);
    for (const name of ['Question', 'One result', 'Limitations', 'Methods and downloads']) {
      expect(screen.getByRole('heading', { level: 3, name })).toBeInTheDocument();
    }
    expect(screen.getByTestId('contribution-placeholder').textContent).toMatch(/to be written by John/i);
    expect(screen.getByText(/log-rank χ²/)).toBeInTheDocument();
    // Hero KM figure (lazy) renders its legend and risk table
    expect(await screen.findByTestId('km-legend')).toBeInTheDocument();
    expect(screen.getByText(/Number at risk/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /methods/i }).length).toBeGreaterThan(0);
  });
});
