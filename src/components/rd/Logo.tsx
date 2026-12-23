import { useEffect, useRef } from 'react';

/**
 * OncoSync mark: one DNA strand tied into a ribbon. Plus the straight helix, drawn live on a canvas so it can turn.
 * Helix idle: slow turn. Hover: speeds up. Click: spin burst. Drag (interactive): twist it by hand.
 * Reduced motion: a still frame.
 */

const LIME = [221, 242, 71];
const WHITE = [255, 255, 255];
const BG = [30, 28, 27];

type Seg = { d: number; draw: (c: CanvasRenderingContext2D) => void };

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgba = (c: number[], a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/** Draws the helix into a size x size box. Coordinates use a 64 unit square. */
export function drawHelix(ctx: CanvasRenderingContext2D, size: number, phase: number, opts: { turns?: number; amp?: number; rungs?: number; width?: number; pad?: number } = {}) {
  const { turns = 1.15, amp = 9.5, rungs = 7, width = 4.4, pad = 15 } = opts;
  const k = size / 64;
  const x0 = pad, y0 = 64 - pad, x1 = 64 - pad, y1 = pad;
  const ux = x1 - x0, uy = y1 - y0, L = Math.hypot(ux, uy);
  const nx = -uy / L, ny = ux / L; // normal to the axis
  const N = 36;
  const pt = (t: number, s: 1 | -1) => {
    const th = 2 * Math.PI * turns * t + phase + (s < 0 ? Math.PI : 0);
    const off = amp * Math.sin(th);
    return { x: (x0 + ux * t + nx * off) * k, y: (y0 + uy * t + ny * off) * k, d: Math.cos(th) };
  };
  const segs: Seg[] = [];
  for (const s of [1, -1] as const) {
    const col = s > 0 ? LIME : WHITE;
    for (let i = 0; i < N; i++) {
      const a = pt(i / N, s), b = pt((i + 1) / N, s);
      const d = (a.d + b.d) / 2, f = (d + 1) / 2; // 0 back .. 1 front
      segs.push({ d, draw: c => {
        c.strokeStyle = rgba(mix(BG, col, 0.32 + 0.68 * f));
        c.lineWidth = width * k * (0.62 + 0.45 * f);
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      } });
    }
  }
  for (let r = 0; r < rungs; r++) {
    const t = (r + 0.5) / rungs;
    const a = pt(t, 1), b = pt(t, -1);
    segs.push({ d: -0.05, draw: c => {
      const f = (Math.abs(a.x - b.x) + Math.abs(a.y - b.y)) / (2 * amp * k * 1.42);
      c.strokeStyle = rgba(WHITE, 0.16 + 0.3 * Math.min(1, f));
      c.lineWidth = width * k * 0.42;
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    } });
  }
  segs.sort((p, q) => p.d - q.d);
  ctx.lineCap = 'round';
  for (const s of segs) s.draw(ctx);
}

/** The strand runs from blue through violet to orange, the same two ends the loading strand has. */
const INK = [[70, 86, 214], [139, 92, 224], [240, 122, 74]];
const along = (t: number, c: number[][]) => t < 0.5 ? mix(c[0], c[1], t * 2) : mix(c[1], c[2], t * 2 - 1);
const LOOP = [[15, 59], [25, 47], [49, 35], [49, 19.5], [49, 10.5], [41.5, 5], [32, 5], [22.5, 5], [15, 10.5], [15, 19.5], [15, 35], [39, 47], [49, 59]];
/** A point on the ribbon, 0 to 1, tail to tail. The first tail passes in front of the second. */
const loopAt = (t: number) => {
  const k = Math.min(3.9999, t * 4), n = Math.floor(k), f = k - n, g = 1 - f, p = LOOP.slice(n * 3, n * 3 + 4);
  const at = (d: number) => g * g * g * p[0][d] + 3 * g * g * f * p[1][d] + 3 * g * f * f * p[2][d] + f * f * f * p[3][d];
  return { x: at(0) - 32, y: at(1), z: 8 * (1 - 2 * t) };
};
const RUNGS = [0.028, 0.1, 0.335, 0.4];

/**
 * The mark: one strand of DNA tied into an awareness ribbon, with an O for the loop.
 * `turn` spins it about its own upright axis, in radians. At 0 it faces you.
 */
export function drawRibbon(ctx: CanvasRenderingContext2D, size: number, turn: number, { colors = INK, width = 6.6, gap = 2.6 }: { colors?: number[][]; width?: number; gap?: number } = {}) {
  const k = size / 64, N = 72, cos = Math.cos(turn), sin = Math.sin(turn);
  const pt = (t: number) => { const p = loopAt(t), e = 700 / (700 - (p.z * cos - p.x * sin)); return { x: (32 + (p.x * cos + p.z * sin) * e) * k, y: p.y * k, d: p.z * cos - p.x * sin }; };
  ctx.lineCap = 'round';
  for (const t of RUNGS) {
    const a = pt(t), b = pt(1 - t);
    ctx.strokeStyle = rgba(along(0.5, colors), 0.5); ctx.lineWidth = width * k * 0.36;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  const segs: Seg[] = [];
  for (let i = 0; i < N; i++) {
    const a = pt(i / N), b = pt((i + 1) / N), d = (a.d + b.d) / 2, w = width * k * (1 + d * 0.007);
    const line = (c: CanvasRenderingContext2D) => { c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); };
    // Cut a clean gap around whatever is in front, so the crossing reads on any background.
    segs.push({ d: d - 3, draw: c => { c.globalCompositeOperation = 'destination-out'; c.lineCap = 'butt'; c.lineWidth = w + gap * 2 * k; line(c); c.globalCompositeOperation = 'source-over'; } });
    segs.push({ d, draw: c => { c.strokeStyle = rgba(along((i + 0.5) / N, colors)); c.lineCap = 'round'; c.lineWidth = w; line(c); } });
  }
  segs.sort((p, q) => p.d - q.d);
  for (const s of segs) s.draw(ctx);
}

/** The ribbon, still until you reach for it. Hover or click and it turns once, then comes back to face you. */
export function Ribbon({ size, colors, className = '' }: { size: number; colors?: number[][]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try { ctx = cv.getContext('2d'); } catch { /* jsdom */ }
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = size * dpr; cv.height = size * dpr; ctx.scale(dpr, dpr);
    let turn = 0, vel = 0, goal = 0, raf = 0, last = 0;
    const paint = () => { ctx!.clearRect(0, 0, size, size); drawRibbon(ctx!, size, turn, { colors }); };
    paint();
    if (reduced()) return;
    const tick = (now: number) => {
      const dt = Math.min(0.03, (now - last) / 1000); last = now;
      vel += ((goal - turn) * 22 - vel * 6.4) * dt; turn += vel * dt;
      const done = Math.abs(goal - turn) < 0.002 && Math.abs(vel) < 0.01;
      if (done) turn = goal = vel = 0;
      paint(); raf = done ? 0 : requestAnimationFrame(tick);
    };
    const spin = (n: number) => { if (goal - turn > Math.PI * 2) return; goal += Math.PI * 2 * n; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const once = () => spin(1), twice = () => spin(2);
    const host = (cv.closest('.rd-brand, a, button') as HTMLElement | null) ?? cv;
    host.addEventListener('pointerenter', once); host.addEventListener('click', once); window.addEventListener('oncosync:landed', twice);
    return () => { cancelAnimationFrame(raf); host.removeEventListener('pointerenter', once); host.removeEventListener('click', once); window.removeEventListener('oncosync:landed', twice); };
  }, [size, colors]);
  return <canvas ref={ref} style={{ width: size, height: size }} className={className} aria-hidden="true" />;
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Live helix canvas. `interactive` turns on drag-to-twist and a grab cursor. */
export function Helix({ size, interactive = false, idle = 0.7, opts, className = '', label }: { size: number; interactive?: boolean; idle?: number; opts?: Parameters<typeof drawHelix>[3]; className?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try { ctx = cv.getContext('2d'); } catch { /* jsdom */ }
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = size * dpr; cv.height = size * dpr; ctx.scale(dpr, dpr);
    let phase = 0.9, vel = idle, target = idle, raf = 0, last = performance.now(), visible = true;
    let drag: { x: number; t: number } | null = null;
    const paint = () => { ctx!.clearRect(0, 0, size, size); drawHelix(ctx!, size, phase, opts); };
    paint();
    if (reduced()) return;
    const host = (cv.closest('.rd-brand, a, button') as HTMLElement | null) ?? cv;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!drag) { vel += (target - vel) * Math.min(1, dt * 2.2); phase += vel * dt; }
      paint();
      raf = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
    };
    const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const enter = () => { target = idle * 6; };
    const leave = () => { target = idle; };
    const click = () => { vel += 16; };
    host.addEventListener('pointerenter', enter); host.addEventListener('pointerleave', leave); host.addEventListener('click', click);
    const down = (e: PointerEvent) => { drag = { x: e.clientX, t: performance.now() }; cv.setPointerCapture(e.pointerId); vel = 0; };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const now = performance.now(), dx = e.clientX - drag.x;
      phase += dx * 0.045; vel = (dx * 0.045) / Math.max(0.008, (now - drag.t) / 1000);
      drag = { x: e.clientX, t: now };
    };
    const up = () => { drag = null; };
    if (interactive) { cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    io.observe(cv);
    const vis = () => { if (!document.hidden) start(); };
    document.addEventListener('visibilitychange', vis);
    start();
    return () => {
      cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener('visibilitychange', vis);
      host.removeEventListener('pointerenter', enter); host.removeEventListener('pointerleave', leave); host.removeEventListener('click', click);
      cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up);
    };
  }, [size, interactive, idle, opts]);
  return (
    <canvas ref={ref} style={{ width: size, height: size, touchAction: interactive ? 'pan-y' : undefined }}
      className={`${interactive ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />
  );
}

/** Brand mark: the DNA ribbon on its own, no tile. */
export const LogoMark = ({ size = 36, className = '' }: { size?: number; className?: string }) => (
  <span className={`rd-logo inline-grid shrink-0 place-items-center ${className}`} style={{ width: size, height: size }} aria-hidden="true"><Ribbon size={size} /></span>
);

export const Wordmark = ({ className = '' }: { className?: string }) => (
  <span className={`text-[18px] font-medium tracking-[-0.02em] ${className}`}>Onco<span className="font-light opacity-45">Sync</span></span>
);

const ORB_OPTS = { turns: 1.5, amp: 7.5, rungs: 9, width: 3.4, pad: 15 };

/** Big draggable helix in a frosted disc, used on hero cards. */
export const HelixOrb = ({ size = 96, className = '' }: { size?: number; className?: string }) => (
  <span className={`rd-helix-orb group/helix relative inline-grid place-items-center shrink-0 rounded-full ${className}`} style={{ width: size, height: size }}>
    <Helix size={size} interactive idle={0.9} opts={ORB_OPTS} label="DNA helix. Drag to spin it." />
    <span className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10.5px] text-white/70 opacity-0 transition-opacity group-hover/helix:opacity-100">drag to spin</span>
  </span>
);
