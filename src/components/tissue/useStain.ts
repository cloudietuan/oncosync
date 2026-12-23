import { useEffect, useState } from 'react';
import { brownAt, separateStain, slideWarning, WORK_SIZE, type Circle, type StainMap } from '@/lib/stain';

export type Detail = HTMLImageElement | HTMLCanvasElement;
export interface Slide { map: StainMap; /** Photo with the bare glass made see-through. */ photo: HTMLCanvasElement; /** The sharpest copy we have, for zooming in. */ full: Detail; w: number; h: number; warning: ReturnType<typeof slideWarning> }

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const MAX_DETAIL = 3000;
/** Decodes a photo, shrinking it only if it's so big a phone would struggle with it. */
async function readDetail(src: string): Promise<Detail> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const k = MAX_DETAIL / Math.max(img.naturalWidth, img.naturalHeight);
  if (k >= 1) return img;
  const c = canvas(Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k)), g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return img;
  g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** Reads an image in the browser and measures it. Nothing is uploaded. */
export async function readSlide(src: string): Promise<Slide> {
  const full = await readDetail(src), k = Math.min(1, WORK_SIZE / Math.max(full.width, full.height));
  const w = Math.max(1, Math.round(full.width * k)), h = Math.max(1, Math.round(full.height * k));
  const photo = canvas(w, h), g = photo.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('No canvas');
  g.imageSmoothingQuality = 'high';
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); // see-through parts of a PNG count as bare glass
  g.drawImage(full, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h), map = separateStain(data.data, w, h), warning = slideWarning(data.data);
  for (let j = 0; j < data.data.length; j += 4) {
    // Fade by how close the pixel is to bare glass, so the core keeps a soft edge.
    const dark = 255 - Math.min(data.data[j], data.data[j + 1], data.data[j + 2]);
    data.data[j + 3] = Math.max(0, Math.min(255, (dark - 13) * 16));
  }
  g.putImageData(data, 0, 0);
  return { map, photo, full, w, h, warning };
}

/** Brown past the cutoff glows, lime to hot orange. Everything else drops to a dim grey. Writes RGB at j. */
function tint(d: Uint8ClampedArray, j: number, brown: number, cutoff: number) {
  if (brown > cutoff) {
    const t = Math.min(1, (brown - cutoff) / 0.5);
    d[j] = 221 + 34 * t; d[j + 1] = 242 - 130 * t; d[j + 2] = 71 - 25 * t;
    return true;
  }
  const l = (d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11) * 0.3;
  d[j] = l; d[j + 1] = l; d[j + 2] = l * 1.12;
  return false;
}

export function paintStain({ map, photo, w, h }: Slide, cutoff: number): HTMLCanvasElement {
  const out = canvas(w, h), g = out.getContext('2d')!;
  const src = photo.getContext('2d')!.getImageData(0, 0, w, h), d = src.data;
  for (let i = 0, j = 0; i < map.dab.length; i++, j += 4) if (tint(d, j, map.dab[i], cutoff)) d[j + 3] = 255;
  g.putImageData(src, 0, 0);
  return out;
}

/** Where a lens at x, y (0 to 1 across the square viewer) sits on the measured photo. */
export function lensCircle({ w, h }: { w: number; h: number }, x: number, y: number, size: number, zoom: number): Circle {
  const side = Math.max(w, h);
  return { x: x * side - (side - w) / 2, y: y * side - (side - h) / 2, r: (size * side) / zoom };
}

/** Draws what a lens sees, worked out from the sharp photo so zooming in shows more, not just bigger dots. */
export function paintLens(g: CanvasRenderingContext2D, slide: Slide, full: Detail, c: Circle, cutoff: number, stain: boolean) {
  const S = g.canvas.width, f = S / 2 / c.r;
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  g.imageSmoothingQuality = 'high';
  g.drawImage(full, S / 2 - c.x * f, S / 2 - c.y * f, slide.w * f, slide.h * f);
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let j = 0; j < d.length; j += 4) {
    const a = Math.max(0, Math.min(1, ((255 - Math.min(d[j], d[j + 1], d[j + 2]) - 13) * 16) / 255));
    if (a > 0 && stain && tint(d, j, brownAt(d[j], d[j + 1], d[j + 2]), cutoff)) continue;
    d[j] = 12 + (d[j] - 12) * a; d[j + 1] = 11 + (d[j + 1] - 11) * a; d[j + 2] = 12 + (d[j + 2] - 12) * a;
  }
  g.putImageData(img, 0, 0);
}

const cache = new Map<string, Promise<Slide>>();
/** The bundled photos get reused between screens. Uploads are read fresh and let go. */
const load = (src: string) => {
  if (!src.startsWith('/')) return readSlide(src);
  const hit = cache.get(src) ?? readSlide(src);
  cache.set(src, hit); hit.catch(() => cache.delete(src));
  return hit;
};

export function useSlide(src: string | null) {
  const [state, setState] = useState<{ src: string | null; slide: Slide | null; error: boolean }>({ src: null, slide: null, error: false });
  useEffect(() => {
    let live = true;
    if (src) load(src).then(slide => live && setState({ src, slide, error: false }), () => live && setState({ src, slide: null, error: true }));
    return () => { live = false; };
  }, [src]);
  return { slide: state.slide, error: state.error && state.src === src, loading: !!src && state.src !== src };
}

/** A sharper copy for the lens, fetched after the sample is already on screen. Falls back to the normal photo. */
export function useDetail(src: string | null) {
  const [got, setGot] = useState<{ src: string; full: Detail } | null>(null);
  useEffect(() => {
    let live = true;
    if (src) readDetail(src).then(full => live && setGot({ src, full }), () => undefined);
    return () => { live = false; };
  }, [src]);
  return src && got?.src === src ? got.full : undefined;
}
