import { describe, it, expect } from 'vitest';
import { formatP, formatPInline, pStars } from './format';

describe('formatP', () => {
  it('never prints 0.0000', () => {
    expect(formatP(0)).toBe('< 0.001');
    expect(formatP(1e-12)).toBe('< 0.001');
    expect(formatP(0.00049)).toBe('< 0.001');
  });
  it('uses three decimals otherwise', () => {
    expect(formatP(0.001)).toBe('0.001');
    expect(formatP(0.04234)).toBe('0.042');
    expect(formatP(0.5)).toBe('0.500');
  });
  it('caps values near 1', () => {
    expect(formatP(1)).toBe('> 0.999');
    expect(formatP(0.9996)).toBe('> 0.999');
  });
  it('handles missing values', () => {
    expect(formatP(NaN)).toBe('—');
    expect(formatP(null)).toBe('—');
    expect(formatP(undefined)).toBe('—');
  });
  it('inline form and stars', () => {
    expect(formatPInline(0.0001)).toBe('p < 0.001');
    expect(formatPInline(0.0312)).toBe('p = 0.031');
    expect(pStars(0.0005)).toBe('***');
    expect(pStars(0.2)).toBe('ns');
  });
});
