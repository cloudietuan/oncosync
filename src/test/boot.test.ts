import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { geoSummary } from '@/data/gse62452';

describe('Loading screen', () => {
  it('shows one dot per patient in the real analysis', () => {
    const html = readFileSync('index.html', 'utf8');
    const n = (k: string) => Number(html.match(new RegExp(`data-${k}="(\\d+)"`))?.[1]);
    expect(n('high') + n('low')).toBe(geoSummary.eligible);
  });
});
