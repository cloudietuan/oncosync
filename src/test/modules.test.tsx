import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Analysis from '@/components/vax/Analysis';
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

describe('Methods & Sources', () => {
  it('states the clinical-use disclaimer and cites the GEO accession', () => {
    render(<MethodsSources />);
    expect(screen.getByText(/Educational project. Not for clinical use./)).toBeInTheDocument();
    expect(screen.getAllByText(/GSE62452/).length).toBeGreaterThan(0);
    expect(screen.getByText(/CTCAE\) Version 5.0/)).toBeInTheDocument();
  });
});

describe('Landing', () => {
  it('is the story page: one h1, five chapters, named team photo and the study brief', async () => {
    render(<MemoryRouter><Landing /></MemoryRouter>);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Three of us/);
    expect(screen.getByText(/We're Anthony, Joshua and John/)).toBeInTheDocument();
    const brief = screen.getAllByRole('link', { name: /Study brief/ });
    expect(brief.some(a => a.getAttribute('href') === '#study-brief')).toBe(true);
    for (const name of ['Question', 'The result', 'Limitations', 'Methods and downloads']) {
      expect(screen.getByRole('heading', { level: 3, name })).toBeInTheDocument();
    }
    expect(screen.getByText(/log-rank χ²/)).toBeInTheDocument();
    expect(screen.getByText(/Left to right: Anthony Zhu, Joshua John, John Vu/)).toBeInTheDocument();
    expect(screen.getByAltText(/ISEF 2023 booth/)).toBeInTheDocument();
    expect(screen.queryByText(/Science Fair Club/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Start in 9th grade' }).getAttribute('href')).toBe('#grade-9');

    // One year at a time, picked from five doors
    const year = (name: RegExp) => fireEvent.click(screen.getByRole('tab', { name }));
    const chosen = (name: RegExp) => expect(screen.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByRole('tab')).toHaveLength(5);
    chosen(/Freshman/);
    expect(screen.getByText(/advanced to ISEF/)).toBeInTheDocument();
    year(/Sophomore/);
    expect(screen.queryByText(/advanced to ISEF/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Eco-Drive poster/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Take the car apart/ }));
    expect(screen.getByRole('button', { name: /Eco-Drive poster/ })).toBeInTheDocument();
    year(/Junior/);
    fireEvent.click(screen.getByRole('button', { name: 'Press key A' }));
    expect(screen.getByText('1.00')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next, senior year/ }));
    chosen(/Senior/);
    fireEvent.click(screen.getByRole('button', { name: /See the poster/ }));
    expect(screen.getByRole('link', { name: /Read the data book/ }).getAttribute('href')).toMatch(/science-fair\/oncosync-data-book\.pdf$/);
    expect(screen.getByRole('button', { name: /poster full size/ })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('tab', { name: /Senior/ }), { key: 'ArrowRight' });
    chosen(/After the fair/);
    const explore = screen.getByRole('link', { name: /Try it in the app/ });
    expect(explore.getAttribute('href')).toMatch(/tab=3/);
    expect(explore.getAttribute('href')).toMatch(/gene=APOC1/);
    expect(screen.getByText(/None of them shows a clear link/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Group 2 · TCGA-PAAD: hazard ratio 0.79/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /See the survival curves/ }));
    // KM figure (lazy) renders its legend and risk table
    expect(await screen.findByTestId('km-legend')).toBeInTheDocument();
    expect(screen.getByText(/Number at risk/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Group 2/ }));
    expect(await screen.findByText(/High APOC1 \(n=76\)/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /methods/i }).length).toBeGreaterThan(0);
  });
});
