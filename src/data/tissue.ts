import raw from './tissue.json';

/**
 * APOC1 antibody HPA051518 on tumour cores, Human Protein Atlas v26 (CC BY 4.0).
 * `share` is our own measurement: brown area at the default cutoff in src/lib/stain.ts, averaged over each patient's photos.
 * `reading` is the Atlas pathologist's call on the tumour cells.
 */
export type Reading = 'Not detected' | 'Low' | 'Medium' | 'High';
export interface TissuePatient { cancer: string; patient: string; reading: Reading; share: number }
export const TISSUE_PATIENTS: TissuePatient[] = (raw as [string, string, string, number][]).map(([cancer, patient, reading, share]) => ({ cancer, patient, reading: reading as Reading, share }));

export const HPA_URL = 'https://www.proteinatlas.org/ENSG00000130208-APOC1/cancer';

export interface TissueSample { id: string; name: string; short: string; reading: Reading; person: string; note: string }
export const TISSUE_SAMPLES: TissueSample[] = [
  { id: '124366_B_5_3', name: 'Pancreatic tumour', short: 'Pancreas', reading: 'Not detected', person: 'Woman, 61', note: 'Almost all blue. There is very little brown anywhere in this one.' },
  { id: '124366_B_5_2', name: 'Pancreatic tumour, the tricky one', short: 'Tricky pancreas', reading: 'Not detected', person: 'Man, 71', note: 'Lots of brown, but look where it is. It sits in the gaps between the tumour cells. The cells are still blue, so the pathologist called it not detected.' },
  { id: '124366_B_8_5', name: 'Liver tumour', short: 'Liver', reading: 'High', person: 'Liver cancer patient', note: 'This is what a lot of APOC1 looks like. The pathologist saw strong staining in more than 75% of the tumour cells.' },
  { id: '124366_B_7_1', name: 'Liver tumour, medium', short: 'Liver, medium', reading: 'Medium', person: 'Liver cancer patient', note: 'Most of the tumour is stained, but the pathologist called the colour moderate, not strong.' },
];

/** Six more patients for the quiz. Readings are per patient. */
export interface QuizSlide { id: string; name: string; reading: Reading; person: string; found: boolean; why: string }
export const QUIZ: QuizSlide[] = [
  { id: '124366_A_8_1', name: 'Kidney tumour', reading: 'Medium', person: 'Man, 59', found: true, why: 'Moderate colour in more than 75% of the tumour cells.' },
  { id: '124367_A_5_7', name: 'Breast tumour', reading: 'Not detected', person: 'Woman, 55', found: false, why: 'This one is tricky. You can see brown, but the tumour cells were read as negative.' },
  { id: '124366_B_8_8', name: 'Liver tumour', reading: 'Low', person: 'Woman, 82', found: true, why: 'The colour is weak, but it is in more than 75% of the tumour cells.' },
  { id: '124368_B_1_7', name: 'Lung tumour', reading: 'Not detected', person: 'Woman, 63', found: false, why: 'This one is tricky. You can see brown, but the tumour cells were read as negative.' },
  { id: '124367_B_3_7', name: 'Ovarian tumour', reading: 'Medium', person: 'Woman, 69', found: true, why: 'Moderate colour in more than 75% of the tumour cells.' },
  { id: '124367_B_7_1', name: 'Endometrial tumour', reading: 'Not detected', person: 'Woman, 70', found: false, why: 'The tumour cells were read as negative.' },
];

const detected = TISSUE_PATIENTS.filter(p => p.reading !== 'Not detected'), missing = TISSUE_PATIENTS.filter(p => p.reading === 'Not detected');
/** Chance that a random tumour read as stained measures browner than a random one read as not detected (AUC). */
export const rankAgreement = () => detected.reduce((s, a) => s + missing.reduce((t, b) => t + (a.share > b.share ? 1 : a.share === b.share ? 0.5 : 0), 0), 0) / (detected.length * missing.length);
/** The middle patient for each reading a pathologist gave. */
export const typicalShare = (['High', 'Medium', 'Low', 'Not detected'] as const).map(reading => {
  const s = TISSUE_PATIENTS.filter(p => p.reading === reading).map(p => p.share).sort((a, b) => a - b), m = s.length >> 1;
  return { reading, n: s.length, share: s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 };
});
export const pancreas = TISSUE_PATIENTS.filter(p => p.cancer === 'Pancreatic cancer');
