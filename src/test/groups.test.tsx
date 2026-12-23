import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DEATHS, GROUPS, PATIENTS_CHECKED, analyseGroup, combined } from '@/components/landing/groups';
import { GroupSwitch, PatientGroups } from '@/components/landing/PatientGroups';
import { COHORTS } from '@/data/cohorts';

/** Worked out separately in Python from the same files: median days low/high, log-rank p, hazard ratio, 95% range. */
const PYTHON = {
  gse71729: { n: 123, d: 83, med: [578, 487], p: 0.595531096, hr: 1.1222039542, ci: [0.7272337481, 1.7316876698] },
  gse57495: { n: 63, d: 42, med: [862, 610], p: 0.4614326194, hr: 1.2574030060, ci: [0.6826490977, 2.3160688631] },
  gse79668: { n: 51, d: 45, med: [629, 424], p: 0.4937342368, hr: 1.2272947921, ci: [0.6819873543, 2.2086223407] },
  emtab6134: { n: 288, d: 181, med: [817, 767], p: 0.8859722951, hr: 0.9788797248, ci: [0.7310359247, 1.3107502424] },
} as const;

describe('patient groups', () => {
  it.each(Object.entries(PYTHON))('%s matches the separate Python run', (key, want) => {
    const r = analyseGroup(key as keyof typeof PYTHON)!;
    expect([r.n, r.events]).toEqual([want.n, want.d]);
    expect([r.medianLow, r.medianHigh]).toEqual(want.med);
    expect(r.logRank.p).toBeCloseTo(want.p, 6);
    expect(r.hrGroup).toBeCloseTo(want.hr, 5);
    r.hrGroupCI.forEach((v, i) => expect(v).toBeCloseTo(want.ci[i], 5));
  });

  it('counts 741 patients once each', () => {
    expect(PATIENTS_CHECKED).toBe(741);
    expect(DEATHS).toBe(GROUPS.reduce((a, g) => a + analyseGroup(g.key)!.events, 0));
    for (const c of Object.values(COHORTS)) {
      expect(new Set(c.clin.map(x => x.sample_id)).size).toBe(c.clin.length);
      expect(c.clin.every(x => x.time_to_event_days > 0 && (x.event === 0 || x.event === 1))).toBe(true);
      expect(c.expr.values[0].every(Number.isFinite)).toBe(true);
    }
  });

  it('says no group shows a clear link only while that is true', () => {
    for (const g of GROUPS) {
      const r = analyseGroup(g.key)!;
      expect(r.logRank.p).toBeGreaterThan(0.05);
      expect(r.hrGroupCI[0]).toBeLessThan(1); expect(r.hrGroupCI[1]).toBeGreaterThan(1);
    }
    const all = combined();
    expect(all.ci[0]).toBeLessThan(1); expect(all.ci[1]).toBeGreaterThan(1);
  });

  it('switches group from the buttons and from the chart', () => {
    const pick = vi.fn();
    render(<><GroupSwitch value="tcga" onChange={pick} /><PatientGroups active="tcga" onPick={pick} /></>);
    fireEvent.click(screen.getByRole('button', { name: /^Group 6/ }));
    fireEvent.click(screen.getByRole('button', { name: /Show Group 3 above.*p value 0.596/ }));
    expect(pick.mock.calls.map(c => c[0])).toEqual(['emtab6134', 'gse71729']);
  });
});
