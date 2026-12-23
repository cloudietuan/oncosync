import { useEffect, useRef } from 'react';

/**
 * OncoSync mark: DNA bent into an O, plus the straight helix, both drawn live on a canvas so they can turn.
 * Idle: slow turn. Hover: speeds up. Click: spin burst. Drag (interactive): twist it by hand.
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

/**
 * The mark: the same double helix bent round into an O. Two strands weave over and under each other,
 * and the dark edge on each one keeps the crossings readable at small sizes.
 */
export function drawRing(ctx: CanvasRenderingContext2D, size: number, phase: number, opts: { twists?: number; radius?: number; amp?: number; width?: number; rungs?: boolean; bg?: number[]; edge?: number } = {}) {
  const { twists = 3, radius = 17.5, amp = 5, width = 5.6, rungs = false, bg = BG, edge = 2.4 } = opts;
  const k = size / 64, c = 32 * k, N = twists * (size > 80 ? 60 : 28);
  const pt = (i: number, s: 1 | -1) => {
    const a = (i / N) * Math.PI * 2 - Math.PI / 2, th = twists * a + phase * 1.4 + (s < 0 ? Math.PI : 0), r = (radius + amp * Math.sin(th)) * k;
    const turn = a + phase * 0.22;
    return { x: c + Math.cos(turn) * r, y: c + Math.sin(turn) * r, d: Math.cos(th) };
  };
  const segs: Seg[] = [];
  for (const s of [1, -1] as const) for (let i = 0; i < N; i++) {
    const p = pt(i - 0.15, s), q = pt(i + 1.15, s), m = pt(i + 0.5, s), f = (m.d + 1) / 2, col = mix(bg, s > 0 ? LIME : WHITE, 0.42 + 0.58 * f), w = width * k * (0.74 + 0.3 * f);
    // Edge first, then colour, both sorted by depth, so the front strand cuts a clean gap in the back one.
    if (edge) segs.push({ d: m.d - 0.22, draw: g => { g.strokeStyle = rgba(bg); g.lineCap = 'butt'; g.lineWidth = w + edge * k; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } });
    segs.push({ d: m.d, draw: g => { g.strokeStyle = rgba(col); g.lineCap = 'round'; g.lineWidth = w; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } });
  }
  if (rungs) for (let i = 0; i < N; i += N / twists / 4) {
    const p = pt(i, 1), q = pt(i, -1);
    segs.push({ d: -2, draw: g => { g.strokeStyle = rgba(WHITE, 0.3); g.lineWidth = width * k * 0.3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } });
  }
  segs.sort((p, q) => p.d - q.d);
  for (const s of segs) s.draw(ctx);
}

type Painter = (ctx: CanvasRenderingContext2D, size: number, phase: number) => void;
/** Few twists when tiny so it still reads, more when there is room. */
export const markPainter = (size: number): Painter => size < 60
  ? (c, s, p) => drawRing(c, s, p, { twists: 3, radius: 17, amp: 5.2, width: 6 })
  : (c, s, p) => drawRing(c, s, p, { twists: 5, radius: 21, amp: 5, width: 4, rungs: true, edge: 1.6 });
const smallMark = markPainter(36);

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Live helix canvas. `interactive` turns on drag-to-twist and a grab cursor. */
export function Helix({ size, interactive = false, idle = 0.7, opts, painter, className = '', label }: { size: number; /** Draws something other than the straight helix, for example the ring mark. */ painter?: Painter; interactive?: boolean; idle?: number; opts?: Parameters<typeof drawHelix>[3]; className?: string; label?: string }) {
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
    const paint = () => { ctx!.clearRect(0, 0, size, size); if (painter) painter(ctx!, size, phase); else drawHelix(ctx!, size, phase, opts); };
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
  }, [size, interactive, idle, opts, painter]);
  return (
    <canvas ref={ref} style={{ width: size, height: size, touchAction: interactive ? 'pan-y' : undefined }}
      className={`${interactive ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />
  );
}

/** Brand mark: dark rounded tile with a warm glow and the live DNA ring. */
export const LogoMark = ({ size = 36, className = '' }: { size?: number; className?: string }) => (
  <span className={`rd-logo relative inline-grid place-items-center shrink-0 overflow-hidden ${className}`} style={{ width: size, height: size, borderRadius: size * 0.3 }} aria-hidden="true">
    <span className="rd-logo-glow absolute inset-0" />
    <Helix size={size} painter={smallMark} className="relative" />
  </span>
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
