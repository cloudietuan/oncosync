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

  it('reports non-estimable Cox fits instead of a clamped HR', () => {
    render(<Analysis expr={expr} setExpr={noop} clin={GSE62452_CLIN} setClin={noop} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Cox Regression' }));
    expect(screen.getByText(/Hazard ratio not estimable/)).toBeInTheDocument();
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
  it('has a single h1 and links to methods', () => {
    render(<MemoryRouter><Landing /></MemoryRouter>);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('link', { name: /methods/i }).length).toBeGreaterThan(0);
  });
});
