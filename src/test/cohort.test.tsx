import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CohortPlayer, allSplits } from '@/components/landing/CohortPlayer';
import { useDefaultKM } from '@/components/landing/LandingKMText';
import qbeta from '@/data/qbeta-1qbe.json';

const Player = () => { const r = useDefaultKM(); return r ? <CohortPlayer r={r} /> : null; };

describe('Cohort player', () => {
  it('opens on the median split with the same p as the main figure, and recomputes when the cutoff moves', () => {
    render(<Player />);
    expect(screen.getByTestId('cohort-p').textContent).toBe('0.221');
    fireEvent.change(screen.getByRole('slider', { name: /Cutoff between/ }), { target: { value: '0' } });
    expect(screen.getByTestId('cohort-p').textContent).not.toBe('0.221');
    fireEvent.click(screen.getByRole('button', { name: /Back to the median/ }));
    expect(screen.getByTestId('cohort-p').textContent).toBe('0.221');
  });
  it('never splits tied values and keeps at least 5 per group', () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ i, x: i < 6 ? 2 : 1, c: { sample_id: `${i}`, time_to_event_days: 10 + i, event: 1, age: null, sex: null, stage: null } }));
    expect(allSplits(rows).map(s => s.k)).toEqual([6]);
  });
});

describe('Qβ structure', () => {
  it('is the 180-copy capsid from PDB 1QBE', () => {
    expect((qbeta.ops.length / 9) * qbeta.chains.length).toBe(180);
    expect(qbeta.ca.length / 3).toBe(qbeta.chains.reduce((a, b) => a + b, 0));
  });
});
