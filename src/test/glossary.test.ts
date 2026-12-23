import { describe, expect, it } from 'vitest';
import { GLOSSARY, termAt } from '@/data/glossary';

const at = (text: string, word: string) => termAt(text, text.indexOf(word) + 1)?.term.name;

describe('words the cursor explains', () => {
  it('finds the word under the cursor and nothing next to it', () => {
    const t = 'High APOC1 had a hazard ratio of 1.41, but the 95% interval includes 1.';
    expect(at(t, 'APOC1')).toBe('APOC1');
    expect(at(t, 'ratio')).toBe('Hazard ratio');
    expect(at(t, 'interval')).toBe('95% confidence interval');
    expect(at(t, 'includes')).toBeUndefined();
  });
  it('does not mix up similar words', () => {
    expect(at('log-rank p 0.24', 'rank')).toBe('Log-rank test');
    expect(at('1st at AZSEF', 'SEF')).toBe('AZSEF');
    expect(at('three hours', 'hours')).toBeUndefined();
  });
  it('keeps every note short and free of long dashes', () => {
    for (const g of GLOSSARY) { expect(g.say.length).toBeLessThan(150); expect(g.say).not.toMatch(/[\u2013\u2014]/); }
  });
});
