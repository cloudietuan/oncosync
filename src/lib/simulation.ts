/**
 * Hypothetical "what-if" bootstrap model for the Qβ–APOC1 VLP concept.
 *
 * IMPORTANT: no treatment effect here is estimated from data. The assumed hazard
 * ratio and response probabilities are user inputs. The only real ingredient is
 * the observed cohort (survival times, events, APOC1 expression), which is
 * resampled with replacement to show how much the *assumed* effect would vary
 * across cohorts of this size.
 *
 * Model, per bootstrap replicate:
 *   1. Resample N patients with replacement from the observed cohort.
 *   2. Each resampled patient is a hypothetical responder with probability
 *      pHigh (APOC1 ≥ cutoff) or pLow (APOC1 < cutoff).
 *   3. Under proportional hazards with an exponential baseline, multiplying a
 *      responder's hazard by HR stretches their time by 1/HR; event status is
 *      unchanged. Non-responders keep their observed time.
 *   4. Compute the Kaplan–Meier median of the observed ("control") resample and
 *      the modified ("treated") resample; record the difference in days.
 */
import { kaplanMeier, kmMedian, mulberry32, resample, percentileCI, quantile, jStat } from './statistics';

export interface SimPatient {
  time: number;
  event: number;
  apoc1: number;
}

export interface SimParams {
  /** Assumed hazard ratio for responders (e.g. 0.7 = 30% hazard reduction). */
  hazardRatio: number;
  /** Probability of response if APOC1 is at/above the cutoff. */
  pHigh: number;
  /** Probability of response if APOC1 is below the cutoff. */
  pLow: number;
  /** APOC1 cutoff as a percentile of the cohort (0–1). */
  cutoffPercentile: number;
  /** Number of bootstrap replicates. */
  replicates: number;
  /** RNG seed so runs are reproducible. */
  seed: number;
}

export interface SimSummary {
  deltas: number[];
  mean: number;
  median: number;
  ci: [number, number];
  /** Share of replicates where either median was not reached (excluded from deltas). */
  notReachedRate: number;
  meanResponders: number;
  n: number;
  cutoff: number;
  controlMedian: number | null;
  histogram: { lo: number; hi: number; mid: number; count: number }[];
}

export const DEFAULT_SIM_PARAMS: SimParams = {
  hazardRatio: 0.7,
  pHigh: 0.6,
  pLow: 0.3,
  cutoffPercentile: 0.5,
  replicates: 1000,
  seed: 20240915,
};

export const histogram = (values: number[], bins = 30) => {
  if (!values.length) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const width = max > min ? (max - min) / bins : 1;
  const out = Array.from({ length: bins }, (_, i) => ({
    lo: min + i * width,
    hi: min + (i + 1) * width,
    mid: min + (i + 0.5) * width,
    count: 0,
  }));
  values.forEach((v) => {
    const idx = Math.min(bins - 1, Math.floor((v - min) / width));
    out[idx].count++;
  });
  return out;
};

export const runVaccineBootstrap = (cohort: SimPatient[], params: SimParams): SimSummary => {
  const rand = mulberry32(params.seed);
  const cutoff = quantile(
    cohort.map((p) => p.apoc1),
    params.cutoffPercentile,
  );
  const controlMedian = kmMedian(
    kaplanMeier(
      cohort.map((p) => p.time),
      cohort.map((p) => p.event),
    ),
  );
  const deltas: number[] = [];
  let notReached = 0;
  let responderTotal = 0;
  for (let b = 0; b < params.replicates; b++) {
    const sample = resample(cohort, rand);
    const treatedTimes: number[] = [];
    sample.forEach((p) => {
      const pr = p.apoc1 >= cutoff ? params.pHigh : params.pLow;
      if (rand() < pr) {
        responderTotal++;
        treatedTimes.push(p.time / params.hazardRatio);
      } else {
        treatedTimes.push(p.time);
      }
    });
    const events = sample.map((p) => p.event);
    const mCtrl = kmMedian(kaplanMeier(sample.map((p) => p.time), events));
    const mTrt = kmMedian(kaplanMeier(treatedTimes, events));
    if (mCtrl == null || mTrt == null) {
      notReached++;
      continue;
    }
    deltas.push(mTrt - mCtrl);
  }
  return {
    deltas,
    mean: jStat.mean(deltas),
    median: quantile(deltas, 0.5),
    ci: deltas.length ? percentileCI(deltas) : [NaN, NaN],
    notReachedRate: params.replicates ? notReached / params.replicates : 0,
    meanResponders: params.replicates ? responderTotal / params.replicates : 0,
    n: cohort.length,
    cutoff,
    controlMedian,
    histogram: histogram(deltas, 30),
  };
};
