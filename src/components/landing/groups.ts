import { useMemo } from 'react';
import { computeKMFigure, type KMFigureData } from '@/lib/kmAnalysis';
import { DEFAULT_KM_CONFIG } from '@/lib/figureConfig';
import { GSE62452_CLIN, GSE62452_EXPR, GSE62452_GENES, GSE62452_SAMPLES } from '@/data/gse62452';
import { TCGA_CLIN, TCGA_EXPR } from '@/data/tcga';

export type GroupKey = 'gse62452' | 'tcga';
export const GROUPS: { key: GroupKey; name: string; source: string }[] = [
  { key: 'gse62452', name: 'Group 1', source: 'GSE62452' },
  { key: 'tcga', name: 'Group 2', source: 'TCGA' },
];

/** The same documented analysis, run on each patient group separately. */
export const analyseGroup = (key: GroupKey): KMFigureData | null => key === 'tcga'
  ? computeKMFigure(TCGA_EXPR, TCGA_CLIN, DEFAULT_KM_CONFIG)
  : computeKMFigure({ genes: GSE62452_GENES, samples: GSE62452_SAMPLES, values: GSE62452_EXPR }, GSE62452_CLIN, DEFAULT_KM_CONFIG);

export const useGroup = (key: GroupKey) => useMemo(() => analyseGroup(key), [key]);
export const PATIENTS_CHECKED = GSE62452_CLIN.length + TCGA_CLIN.length;
