/** Plain-English notes for the words people get stuck on. `find` is matched against text on the page, first match wins. */
export interface Term { name: string; find: RegExp; say: string }
export const GLOSSARY: Term[] = [
  { name: 'Hazard ratio', find: /hazard ratios?|\bHR\b/i, say: 'Compares how fast deaths happened in two groups. 1 means no difference. Above 1 means faster in the high APOC1 group.' },
  { name: '95% confidence interval', find: /95% (?:confidence )?intervals?|95% CI|confidence intervals?/i, say: 'The range of answers that fit the data. If the range for a hazard ratio includes 1, it could be no effect at all.' },
  { name: 'Log-rank test', find: /log-rank(?: test| p)?/i, say: 'Checks if two survival curves are further apart than luck would explain. It gives a p-value.' },
  { name: 'P-value', find: /\bp-values?/i, say: 'If there was really no difference, this is how often luck alone would give a gap at least this big. Under 0.05 is the usual bar.' },
  { name: 'Kaplan-Meier curve', find: /Kaplan-Meier(?: curves?)?/i, say: 'A line that steps down each time someone in the group dies. Higher means more people are still alive.' },
  { name: 'Cox model', find: /\bCox (?:models?|regression)/i, say: 'Estimates how much something like APOC1 changes the risk of dying over time. It can account for age or stage too.' },
  { name: 'Censored', find: /\bcensored\b/i, say: 'Still alive, or lost track of, at the last check. They count up to that day, then drop out of the math.' },
  { name: 'Median split', find: /\bmedian split\b/i, say: 'Line everyone up by APOC1 and cut in the middle. Half are high, half are low.' },
  { name: 'Overall survival', find: /\boverall survival\b/i, say: 'How long someone lived from the start of follow-up, whatever they died from.' },
  { name: 'PDAC', find: /pancreatic ductal adenocarcinomas?|\bPDAC\b/i, say: 'Pancreatic ductal adenocarcinoma, the most common kind of pancreatic cancer.' },
  { name: 'Virus-like particle', find: /virus-like particles?|\bQβ(?: VLPs?)?|\bVLPs?\b/i, say: 'A virus shell without the virus genes, so it can\'t infect anyone. Qβ is the virus this shell comes from.' },
  { name: 'Epitope', find: /\bepitopes?\b/i, say: 'The small piece of a protein that the immune system recognises.' },
  { name: 'GSE62452', find: /\bGSE62452\b/i, say: 'The first patient group. A public dataset of pancreatic tumours from NCBI GEO.' },
  { name: 'TCGA', find: /\bTCGA(?:-PAAD)?\b/i, say: 'The Cancer Genome Atlas, a big public cancer study. Its pancreas set is one of the six patient groups.' },
  { name: 'H&E slide', find: /\bH&E(?: slides?)?/i, say: 'The standard pink and purple stain. It shows the shapes of cells, not APOC1.' },
  { name: 'Pathologist', find: /\bpathologists?\b/i, say: 'A doctor who studies tissue under a microscope.' },
  { name: 'AZSEF', find: /\bAZSEF\b/, say: 'The Arizona Science and Engineering Fair, the state level.' },
  { name: 'ISEF', find: /\bISEF\b/, say: 'The International Science and Engineering Fair. You have to win a spot at a smaller fair to go.' },
  { name: 'APOC1', find: /\bAPOC1\b/, say: 'A gene for a small protein that helps carry fats in the blood. This whole site is about whether it matters in pancreatic cancer.' },
];

/** The term sitting at this character of a piece of text, if there is one. */
export function termAt(text: string, at: number): { term: Term; start: number; end: number } | null {
  for (const term of GLOSSARY) for (const m of text.matchAll(new RegExp(term.find.source, `${term.find.flags}g`))) {
    if (at >= m.index! && at <= m.index! + m[0].length) return { term, start: m.index!, end: m.index! + m[0].length };
  }
  return null;
}
