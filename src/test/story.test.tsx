import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { existsSync, readFileSync } from 'node:fs';
import { dot, headToWorld, miniPower, stepTracker, sunVector } from '@/components/landing/solarTracker';
import { Clip, PosterCard } from '@/components/landing/ProjectMedia';
import { KeyboardChart, TYPING_VOLTS } from '@/components/landing/KeyboardChart';
import { TeamPhoto } from '@/components/landing/TeamPhoto';

describe('solar tracker drawing', () => {
  const sun = sunVector({ turn: 0.7, tilt: 0.9 });

  it('keeps lengths when it turns and tilts', () => {
    const v = headToWorld([0.3, -0.5, 0.8], { turn: 1.1, tilt: 0.4 });
    expect(dot(v, v)).toBeCloseTo(0.98, 10);
  });

  it('gives opposite mini panels equal light only when it faces the sun', () => {
    const facing = miniPower({ turn: 0.7, tilt: 0.9 }, sun);
    expect(facing.left).toBeCloseTo(facing.right, 10);
    expect(facing.top).toBeCloseTo(facing.bottom, 10);
    const off = miniPower({ turn: 0.2, tilt: 0.9 }, sun);
    expect(off.right).toBeGreaterThan(off.left);
  });

  it('finds the sun from any starting side using only the mini panels', () => {
    for (const start of [{ turn: -0.95, tilt: 0.35 }, { turn: 0.95, tilt: 1.15 }]) {
      let pose = start;
      for (let i = 0; i < 600; i++) pose = stepTracker(pose, sun, 1 / 60);
      expect(dot(sunVector(pose), sun)).toBeGreaterThan(0.999);
    }
  });
});

describe('older project media', () => {
  it('names each person beside a drawn line', () => {
    const { container } = render(<TeamPhoto />);
    expect([...container.querySelectorAll('[data-person]')].map(g => g.textContent)).toEqual(['Anthony', 'Joshua', 'John']);
    expect(container.querySelectorAll('[data-person] path')).toHaveLength(6);
  });

  it('plays clips silently with a labelled button', () => {
    const { container } = render(<Clip file="car-lap" width={576} height={800} label="Car driving a lap" caption="One lap" />);
    const video = container.querySelector('video')!;
    expect(video.muted).toBe(true);
    expect(video.getAttribute('preload')).toBe('none');
    expect(screen.getByRole('button', { name: 'Play video: Car driving a lap' })).toBeInTheDocument();
  });

  it('opens a poster full size', () => {
    render(<PosterCard file="poster-solar-car" height={1467} smHeight={660} title="Autonomous Eco-Drive" alt="Car poster" />);
    fireEvent.click(screen.getByRole('button', { name: 'Open the Autonomous Eco-Drive poster' }));
    expect(screen.getByAltText('Car poster').getAttribute('src')).toMatch(/poster-solar-car\.webp$/);
  });

  it('has every clip and poster on disk, with no location data in the clips', () => {
    const dir = 'public/science-fair/';
    for (const f of ['solar-timelapse', 'car-lap', 'car-stop', 'keyboard-demo']) {
      expect(existsSync(`${dir}${f}.webp`)).toBe(true);
      expect(readFileSync(`${dir}${f}.mp4`).toString('latin1')).not.toMatch(/location\.ISO6709|com\.apple\.quicktime|\xa9xyz/);
    }
    for (const f of ['solar-tracker', 'solar-car', 'piezo-keyboard']) {
      expect(existsSync(`${dir}poster-${f}.webp`) && existsSync(`${dir}poster-${f}-sm.webp`)).toBe(true);
    }
  });

  it('shows the typing speed result from the poster', () => {
    render(<KeyboardChart />);
    expect(screen.getAllByRole('listitem')).toHaveLength(8);
    expect([...TYPING_VOLTS].sort((a, b) => b.v - a.v).slice(0, 2).map(d => d.wpm)).toEqual([40, 20]);
  });
});
