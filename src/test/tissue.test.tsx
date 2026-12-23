import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { existsSync } from 'node:fs';
import { DEFAULT_CUTOFF, brownestSpot, separateStain, slideWarning, stainedShare } from '@/lib/stain';
import { QUIZ, TISSUE_PATIENTS, TISSUE_SAMPLES, pancreas, rankAgreement } from '@/data/tissue';
import TissueScreen from '@/components/tissue/TissueScreen';
import { StainQuiz } from '@/components/tissue/StainQuiz';
import { cancerSummary } from '@/components/tissue/PatientPlot';
import { hop, stepZoom } from '@/components/tissue/TissueLens';
import { lensCircle } from '@/components/tissue/useStain';
import { StoryOpening } from '@/components/landing/StoryOpening';

type RGB = [number, number, number];
const BROWN: RGB = [140, 85, 45], BLUE: RGB = [130, 130, 190], GLASS: RGB = [250, 250, 250];
const paint = (...px: RGB[]) => Uint8ClampedArray.from(px.flatMap(c => [...c, 255]));

describe('stain measurement', () => {
  it('counts brown, ignores blue and leaves bare glass out of the total', () => {
    const m = separateStain(paint(BROWN, BLUE, BLUE, BLUE, GLASS, GLASS), 6, 1);
    expect(m.tissue).toBe(4);
    expect(stainedShare(m)).toBeCloseTo(0.25, 10);
  });

  it('counts less when the cutoff goes up and reads only what the lens covers', () => {
    const m = separateStain(paint(BROWN, BLUE, BLUE, GLASS), 4, 1);
    expect(stainedShare(m, 5)).toBe(0);
    expect(stainedShare(m, DEFAULT_CUTOFF, { x: 0, y: 0, r: 0.5 })).toBe(1);
    expect(stainedShare(m, DEFAULT_CUTOFF, { x: 3, y: 0, r: 0.5 })).toBeNull();
  });

  it('finds the brownest spot and skips a stray speck on bare glass', () => {
    const W = 60, px: RGB[] = [];
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) px.push(Math.hypot(x - 42, y - 20) < 8 ? BROWN : x === 3 && y === 55 ? BROWN : x > 15 && y < 45 ? BLUE : GLASS);
    const spot = brownestSpot(separateStain(paint(...px), W, W), DEFAULT_CUTOFF, 6)!;
    expect(Math.hypot(spot.x - 42, spot.y - 20)).toBeLessThan(5);
    expect(brownestSpot(separateStain(paint(...px.map(c => (c === BROWN ? BLUE : c))), W, W), DEFAULT_CUTOFF, 6)).toBeNull();
  });

  it('maps the lens onto a wide photo and covers less when zoomed in', () => {
    const wide = { w: 900, h: 450 };
    expect(lensCircle(wide, 0.5, 0.5, 0.2, 2)).toEqual({ x: 450, y: 225, r: 90 });
    expect(lensCircle(wide, 0.5, 0.5, 0.2, 4).r).toBe(45);
    expect([stepZoom(2, 1), stepZoom(6, 1), stepZoom(1.5, -1)]).toEqual([3, 6, 1.5]);
  });

  it('warns about scans, pink slides and empty photos, and not about a real stain', () => {
    const fill = (c: RGB) => paint(...Array.from({ length: 100 }, () => c));
    expect(slideWarning(fill([90, 90, 90]))).toBe('grey');
    expect(slideWarning(fill([225, 120, 190]))).toBe('pink');
    expect(slideWarning(fill(GLASS))).toBe('empty');
    expect(slideWarning(fill(BROWN))).toBeNull();
    expect(slideWarning(fill(BLUE))).toBeNull();
  });
});

describe('Human Protein Atlas readings', () => {
  it('has 194 patients, and all 10 pancreatic ones read as not detected', () => {
    expect(TISSUE_PATIENTS).toHaveLength(194);
    expect(pancreas).toHaveLength(10);
    expect(pancreas.every(p => p.reading === 'Not detected')).toBe(true);
    expect(rankAgreement()).toBeCloseTo(0.839, 3);
  });

  it('has every sample photo on disk', () => {
    for (const s of TISSUE_SAMPLES) expect(existsSync(`public/tissue/${s.id}.webp`)).toBe(true);
    for (const s of TISSUE_SAMPLES) expect(existsSync(`public/tissue/hi/${s.id}.webp`)).toBe(true);
    for (const s of QUIZ) expect(existsSync(`public/tissue/quiz/${s.id}.webp`)).toBe(true);
  });

  it('keeps quiz answers in line with the readings and sums up a cancer type', () => {
    for (const q of QUIZ) expect(q.found).toBe(q.reading !== 'Not detected');
    expect(cancerSummary('Pancreatic cancer')).toBe('All 10 were read as not detected.');
  });
});

describe('stain quiz', () => {
  it('does not give the answer away in the alt text', () => {
    vi.stubGlobal('Image', class { src = ''; decode() { return Promise.reject(new Error('no images here')); } });
    render(<StainQuiz />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Tumour sample 1 of 6, stained for APOC1.');
    vi.unstubAllGlobals();
  });
});

describe('Tissue screen', () => {
  it('switches samples, refuses a wrong file and resets the cutoff', () => {
    render(<TissueScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Tricky pancreas' }));
    expect(screen.getByText(/gaps between the tumour cells/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Slide photo'), { target: { files: [new File(['x'], 'scan.pdf', { type: 'application/pdf' })] } });
    expect(screen.getByRole('alert')).toHaveTextContent(/PNG, JPG or WebP/);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '0.4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('slider')).toHaveValue('0.2');
    fireEvent.click(screen.getByRole('button', { name: 'Split' }));
    expect(screen.getByRole('slider', { name: /photo and the stain/ })).toHaveValue('50');
  });
});

describe('story opening', () => {
  it('passes on a tidy name, then finishes once the doors have opened', () => {
    vi.useFakeTimers();
    const enter = vi.fn();
    render(<StoryOpening guest="" onEnter={enter} />);
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: '  Ms   Lee ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Open the doors' }));
    expect(enter).toHaveBeenLastCalledWith('Ms Lee', false);
    vi.advanceTimersByTime(3000);
    expect(enter).toHaveBeenLastCalledWith(null, true);
    vi.useRealTimers();
  });

  it('can be skipped with the button or Escape', () => {
    const enter = vi.fn();
    render(<StoryOpening guest="" onEnter={enter} />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(enter.mock.calls).toEqual([[null, true], [null, true]]);
  });
});

describe('Magnifier under a finger', () => {
  it('hops just enough to clear the finger, and never off the top', () => {
    expect(hop(0.6, 0.6, 0.25, 0.05)).toBeCloseTo(0.3);
    expect(hop(0.6, 0.95, 0.25, 0.05)).toBe(0); // already clear
    expect(hop(0.3, 0.3, 0.25, 0.05)).toBeCloseTo(0.08); // only so much room
    expect(hop(0.1, 0.1, 0.25, 0.05)).toBe(0);
  });
});
