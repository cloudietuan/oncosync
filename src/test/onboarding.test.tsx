import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import StartHere from '@/components/onboarding/StartHere';
import ProductionAccess from '@/pages/ProductionAccess';
import { completeStep, initialOnboarding, ONBOARDING_KEY } from '@/onboarding/useOnboarding';
import { sampleCsv, SAMPLE_NOTICE, samplePdf } from '@/onboarding/sampleExport';
import { WORKLIST, STUDY_RECORDS } from '@/onboarding/fictional';

const renderStart = () => render(<MemoryRouter><StartHere /></MemoryRouter>);

beforeEach(() => localStorage.clear());

describe('onboarding state', () => {
  it('stamps start and finish times and ignores repeated steps', () => {
    let s = initialOnboarding();
    s = completeStep(s, 'nurse', 'open', 3, '2026-12-18T10:00:00Z');
    s = completeStep(s, 'nurse', 'open', 3, '2026-12-18T10:00:05Z');
    expect(s.done.nurse).toEqual(['open']);
    s = completeStep(s, 'nurse', 'confirm', 3, '2026-12-18T10:00:20Z');
    expect(s.finishedAt.nurse).toBeNull();
    s = completeStep(s, 'nurse', 'handoff', 3, '2026-12-18T10:00:40Z');
    expect(s.startedAt.nurse).toBe('2026-12-18T10:00:00Z');
    expect(s.finishedAt.nurse).toBe('2026-12-18T10:00:40Z');
  });
});

describe('fictional records', () => {
  it('never use an ID that could pass for a real record', () => {
    for (const v of WORKLIST) { expect(v.id).toMatch(/^FICT-/); expect(v.lot).toMatch(/^FICT-/); }
    for (const r of STUDY_RECORDS) expect(r.id).toMatch(/^FICT-/);
  });
});

describe('sample exports', () => {
  it('CSV carries the sample notice, dataset, data kind and timestamp', () => {
    const csv = sampleCsv({ title: 'T', dataset: 'fictional', rows: [['Lot', 'FICT-LOT-1, "x"']] }, '2026-12-18T00:00:00Z');
    expect(csv).toContain(SAMPLE_NOTICE);
    expect(csv).toContain('Fictional sample records');
    expect(csv).toContain('# Exported: 2026-12-18T00:00:00Z');
    expect(csv).toContain('Lot,"FICT-LOT-1, ""x"""');
  });

  it('GEO exports say observed public data, not fictional', () => {
    const csv = sampleCsv({ title: 'T', dataset: 'gse62452', rows: [] });
    expect(csv).toContain('NCBI GEO GSE62452');
    expect(csv).toContain('# Data kind: public');
    expect(csv).not.toContain('Fictional');
  });

  it('every CSV row carries a data_type column', () => {
    const f = sampleCsv({ title: 'T', dataset: 'fictional', rows: [['A', 'B']], table: { head: ['x'], body: [['1']] } });
    expect(f).toContain('A,B,FICTIONAL');
    expect(f).toContain('1,FICTIONAL');
    expect(sampleCsv({ title: 'T', dataset: 'gse62452', rows: [['A', 'B']] })).toContain('A,B,OBSERVED');
  });

  it('PDF builds with the watermark', async () => {
    const doc = await samplePdf({ title: 'Sample', dataset: 'fictional', rows: [['A', 'B']], table: { head: ['x'], body: [['1']] } });
    expect(doc.getNumberOfPages()).toBe(1);
  });
});

describe('Start here', () => {
  it('opens with the prototype notice and three roles, no sign-in', () => {
    renderStart();
    expect(screen.getAllByText(/Research prototype\. Not for clinical use\./).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.queryByLabelText(/password|NPI/i)).toBeNull();
  });

  it('physician: GEO result with limitations, review recorded in two clicks', () => {
    renderStart();
    fireEvent.click(screen.getByRole('radio', { name: /Physician/ }));
    const task = screen.getByRole('region', { name: /Physician task/ });
    expect(within(task).getAllByText('NCBI GEO GSE62452').length).toBeGreaterThan(0);
    expect(within(task).queryByText('Fictional sample records')).toBeNull();
    fireEvent.click(within(task).getByRole('button', { name: /Show the \d limitations/ }));
    fireEvent.click(within(task).getByRole('radio', { name: /Not significant/ }));
    expect(screen.getByText('3 of 3')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(ONBOARDING_KEY)!).review.conclusion).toBe('not-significant');
  });

  it('nurse: prefilled documentation, actionable alert, demo handoff that reports nothing', () => {
    renderStart();
    fireEvent.click(screen.getByRole('radio', { name: /Nurse/ }));
    const task = screen.getByRole('region', { name: /Nurse or vaccine administrator task/ });
    expect(within(task).getByText('Fictional sample records')).toBeInTheDocument();
    fireEvent.click(within(task).getByRole('button', { name: 'Open' }));
    expect(within(task).getByText('FICT-LOT-7731')).toBeInTheDocument();
    expect(within(task).queryAllByRole('textbox')).toHaveLength(0);
    fireEvent.click(within(task).getByRole('button', { name: /Confirm documentation/ }));
    const alert = within(task).getByRole('alert');
    expect(within(alert).getByText('Owner')).toBeInTheDocument();
    fireEvent.click(within(alert).getByRole('button', { name: /Hand off/ }));
    expect(within(alert).getByText(/Nothing was reported to VAERS/)).toBeInTheDocument();
  });

  it('coordinator: query resolved from the handoff, record ready for export', () => {
    renderStart();
    fireEvent.click(screen.getByRole('radio', { name: /Research coordinator/ }));
    const task = screen.getByRole('region', { name: /Research coordinator task/ });
    fireEvent.click(within(task).getByRole('button', { name: 'Open query' }));
    fireEvent.click(within(task).getByRole('button', { name: /Accept date/ }));
    fireEvent.click(within(task).getByRole('button', { name: /Mark ready/ }));
    expect(within(task).getByText(/FICT-S-003 is ready for export/)).toBeInTheDocument();
    expect(within(task).getByText('Ready for export: 2')).toBeInTheDocument();
  });

  it('resumes saved progress after a reload', () => {
    const s = completeStep({ ...initialOnboarding(), role: 'coordinator', updatedAt: '2026-12-18T16:00:00Z' }, 'coordinator', 'find', 3);
    localStorage.setItem(ONBOARDING_KEY, JSON.stringify(s));
    renderStart();
    expect(screen.getByText(/Resumed research coordinator: step 2 of 3/)).toBeInTheDocument();
  });
});

describe('Production access', () => {
  it('explains the real path and points to reporting channels without any form', () => {
    render(<MemoryRouter><ProductionAccess /></MemoryRouter>);
    expect(screen.getByText(/Institutional sign-in with MFA/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /VAERS/ })).toHaveAttribute('href', expect.stringContaining('cdc.gov'));
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
  });
});
