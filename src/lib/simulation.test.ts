import { describe, it, expect } from 'vitest';
import { runVaccineBootstrap, histogram, DEFAULT_SIM_PARAMS, type SimPatient } from './simulation';

const cohort: SimPatient[] = Array.from({ length: 30 }, (_, i) => ({
  time: 100 + i * 30,
  event: i % 7 === 0 ? 0 : 1,
  apoc1: (i * 37) % 30,
}));

describe('runVaccineBootstrap', () => {
  it('is reproducible for a fixed seed', () => {
    const a = runVaccineBootstrap(cohort, { ...DEFAULT_SIM_PARAMS, replicates: 200 });
    const b = runVaccineBootstrap(cohort, { ...DEFAULT_SIM_PARAMS, replicates: 200 });
    expect(a.deltas).toEqual(b.deltas);
  });
  it('HR = 1 means no benefit in any replicate', () => {
    const r = runVaccineBootstrap(cohort, { ...DEFAULT_SIM_PARAMS, hazardRatio: 1, replicates: 100 });
    expect(r.deltas.every((d) => d === 0)).toBe(true);
  });
  it('stronger assumed effect gives a larger mean benefit', () => {
    const weak = runVaccineBootstrap(cohort, { ...DEFAULT_SIM_PARAMS, hazardRatio: 0.9, replicates: 300 });
    const strong = runVaccineBootstrap(cohort, { ...DEFAULT_SIM_PARAMS, hazardRatio: 0.5, replicates: 300 });
    expect(strong.mean).toBeGreaterThan(weak.mean);
    expect(strong.ci[0]).toBeLessThanOrEqual(strong.ci[1]);
  });
  it('histogram counts every value', () => {
    const h = histogram([1, 2, 2, 3, 10], 4);
    expect(h.reduce((s, b) => s + b.count, 0)).toBe(5);
  });
});
