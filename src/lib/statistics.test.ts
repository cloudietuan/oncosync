import { describe, it, expect } from 'vitest';
import {
  lnGamma, chiSquareSf, normalTwoSidedP, tTwoSidedP, betaInc,
  jStat, quantile, welchTTest,
  kaplanMeier, kmMedian, survivalAt, numberAtRisk, censorTimes,
  logRankTest, coxPH, coxFit, coxMultivariate,
  mulberry32, resample, percentileCI,
} from './statistics';

// Classic AML maintenance-chemotherapy data (Miller 1981; `aml` in R's survival package).
const amlMaint = { t: [9, 13, 13, 18, 23, 28, 31, 34, 45, 48, 161], e: [1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0] };
const amlNon = { t: [5, 5, 8, 8, 12, 16, 23, 27, 30, 33, 43, 45], e: [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1] };

describe('distribution functions', () => {
  it('lnGamma matches factorials', () => {
    expect(lnGamma(5)).toBeCloseTo(Math.log(24), 10);
    expect(lnGamma(0.5)).toBeCloseTo(Math.log(Math.sqrt(Math.PI)), 10);
  });
  it('chi-square upper tail matches critical values', () => {
    expect(chiSquareSf(3.841459, 1)).toBeCloseTo(0.05, 5);
    expect(chiSquareSf(5.991465, 2)).toBeCloseTo(0.05, 5);
    expect(chiSquareSf(6.634897, 1)).toBeCloseTo(0.01, 5);
    expect(chiSquareSf(0, 1)).toBe(1);
  });
  it('normal two-sided p matches 1.96', () => {
    expect(normalTwoSidedP(1.959964)).toBeCloseTo(0.05, 5);
    expect(normalTwoSidedP(-2.575829)).toBeCloseTo(0.01, 5);
  });
  it('t two-sided p matches t-table', () => {
    expect(tTwoSidedP(2.228139, 10)).toBeCloseTo(0.05, 5);
    expect(tTwoSidedP(2.570582, 5)).toBeCloseTo(0.05, 5);
    expect(tTwoSidedP(0, 7)).toBeCloseTo(1, 10);
  });
  it('incomplete beta symmetric case', () => {
    expect(betaInc(0.5, 2, 2)).toBeCloseTo(0.5, 10);
  });
});

describe('descriptive statistics', () => {
  it('mean, sample SD, type-7 quantile', () => {
    expect(jStat.mean([1, 2, 3, 4])).toBe(2.5);
    expect(jStat.stdev([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.13809, 4);
    expect(quantile([1, 2, 3, 4], 0.25)).toBeCloseTo(1.75, 10);
    expect(jStat.median([5, 1, 3])).toBe(3);
  });
  it('pearson r and t-based p-value', () => {
    const { r, p } = jStat.pearson([1, 2, 3, 4, 5], [2, 4, 5, 4, 5]);
    expect(r).toBeCloseTo(0.774597, 5);
    expect(p).toBeCloseTo(0.1240, 3);
  });
  it('pearson handles constant input', () => {
    expect(jStat.pearson([1, 1, 1], [1, 2, 3])).toMatchObject({ r: 0, p: 1 });
  });
  it('welch t-test statistic and df', () => {
    const w = welchTTest([1, 2, 3, 4, 5], [2, 4, 6, 8, 10]);
    expect(w.t).toBeCloseTo(-1.897367, 5);
    expect(w.df).toBeCloseTo(5.882353, 5);
    expect(w.p).toBeGreaterThan(0.1);
    expect(w.p).toBeLessThan(0.12);
  });
});

describe('Kaplan–Meier', () => {
  const t = [1, 2, 2, 3, 4, 5];
  const e = [1, 1, 0, 1, 0, 1];
  const km = kaplanMeier(t, e);
  it('product-limit steps with ties and censoring', () => {
    expect(km.map((p) => p.t)).toEqual([0, 1, 2, 3, 5]);
    expect(km[1].S).toBeCloseTo(5 / 6, 10);
    expect(km[2].S).toBeCloseTo((5 / 6) * (4 / 5), 10);
    expect(km[3].S).toBeCloseTo((5 / 6) * (4 / 5) * (2 / 3), 10);
    expect(km[4].S).toBe(0);
    expect(km[2]).toMatchObject({ nRisk: 5, nEvent: 1, nCensor: 1 });
  });
  it('confidence limits bracket the estimate', () => {
    km.slice(1, 4).forEach((p) => {
      expect(p.lower).toBeLessThan(p.S);
      expect(p.upper).toBeGreaterThan(p.S);
      expect(p.lower).toBeGreaterThanOrEqual(0);
      expect(p.upper).toBeLessThanOrEqual(1);
    });
  });
  it('median, S(t), at-risk and censor times', () => {
    expect(kmMedian(km)).toBe(3);
    expect(survivalAt(km, 2.5)).toBeCloseTo(4 / 6, 10);
    expect(numberAtRisk(t, [0, 2, 4, 6])).toEqual([6, 5, 2, 0]);
    expect(censorTimes(t, e)).toEqual([2, 4]);
  });
  it('median is null when not reached and missing times are dropped', () => {
    const k = kaplanMeier([10, null, 20, 30], [1, 1, 0, 0]);
    expect(k[0].nRisk).toBe(3);
    expect(kmMedian(k)).toBeNull();
  });
  it('AML maintained-group median is 31 weeks', () => {
    expect(kmMedian(kaplanMeier(amlMaint.t, amlMaint.e))).toBe(31);
    expect(kmMedian(kaplanMeier(amlNon.t, amlNon.e))).toBe(23);
  });
});

describe('log-rank test', () => {
  it('hand-computed small example', () => {
    const lr = logRankTest([1, 3], [1, 1], [2, 4], [1, 1]);
    expect(lr.expected[0]).toBeCloseTo(4 / 3, 10);
    expect(lr.chi2).toBeCloseTo((2 / 3) ** 2 / (0.25 + 2 / 9 + 0.25), 10);
  });
  it('matches survdiff on the AML data (chisq 3.4, p 0.065)', () => {
    const lr = logRankTest(amlMaint.t, amlMaint.e, amlNon.t, amlNon.e);
    expect(lr.observed).toEqual([7, 11]);
    expect(lr.expected[0]).toBeCloseTo(10.69, 2);
    expect(lr.expected[1]).toBeCloseTo(7.31, 2);
    expect(lr.chi2).toBeCloseTo(3.4, 1);
    expect(lr.p).toBeCloseTo(0.065, 2);
  });
  it('is symmetric in group order', () => {
    const a = logRankTest(amlMaint.t, amlMaint.e, amlNon.t, amlNon.e);
    const b = logRankTest(amlNon.t, amlNon.e, amlMaint.t, amlMaint.e);
    expect(a.chi2).toBeCloseTo(b.chi2, 10);
  });
  it('identical groups give chi2 0, p 1', () => {
    const lr = logRankTest([1, 2, 3], [1, 1, 1], [1, 2, 3], [1, 1, 1]);
    expect(lr.chi2).toBeCloseTo(0, 10);
    expect(lr.p).toBeCloseTo(1, 10);
  });
});

describe('Cox proportional hazards', () => {
  const times = [...amlMaint.t, ...amlNon.t];
  const events = [...amlMaint.e, ...amlNon.e];
  const x = [...amlMaint.t.map(() => 0), ...amlNon.t.map(() => 1)];
  it('AML: non-maintained vs maintained (Breslow ties)', () => {
    const fit = coxFit(times, events, x.map((v) => [v]));
    expect(fit.converged).toBe(true);
    // R coxph(..., ties="breslow"): coef ≈ 0.904, se ≈ 0.512
    expect(fit.beta[0]).toBeCloseTo(0.904, 2);
    expect(fit.se[0]).toBeCloseTo(0.512, 2);
    expect(fit.p[0]).toBeGreaterThan(0.05);
    expect(fit.p[0]).toBeLessThan(0.1);
  });
  it('null covariate gives HR ≈ 1', () => {
    const r = coxPH([5, 8, 12, 20, 25, 30], [1, 1, 1, 1, 1, 1], [1, 2, 1, 2, 1, 2]);
    expect(r.ci[0]).toBeLessThan(1);
    expect(r.ci[1]).toBeGreaterThan(1);
  });
  it('coxPH reports HR per SD and is invariant to scaling x', () => {
    const a = coxPH(times, events, x);
    const b = coxPH(times, events, x.map((v) => v * 10 + 3));
    expect(a.hr).toBeCloseTo(b.hr, 8);
    expect(a.ci[0]).toBeLessThan(a.hr);
    expect(a.ci[1]).toBeGreaterThan(a.hr);
  });
  it('multivariable model: adding an independent noise covariate barely moves the HR', () => {
    const rand = mulberry32(1);
    const noise = times.map(() => rand());
    const res = coxMultivariate(times, events, { group: x, noise }, []);
    expect(res.group.hr).not.toBeNull();
    expect(res.group.n).toBe(23);
    expect(Math.log(res.group.hr!)).toBeGreaterThan(0.5);
    expect(Math.log(res.group.hr!)).toBeLessThan(1.4);
  });
  it('multivariable model returns nulls when too few complete cases', () => {
    const res = coxMultivariate([1, 2, 3], [1, 1, 1], { a: [1, 2, 3], b: [3, 1, 2] });
    expect(res.a.hr).toBeNull();
  });
});

describe('resampling', () => {
  it('mulberry32 is deterministic and in [0,1)', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 100; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it('resample keeps length and draws from the source', () => {
    const src = [1, 2, 3, 4, 5];
    const r = resample(src, mulberry32(7));
    expect(r).toHaveLength(5);
    r.forEach((v) => expect(src).toContain(v));
  });
  it('percentile CI uses 2.5% and 97.5% quantiles', () => {
    const v = Array.from({ length: 101 }, (_, i) => i);
    const [lo, hi] = percentileCI(v);
    expect(lo).toBeCloseTo(2.5, 10);
    expect(hi).toBeCloseTo(97.5, 10);
  });
});
