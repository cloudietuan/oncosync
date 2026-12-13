import { describe, it, expect } from 'vitest';
import {
  DEFAULT_KM_CONFIG, DEFAULT_SIM_CONFIG, kmToParams, kmFromParams, simToParams, simFromParams, isDefaultKM, isDefaultSim,
} from './figureConfig';

describe('KM config URL round-trip', () => {
  it('round-trips defaults and custom percentiles', () => {
    expect(kmFromParams(new URLSearchParams(kmToParams(DEFAULT_KM_CONFIG)))).toEqual(DEFAULT_KM_CONFIG);
    const c = { gene: 'CD8A', cutoff: 'percentile' as const, percentile: 33, ci: false };
    expect(kmFromParams(new URLSearchParams(kmToParams(c)))).toEqual(c);
  });
  it('falls back to defaults and clamps bad input', () => {
    const c = kmFromParams(new URLSearchParams('cut=bogus&pct=500'));
    expect(c.cutoff).toBe('median');
    expect(c.percentile).toBe(90);
    expect(isDefaultKM(kmFromParams(new URLSearchParams('')))).toBe(true);
  });
});

describe('simulation config URL round-trip', () => {
  it('round-trips defaults', () => {
    const back = simFromParams(new URLSearchParams(simToParams(DEFAULT_SIM_CONFIG)));
    expect(back).toEqual(DEFAULT_SIM_CONFIG);
    expect(isDefaultSim(back)).toBe(true);
  });
  it('rejects out-of-range values', () => {
    const s = simFromParams(new URLSearchParams('hr=5&ph=-1&reps=7&seed=abc'));
    expect(s.hazardRatio).toBe(1);
    expect(s.pHigh).toBe(0);
    expect(s.replicates).toBe(DEFAULT_SIM_CONFIG.replicates);
    expect(s.seed).toBe(DEFAULT_SIM_CONFIG.seed);
  });
});
