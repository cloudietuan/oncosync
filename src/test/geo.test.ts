import { expect, it } from 'vitest';
import geo from '@/data/geo.json';
import { GSE62452_GENES as genes, GSE62452_SAMPLES as samples, GSE62452_EXPR as values, GSE62452_CLIN as clinical, geoSummary } from '@/data/gse62452';
import { TCGA_CLIN, TCGA_EXPR, tcgaSummary } from '@/data/tcga';
import { analyseGroup } from '@/components/landing/groups';
import { computeKMFigure } from '@/lib/kmAnalysis';
import { DEFAULT_KM_CONFIG } from '@/lib/figureConfig';

it('keeps the full GEO array order and excludes outcomes on adjacent tissue', () => {
  expect(geoSummary).toEqual({ samples:130, genes:10, tumors:69, adjacent:61, eligible:65, events:49, censored:16, missing:4 });
  expect(new Set(samples).size).toBe(130);
  expect(values.every(row => row.length === 130 && row.every(Number.isFinite))).toBe(true);
  expect(geo.genes[0].probe).toBe('8029536');
  expect(values[0][0]).toBe(3.85481);
  expect(geo.samples.find(s => s.id === 'GSM1527154')?.months).toBe(13.8);
  expect(clinical.every(c => !['GSM1527153','GSM1527154'].includes(c.sample_id) && c.age === null && c.sex === null)).toBe(true);
});
it('reproduces the default Kaplan-Meier and log-rank analysis', () => {
  const r = computeKMFigure({genes,samples,values},clinical,DEFAULT_KM_CONFIG)!;
  expect(r).toMatchObject({threshold:4.77572,highN:33,lowN:32,medianHigh:594,medianLow:432});
  expect(r.logRank.p).toBeCloseTo(0.22085194,6);
  expect(r.hrGroup).toBeCloseTo(1.453428,5);
});

it('analyses the TCGA group on its own and matches the independent Python check', () => {
  expect(tcgaSummary).toEqual({ profiled:177, eligible:151, events:83, censored:68 });
  expect(new Set(TCGA_CLIN.map(c => c.sample_id.slice(0,12))).size).toBe(151);
  expect(TCGA_EXPR.samples.some(s => samples.includes(s))).toBe(false);
  const r = analyseGroup('tcga')!;
  expect(r).toMatchObject({n:151,medianHigh:652,medianLow:532});
  expect(r.logRank.p).toBeCloseTo(0.27654059,6);
  expect(r.hrGroup).toBeCloseTo(0.78698961,5);
  expect(r.hrGroupCI[0]).toBeCloseTo(0.51056711,4);
  expect(r.hrGroupCI[1]).toBeCloseTo(1.21306804,4);
});
