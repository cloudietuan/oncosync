/**
 * Core statistics used by OncoSync.
 *
 * Everything here is implemented from textbook definitions so it can run in the
 * browser without a stats runtime. Each function documents its method and the
 * assumptions it makes. Unit tests live in src/lib/statistics.test.ts and check
 * results against hand-worked examples and known reference values.
 */

/* ───────────────────────── special functions ───────────────────────── */

/** Natural log of the gamma function (Lanczos approximation, g = 7). */
export const lnGamma = (z: number): number => {
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * z))) - lnGamma(1 - z);
  z -= 1;
  let x = c[0];
  for (let i = 1; i < 9; i++) x += c[i] / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
};

/** Regularized upper incomplete gamma Q(a, x) = 1 - P(a, x). */
export const gammaQ = (a: number, x: number): number => {
  if (x <= 0) return 1;
  if (x < a + 1) {
    // series for P
    let sum = 1 / a;
    let term = sum;
    for (let n = 1; n < 500; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
    }
    const p = sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
    return Math.max(0, Math.min(1, 1 - p));
  }
  // continued fraction for Q (modified Lentz)
  const tiny = 1e-300;
  let b = x + 1 - a;
  let c = 1 / tiny;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return Math.max(0, Math.min(1, Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h));
};

/** Regularized incomplete beta I_x(a, b) (continued fraction, Numerical Recipes). */
export const betaInc = (x: number, a: number, b: number): number => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  const cf = (xx: number, aa: number, bb: number) => {
    const tiny = 1e-300;
    const qab = aa + bb;
    const qap = aa + 1;
    const qam = aa - 1;
    let c = 1;
    let d = 1 - (qab * xx) / qap;
    if (Math.abs(d) < tiny) d = tiny;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m;
      let aa2 = (m * (bb - m) * xx) / ((qam + m2) * (aa + m2));
      d = 1 + aa2 * d;
      if (Math.abs(d) < tiny) d = tiny;
      c = 1 + aa2 / c;
      if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d;
      h *= d * c;
      aa2 = (-(aa + m) * (qab + m) * xx) / ((aa + m2) * (qap + m2));
      d = 1 + aa2 * d;
      if (Math.abs(d) < tiny) d = tiny;
      c = 1 + aa2 / c;
      if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-15) break;
    }
    return h;
  };
  return x < (a + 1) / (a + b + 2) ? (bt * cf(x, a, b)) / a : 1 - (bt * cf(1 - x, b, a)) / b;
};

/** Upper-tail probability of a chi-square distribution with `df` degrees of freedom. */
export const chiSquareSf = (x: number, df: number): number => (x <= 0 ? 1 : gammaQ(df / 2, x / 2));

/** Two-sided p-value for a standard normal z statistic. */
export const normalTwoSidedP = (z: number): number => chiSquareSf(z * z, 1);

/** Two-sided p-value for a Student t statistic with `df` degrees of freedom. */
export const tTwoSidedP = (t: number, df: number): number => {
  if (!Number.isFinite(t)) return 0;
  if (df <= 0) return NaN;
  return betaInc(df / (df + t * t), df / 2, 0.5);
};

/* ───────────────────────── descriptive ───────────────────────── */

const mean = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : NaN);

/** Sample variance (n − 1 denominator). */
const variance = (arr: number[]) => {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return arr.reduce((a, b) => a + (b - m) ** 2, 0) / (arr.length - 1);
};

/** Quantile with linear interpolation (R type 7, the R/NumPy default). `p` in [0, 1]. */
export const quantile = (arr: number[], p: number): number => {
  if (!arr.length) return NaN;
  const s = [...arr].sort((a, b) => a - b);
  const h = (s.length - 1) * Math.min(1, Math.max(0, p));
  const lo = Math.floor(h);
  const hi = Math.ceil(h);
  return s[lo] + (h - lo) * (s[hi] - s[lo]);
};

export interface PearsonResult {
  r: number;
  p: number;
  n: number;
}

export const jStat = {
  mean,
  variance,
  /** Sample standard deviation (n − 1 denominator). */
  stdev: (arr: number[]) => Math.sqrt(variance(arr)),
  median: (arr: number[]) => quantile(arr, 0.5),
  quantile,
  /**
   * Pearson correlation with a two-sided p-value from t = r·√((n−2)/(1−r²)),
   * df = n − 2. Assumes approximately bivariate-normal data and independent samples.
   */
  pearson: (x: number[], y: number[]): PearsonResult => {
    const n = Math.min(x.length, y.length);
    if (n < 3) return { r: NaN, p: NaN, n };
    const mx = mean(x.slice(0, n));
    const my = mean(y.slice(0, n));
    let num = 0;
    let d1 = 0;
    let d2 = 0;
    for (let i = 0; i < n; i++) {
      num += (x[i] - mx) * (y[i] - my);
      d1 += (x[i] - mx) ** 2;
      d2 += (y[i] - my) ** 2;
    }
    if (d1 === 0 || d2 === 0) return { r: 0, p: 1, n };
    const r = Math.max(-1, Math.min(1, num / Math.sqrt(d1 * d2)));
    if (Math.abs(r) === 1) return { r, p: 0, n };
    const t = r * Math.sqrt((n - 2) / (1 - r * r));
    return { r, p: tTwoSidedP(t, n - 2), n };
  },
};

export interface WelchResult {
  t: number;
  df: number;
  p: number;
  meanDiff: number;
}

/** Welch's unequal-variance two-sample t-test (two-sided). */
export const welchTTest = (a: number[], b: number[]): WelchResult => {
  const meanDiff = mean(a) - mean(b);
  if (a.length < 2 || b.length < 2) return { t: NaN, df: NaN, p: NaN, meanDiff };
  const va = variance(a) / a.length;
  const vb = variance(b) / b.length;
  const se = Math.sqrt(va + vb);
  if (se === 0) return { t: 0, df: a.length + b.length - 2, p: 1, meanDiff };
  const t = meanDiff / se;
  const df = (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1));
  return { t, df, p: tTwoSidedP(t, df), meanDiff };
};

/* ───────────────────────── survival ───────────────────────── */

interface SurvObs {
  t: number;
  e: number;
}

/** Drop observations with a missing/invalid time; events are coerced to 0/1. */
const cleanSurv = (times: (number | null)[], events: number[]): SurvObs[] =>
  times
    .map((t, i) => ({ t: t as number, e: events[i] === 1 ? 1 : 0 }))
    .filter((d) => d.t != null && Number.isFinite(d.t) && d.t >= 0);

export interface KMPoint {
  /** Time of the step (event time; 0 for the starting point). */
  t: number;
  /** Kaplan–Meier survival estimate just after time t. */
  S: number;
  /** Lower / upper 95% pointwise confidence limits (log–log transform, Greenwood variance). */
  lower: number;
  upper: number;
  /** Number at risk just before t, events at t, censored at t. */
  nRisk: number;
  nEvent: number;
  nCensor: number;
}

/**
 * Kaplan–Meier product-limit estimator.
 *
 * Tied event times are grouped (S *= 1 − d/n). Censoring at the same time as an
 * event is treated as occurring just after the event (standard convention).
 * Confidence limits use Greenwood's variance with the log(−log S) transform,
 * which keeps limits inside [0, 1] (the default in R's survival::survfit is
 * "log"; "log-log" is the default in SAS and Stata).
 * Observations with a missing time are dropped.
 */
export const kaplanMeier = (times: (number | null)[], events: number[]): KMPoint[] => {
  const data = cleanSurv(times, events).sort((a, b) => a.t - b.t);
  const curve: KMPoint[] = [{ t: 0, S: 1, lower: 1, upper: 1, nRisk: data.length, nEvent: 0, nCensor: 0 }];
  let S = 1;
  let greenwood = 0;
  let atRisk = data.length;
  let i = 0;
  while (i < data.length) {
    const t = data[i].t;
    let d = 0;
    let c = 0;
    while (i < data.length && data[i].t === t) {
      if (data[i].e === 1) d++;
      else c++;
      i++;
    }
    if (d > 0) {
      S *= 1 - d / atRisk;
      if (atRisk > d) greenwood += d / (atRisk * (atRisk - d));
      let lower = S;
      let upper = S;
      if (S > 0 && S < 1) {
        const se = Math.sqrt(greenwood) / Math.abs(Math.log(S));
        lower = Math.pow(S, Math.exp(1.96 * se));
        upper = Math.pow(S, Math.exp(-1.96 * se));
      } else if (S === 0) {
        lower = 0;
        upper = 0;
      }
      curve.push({ t, S, lower, upper, nRisk: atRisk, nEvent: d, nCensor: c });
    }
    atRisk -= d + c;
  }
  return curve;
};

/** Survival estimate S(t) read off a KM step curve. */
export const survivalAt = (curve: KMPoint[], t: number): number => {
  let s = 1;
  for (const p of curve) {
    if (p.t <= t) s = p.S;
    else break;
  }
  return s;
};

/**
 * Median survival: the smallest event time at which S(t) ≤ 0.5.
 * Returns null when the curve never reaches 0.5 ("not reached").
 */
export const kmMedian = (curve: KMPoint[]): number | null => {
  const hit = curve.find((p) => p.S <= 0.5);
  return hit ? hit.t : null;
};

/** Times of censored observations, for drawing censor tick marks. */
export const censorTimes = (times: (number | null)[], events: number[]): number[] =>
  cleanSurv(times, events)
    .filter((d) => d.e === 0)
    .map((d) => d.t)
    .sort((a, b) => a - b);

/** Number of subjects still at risk (time ≥ t) at each requested time. */
export const numberAtRisk = (times: (number | null)[], at: number[]): number[] => {
  const valid = times.filter((t): t is number => t != null && Number.isFinite(t));
  return at.map((t) => valid.filter((v) => v >= t).length);
};

export interface LogRankResult {
  chi2: number;
  p: number;
  df: 1;
  observed: [number, number];
  expected: [number, number];
}

/**
 * Two-group log-rank (Mantel–Cox) test.
 *
 * At each distinct event time with n at risk and d events, group 1's expected
 * count is d·n₁/n and its hypergeometric variance d·(n₁/n)(1 − n₁/n)(n − d)/(n − 1).
 * χ² = (O₁ − E₁)² / V on 1 df. Assumes non-informative censoring; most powerful
 * when hazards are proportional.
 */
export const logRankTest = (
  t1: (number | null)[],
  e1: number[],
  t2: (number | null)[],
  e2: number[],
): LogRankResult => {
  const g1 = cleanSurv(t1, e1).map((d) => ({ ...d, g: 0 }));
  const g2 = cleanSurv(t2, e2).map((d) => ({ ...d, g: 1 }));
  const all = [...g1, ...g2].sort((a, b) => a.t - b.t);
  let n1 = g1.length;
  let n2 = g2.length;
  let O1 = 0;
  let E1 = 0;
  let O2 = 0;
  let E2 = 0;
  let V = 0;
  let i = 0;
  while (i < all.length) {
    const t = all[i].t;
    let d1 = 0;
    let d2 = 0;
    let c1 = 0;
    let c2 = 0;
    while (i < all.length && all[i].t === t) {
      const o = all[i];
      if (o.e === 1) {
        if (o.g === 0) d1++;
        else d2++;
      } else if (o.g === 0) c1++;
      else c2++;
      i++;
    }
    const d = d1 + d2;
    const n = n1 + n2;
    if (d > 0 && n > 0) {
      E1 += (d * n1) / n;
      E2 += (d * n2) / n;
      O1 += d1;
      O2 += d2;
      if (n > 1) V += (d * (n1 / n) * (n2 / n) * (n - d)) / (n - 1);
    }
    n1 -= d1 + c1;
    n2 -= d2 + c2;
  }
  const chi2 = V > 0 ? (O1 - E1) ** 2 / V : 0;
  return { chi2, p: V > 0 ? chiSquareSf(chi2, 1) : 1, df: 1, observed: [O1, O2], expected: [E1, E2] };
};

/* ───────────────────────── Cox proportional hazards ───────────────────────── */

/** Solve A·x = b by Gaussian elimination with partial pivoting. Returns null if singular. */
const solve = (A: number[][], b: number[]): number[] | null => {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (Math.abs(M[piv][c]) < 1e-12) return null;
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
};

/** Matrix inverse via repeated solves. */
const invert = (A: number[][]): number[][] | null => {
  const n = A.length;
  const cols: number[][] = [];
  for (let j = 0; j < n; j++) {
    const e = Array.from({ length: n }, (_, i) => (i === j ? 1 : 0));
    const col = solve(A, e);
    if (!col) return null;
    cols.push(col);
  }
  return Array.from({ length: n }, (_, i) => cols.map((c) => c[i]));
};

export interface CoxFit {
  beta: number[];
  se: number[];
  hr: number[];
  ci: [number, number][];
  p: number[];
  logLik: number;
  logLikNull: number;
  /** Likelihood-ratio test of all coefficients = 0. */
  lrChi2: number;
  lrP: number;
  n: number;
  events: number;
  converged: boolean;
  iterations: number;
}

/**
 * Cox proportional-hazards regression fitted by Newton–Raphson on the
 * Breslow partial likelihood (Breslow handling of tied event times), with
 * step-halving. Standard errors come from the inverse observed information;
 * p-values are Wald tests. Assumes proportional hazards, log-linear covariate
 * effects and non-informative censoring. Rows with missing values must be
 * removed by the caller.
 */
export const coxFit = (times: number[], events: number[], X: number[][], maxIter = 50): CoxFit => {
  const n = times.length;
  const p = X[0]?.length ?? 0;
  // sort by time descending so risk sets accumulate; group ties
  const order = times.map((_, i) => i).sort((a, b) => times[b] - times[a]);
  const T = order.map((i) => times[i]);
  const E = order.map((i) => (events[i] === 1 ? 1 : 0));
  const Z = order.map((i) => X[i]);
  const nEvents = E.reduce((a, b) => a + b, 0);

  const evaluate = (beta: number[]) => {
    let ll = 0;
    const grad = new Array(p).fill(0);
    const info = Array.from({ length: p }, () => new Array(p).fill(0));
    let s0 = 0;
    const s1 = new Array(p).fill(0);
    const s2 = Array.from({ length: p }, () => new Array(p).fill(0));
    let i = 0;
    while (i < n) {
      const t = T[i];
      // add every subject with this time to the risk set first (Breslow)
      let j = i;
      let dCount = 0;
      const sumZd = new Array(p).fill(0);
      let sumEtaD = 0;
      while (j < n && T[j] === t) {
        const eta = Z[j].reduce((s, z, k) => s + z * beta[k], 0);
        const w = Math.exp(eta);
        s0 += w;
        for (let a = 0; a < p; a++) {
          s1[a] += w * Z[j][a];
          for (let b = 0; b < p; b++) s2[a][b] += w * Z[j][a] * Z[j][b];
        }
        if (E[j] === 1) {
          dCount++;
          sumEtaD += eta;
          for (let a = 0; a < p; a++) sumZd[a] += Z[j][a];
        }
        j++;
      }
      if (dCount > 0) {
        ll += sumEtaD - dCount * Math.log(s0);
        for (let a = 0; a < p; a++) {
          grad[a] += sumZd[a] - (dCount * s1[a]) / s0;
          for (let b = 0; b < p; b++) {
            info[a][b] += dCount * (s2[a][b] / s0 - (s1[a] * s1[b]) / (s0 * s0));
          }
        }
      }
      i = j;
    }
    return { ll, grad, info };
  };

  let beta = new Array(p).fill(0);
  let cur = evaluate(beta);
  const logLikNull = cur.ll;
  let converged = false;
  let iterations = 0;
  for (let it = 0; it < maxIter; it++) {
    iterations = it + 1;
    const step = solve(cur.info, cur.grad);
    if (!step) break;
    let scale = 1;
    let next = beta.map((b, k) => b + step[k]);
    let nextEval = evaluate(next);
    while (nextEval.ll < cur.ll - 1e-10 && scale > 1e-4) {
      scale /= 2;
      next = beta.map((b, k) => b + scale * step[k]);
      nextEval = evaluate(next);
    }
    const delta = Math.abs(nextEval.ll - cur.ll);
    beta = next;
    cur = nextEval;
    if (delta < 1e-9) {
      converged = true;
      break;
    }
  }
  // Diverging coefficients (monotone likelihood / separation) are not "converged".
  if (beta.some((b) => !Number.isFinite(b) || Math.abs(b) > 15)) converged = false;

  const cov = invert(cur.info);
  const se = beta.map((_, k) => (cov && cov[k][k] > 0 ? Math.sqrt(cov[k][k]) : NaN));
  const hr = beta.map((b) => Math.exp(b));
  const ci = beta.map((b, k) => [Math.exp(b - 1.96 * se[k]), Math.exp(b + 1.96 * se[k])] as [number, number]);
  const pv = beta.map((b, k) => (Number.isFinite(se[k]) ? normalTwoSidedP(b / se[k]) : NaN));
  const lrChi2 = Math.max(0, 2 * (cur.ll - logLikNull));
  return {
    beta,
    se,
    hr,
    ci,
    p: pv,
    logLik: cur.ll,
    logLikNull,
    lrChi2,
    lrP: chiSquareSf(lrChi2, p),
    n,
    events: nEvents,
    converged,
    iterations,
  };
};

export interface CoxResult {
  hr: number;
  ci: [number, number];
  p: number;
  beta: number;
  se: number;
  n: number;
  events: number;
  converged: boolean;
}

/**
 * Univariate Cox model for a continuous predictor, reported as HR per one
 * sample-standard-deviation increase (x is z-scored before fitting).
 */
export const coxPH = (times: (number | null)[], events: number[], x: number[]): CoxResult => {
  const data = times
    .map((t, i) => ({ t: t as number, e: events[i], x: x[i] }))
    .filter((d) => d.t != null && Number.isFinite(d.t) && d.x != null && Number.isFinite(d.x));
  const nEv = data.filter((d) => d.e === 1).length;
  if (data.length < 3 || nEv < 1) {
    return { hr: NaN, ci: [NaN, NaN], p: NaN, beta: NaN, se: NaN, n: data.length, events: nEv, converged: false };
  }
  const xs = data.map((d) => d.x);
  const m = mean(xs);
  const sd = jStat.stdev(xs) || 1;
  const fit = coxFit(
    data.map((d) => d.t),
    data.map((d) => d.e),
    data.map((d) => [(d.x - m) / sd]),
  );
  return {
    hr: fit.hr[0],
    ci: fit.ci[0],
    p: fit.p[0],
    beta: fit.beta[0],
    se: fit.se[0],
    n: fit.n,
    events: fit.events,
    converged: fit.converged,
  };
};

export interface MultiCoxResult {
  hr: number | null;
  ci: [number | null, number | null];
  p: number | null;
  n: number;
  beta?: number;
  /** Units the HR refers to, e.g. "per SD" or "per unit". */
  unit?: string;
  converged?: boolean;
}

/**
 * Multivariable Cox model: all covariates are fitted jointly on complete cases,
 * so each HR is adjusted for the others. Covariates listed in `standardize`
 * are z-scored (HR per SD); others are on their native scale (HR per unit).
 */
export const coxMultivariate = (
  times: (number | null)[],
  events: number[],
  covariates: Record<string, (number | null)[]>,
  standardize: string[] = [],
): Record<string, MultiCoxResult> => {
  const names = Object.keys(covariates);
  const rows = times
    .map((t, i) => ({ t, e: events[i], x: names.map((nm) => covariates[nm][i]) }))
    .filter(
      (d) => d.t != null && Number.isFinite(d.t) && d.x.every((v) => v != null && Number.isFinite(v as number)),
    ) as { t: number; e: number; x: number[] }[];
  const results: Record<string, MultiCoxResult> = {};
  const nEv = rows.filter((r) => r.e === 1).length;
  if (rows.length < Math.max(5, names.length + 2) || nEv < names.length + 1) {
    names.forEach((nm) => (results[nm] = { hr: null, ci: [null, null], p: null, n: rows.length }));
    return results;
  }
  const centers = names.map((nm, k) => {
    const col = rows.map((r) => r.x[k]);
    return { m: mean(col), sd: standardize.includes(nm) ? jStat.stdev(col) || 1 : 1 };
  });
  const X = rows.map((r) => r.x.map((v, k) => (v - centers[k].m) / centers[k].sd));
  // A constant column makes the information matrix singular.
  const constant = names.map((_, k) => X.every((row) => row[k] === X[0][k]));
  if (constant.some(Boolean)) {
    names.forEach((nm) => (results[nm] = { hr: null, ci: [null, null], p: null, n: rows.length }));
    return results;
  }
  const fit = coxFit(
    rows.map((r) => r.t),
    rows.map((r) => r.e),
    X,
  );
  names.forEach((nm, k) => {
    const ok = Number.isFinite(fit.se[k]);
    results[nm] = {
      hr: ok ? fit.hr[k] : null,
      ci: ok ? fit.ci[k] : [null, null],
      p: ok ? fit.p[k] : null,
      n: fit.n,
      beta: fit.beta[k],
      unit: standardize.includes(nm) ? 'per SD' : 'per unit',
      converged: fit.converged,
    };
  });
  return results;
};

/* ───────────────────────── resampling ───────────────────────── */

/** Small, fast, seedable PRNG (mulberry32). Returns floats in [0, 1). */
export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Draw a bootstrap resample (with replacement, same size) using `rand`. */
export const resample = <T,>(arr: T[], rand: () => number): T[] =>
  arr.map(() => arr[Math.floor(rand() * arr.length)]);

/** Percentile bootstrap confidence interval. */
export const percentileCI = (values: number[], level = 0.95): [number, number] => {
  const a = (1 - level) / 2;
  return [quantile(values, a), quantile(values, 1 - a)];
};
