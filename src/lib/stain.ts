/**
 * Splits a stained tissue photo into its two dyes (colour deconvolution, Ruifrok & Johnston 2001).
 * Blue hematoxylin marks every cell. Brown DAB marks where the APOC1 antibody stuck.
 * This measures brown. It can't tell tumour cells from blood, and it means nothing on a photo without an APOC1 stain.
 */
const unit = (v: number[]) => { const n = Math.hypot(...v); return v.map(x => x / n); };
const H = unit([0.65, 0.704, 0.286]), D = unit([0.269, 0.568, 0.778]);
const R = unit([H[1] * D[2] - H[2] * D[1], H[2] * D[0] - H[0] * D[2], H[0] * D[1] - H[1] * D[0]]);

/** Row of the inverse stain matrix that gives the brown amount from optical density. */
const DAB_ROW = (() => {
  const det = H[0] * (D[1] * R[2] - D[2] * R[1]) - H[1] * (D[0] * R[2] - D[2] * R[0]) + H[2] * (D[0] * R[1] - D[1] * R[0]);
  return [-(H[1] * R[2] - H[2] * R[1]) / det, (H[0] * R[2] - H[2] * R[0]) / det, -(H[0] * R[1] - H[1] * R[0]) / det];
})();

const OD = Float32Array.from({ length: 256 }, (_, v) => -Math.log10((v + 1) / 256));

/** Summed optical density above this is tissue, below it is bare glass. */
const TISSUE_OD = 0.2;
/** Brown optical density that counts as stained. */
export const DEFAULT_CUTOFF = 0.2;
/** Side length images are shrunk to before measuring, so every photo is read at the same scale. */
export const WORK_SIZE = 900;

/** Brown optical density of one pixel, -1 on bare glass. */
export const brownAt = (red: number, green: number, blue: number) => {
  const r = OD[red], g = OD[green], b = OD[blue];
  return r + g + b <= TISSUE_OD ? -1 : Math.max(0, r * DAB_ROW[0] + g * DAB_ROW[1] + b * DAB_ROW[2]);
};

export interface Circle { x: number; y: number; r: number }
export interface StainMap { width: number; height: number; /** Brown optical density per pixel, -1 where there is no tissue. */ dab: Float32Array; tissue: number }

export function separateStain(px: Uint8ClampedArray | Uint8Array, width: number, height: number, channels = 4): StainMap {
  const n = width * height, dab = new Float32Array(n);
  let tissue = 0;
  for (let i = 0, j = 0; i < n; i++, j += channels) {
    dab[i] = brownAt(px[j], px[j + 1], px[j + 2]);
    if (dab[i] >= 0) tissue++;
  }
  return { width, height, dab, tissue };
}

/** Share of tissue that is brown past the cutoff, 0 to 1. Pass a circle to measure only what a lens covers. */
export function stainedShare(m: StainMap, cutoff = DEFAULT_CUTOFF, lens?: Circle): number | null {
  let on = 0, all = 0;
  const x0 = lens ? Math.max(0, Math.floor(lens.x - lens.r)) : 0, x1 = lens ? Math.min(m.width - 1, Math.ceil(lens.x + lens.r)) : m.width - 1;
  const y0 = lens ? Math.max(0, Math.floor(lens.y - lens.r)) : 0, y1 = lens ? Math.min(m.height - 1, Math.ceil(lens.y + lens.r)) : m.height - 1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (lens && (x - lens.x) ** 2 + (y - lens.y) ** 2 > lens.r ** 2) continue;
    const d = m.dab[y * m.width + x];
    if (d < 0) continue;
    all++;
    if (d > cutoff) on++;
  }
  return all ? on / all : null;
}

/**
 * Centre of the circle with the biggest share of brown. Circles that are mostly bare glass don't count,
 * or a stray speck at the edge would win. `reach` keeps the centre this close to the middle.
 */
export function brownestSpot(m: StainMap, cutoff: number, r: number, reach = Infinity): { x: number; y: number } | null {
  const step = Math.max(2, r / 4), skip = Math.max(1, Math.floor(r / 12));
  let best = -1, spot: { x: number; y: number } | null = null;
  for (let cy = 0; cy < m.height; cy += step) for (let cx = 0; cx < m.width; cx += step) {
    if (Math.hypot(cx - m.width / 2, cy - m.height / 2) > reach) continue;
    let on = 0, all = 0, area = 0;
    for (let dy = -r; dy <= r; dy += skip) for (let dx = -r; dx <= r; dx += skip) {
      if (dx * dx + dy * dy > r * r) continue;
      area++;
      const x = Math.round(cx + dx), y = Math.round(cy + dy);
      if (x < 0 || y < 0 || x >= m.width || y >= m.height) continue;
      const d = m.dab[y * m.width + x];
      if (d < 0) continue;
      all++;
      if (d > cutoff) on++;
    }
    if (all * 2 < area || !on) continue;
    if (on / all > best) { best = on / all; spot = { x: cx, y: cy }; }
  }
  return spot;
}

/** Catches the two easy mistakes: a black and white scan (CT, MRI, X-ray) or a pink H&E slide. Neither has an APOC1 stain to read. */
export function slideWarning(px: Uint8ClampedArray | Uint8Array, channels = 4): 'grey' | 'pink' | 'empty' | null {
  let tissue = 0, colour = 0, pink = 0;
  const n = Math.floor(px.length / channels), step = Math.max(1, Math.floor(n / 60000)) * channels;
  let seen = 0;
  for (let j = 0; j < px.length; j += step) {
    seen++;
    const r = OD[px[j]], g = OD[px[j + 1]], b = OD[px[j + 2]];
    if (r + g + b <= TISSUE_OD) continue;
    tissue++;
    if (Math.max(px[j], px[j + 1], px[j + 2]) - Math.min(px[j], px[j + 1], px[j + 2]) > 14) colour++;
    if (g > 1.45 * Math.max(r, b)) pink++;
  }
  if (tissue / seen < 0.02) return 'empty';
  if (colour / tissue < 0.15) return 'grey';
  return pink / tissue > 0.25 ? 'pink' : null;
}
