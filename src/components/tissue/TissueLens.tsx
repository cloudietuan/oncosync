import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import { DEFAULT_CUTOFF, stainedShare } from '@/lib/stain';
import { lensCircle, paintLens, paintStain, type Detail, type Slide } from './useStain';

export const ZOOMS = [1.5, 2, 3, 4, 6];
/** Next zoom level up or down, stopping at the ends. */
export const stepZoom = (z: number, by: number) => ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + by))];
/** How far from the middle the lens centre can go, as a share of the width. */
export const REACH = 0.46;
const TAP = 10;
/** How long a floating lens waits after a finger lifts, in ms. */
const REST = 4000;
/** A finger that stays put this long, in ms, picks the glass up. Quicker than that might be a scroll. */
const HOLD = 200;
/** The glass waits this long, in ms, before it hops, in case it's only a tap. */
const QUICK = 180;
/** Longest touch that still counts as a tap, in ms. */
const TAP_MS = 280;
/** Clear space between a finger and the glass, in pixels. */
const CLEAR = 18;
/** The highest the glass will hop to get out from under a finger, as a share of the height. */
const CEILING = 0.22;

/** On a phone the glass is bigger, so there's something to look at past a thumb. */
export function useLensSize(size: number) {
  const ask = '(pointer: coarse) and (max-width: 640px)';
  const [phone, setPhone] = useState(() => !!window.matchMedia?.(ask)?.matches);
  useEffect(() => {
    const m = window.matchMedia?.(ask); if (!m?.addEventListener) return;
    const on = () => setPhone(m.matches);
    m.addEventListener('change', on); return () => m.removeEventListener('change', on);
  }, []);
  return phone ? size * 1.25 : size;
}

/** Screen pixels for a box this wide, in steps so a resize doesn't redraw constantly. */
const pixels = (el: HTMLElement | null) => Math.ceil(((el?.clientWidth ?? 0) * Math.min(window.devicePixelRatio || 1, 2)) / 50) * 50;
const inside = (x: number, y: number) => {
  const dx = x - 0.5, dy = y - 0.5, d = Math.hypot(dx, dy), k = d > REACH ? REACH / d : 1;
  return { x: 0.5 + dx * k, y: 0.5 + dy * k };
};

/** How far the glass has to hop so a finger at `finger` ends up under its bottom edge, both 0 to 1 down the photo. */
export const hop = (glass: number, finger: number, lens: number, gap: number) => Math.max(0, Math.min(glass + lens + gap - finger, glass - CEILING));

/** Draws a slide image into a square canvas at the size it's shown. Letting the browser shrink it turns tissue into grain. */
export function fit(cv: HTMLCanvasElement, slide: Slide, img: CanvasImageSource, px: number) {
  const side = Math.max(slide.w, slide.h), S = px ? Math.min(side, px) : side, f = S / side;
  cv.width = S; cv.height = S;
  const g = cv.getContext('2d'); if (!g) return;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, ((side - slide.w) / 2) * f, ((side - slide.h) / 2) * f, slide.w * f, slide.h * f);
}

export function useBoxPixels(box: React.RefObject<HTMLElement>) {
  const [px, setPx] = useState(0);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setPx(pixels(el))); ro.observe(el);
    return () => ro.disconnect();
  }, [box]);
  return px;
}

export function ZoomButtons({ zoom, onZoom }: { zoom: number; onZoom: (z: number) => void }) {
  const b = 'grid h-11 w-11 place-items-center rounded-full text-white disabled:opacity-35 enabled:hover:bg-white/15';
  return (
    <div role="group" aria-label="Zoom" className="flex shrink-0 items-center rounded-full bg-white/10 ring-1 ring-white/15">
      <button type="button" aria-label="Zoom out" disabled={zoom === ZOOMS[0]} onClick={() => onZoom(stepZoom(zoom, -1))} className={b}><Minus size={16} aria-hidden="true" /></button>
      <span aria-live="polite" className="w-9 text-center text-[13.5px] font-medium tabular-nums">{zoom}×</span>
      <button type="button" aria-label="Zoom in" disabled={zoom === ZOOMS[ZOOMS.length - 1]} onClick={() => onZoom(stepZoom(zoom, 1))} className={b}><Plus size={16} aria-hidden="true" /></button>
    </div>
  );
}

export interface LensHandle { /** Slides the lens to a spot, 0 to 1 across the viewer. */ goTo: (x: number, y: number) => void; /** Where it is, with a small picture of what it sees. */ snapshot: () => { x: number; y: number; image: string } }

/**
 * A real tissue core with a magnifying glass on it.
 * Mouse: it follows the cursor, no pressing. Click to hold it still, click again to let go.
 * Touch: drag the glass and it moves exactly as far as the finger does, and stays where it's left. It hops up once so the finger isn't covering it. It always shows the tissue it's sitting on. Dragging next to it works too. Tap to send it, pinch to zoom. Keyboard: arrows to move, + and - to zoom.
 * With `drift` it floats around by itself until someone reaches for it, then carries on from wherever they left it.
 */
export const TissueLens = forwardRef<LensHandle, {
  slide: Slide | null; label: string; cutoff?: number; /** Sharper photo for the lens. */ detail?: Detail;
  /** Show the stain view everywhere, not just under the lens. */ whole?: boolean; /** Show only the brown stain in the lens, or the plain photo. */ stain?: boolean;
  /** Lens radius as a share of the width. */ lens?: number; drift?: boolean; zoom?: number; onZoom?: (z: number) => void; onRead?: (share: number | null) => void; children?: React.ReactNode;
}>(function TissueLens({ slide, detail, label, cutoff = DEFAULT_CUTOFF, whole = false, stain = true, lens = 0.17, drift = false, zoom = 2, onZoom, onRead, children }, ref) {
  const box = useRef<HTMLDivElement>(null), base = useRef<HTMLCanvasElement>(null), glass = useRef<HTMLCanvasElement>(null), knob = useRef<HTMLButtonElement>(null);
  const at = useRef({ x: 0.6, y: 0.4 }), held = useRef(false), hold = useRef(0), fingers = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef(0), press = useRef<{ x: number; y: number } | null>(null);
  const over = useRef(false), keyed = useRef(false), restUntil = useRef(0), target = useRef({ x: 0, y: 0 }), followId = useRef(0), dragFrom = useRef<{ x: number; y: number; wasParked: boolean } | null>(null);
  const finger = useRef({ x: 0, y: 0 }), grip = useRef({ x: 0, y: 0 }), rise = useRef(0); // where the finger is, how far the glass is from it, and how much of the hop is left
  const grabbed = useRef({ x: 0, y: 0, t: 0, still: false }); // where and when it was picked up, and whether the finger has stayed put since
  const parked = useRef(false), [isParked, setIsParked] = useState(false);
  const park = (on: boolean) => { parked.current = on; setIsParked(on); };
  const touched = useRef(false), glideId = useRef(0), drawId = useRef(0), lastRead = useRef(0);
  const [seen, setSeen] = useState(false);
  const px = useBoxPixels(box), reduce = useReducedMotion();
  const painted = useMemo(() => (slide && whole ? paintStain(slide, cutoff) : null), [slide, whole, cutoff]);
  const read = useRef(onRead); read.current = onRead;
  const zoomTo = useRef((_: number) => {}); zoomTo.current = by => onZoom?.(stepZoom(zoom, by));

  const draw = useCallback((final = true) => {
    const cv = glass.current, k = knob.current;
    if (!cv || !k) return;
    const { x, y } = at.current;
    k.style.left = `${x * 100}%`; k.style.top = `${y * 100}%`;
    const g = slide && cv.getContext('2d', { willReadFrequently: true });
    if (!g || !slide) return;
    const c = lensCircle(slide, x, y, lens, zoom);
    paintLens(g, slide, detail ?? slide.full, c, cutoff, stain);
    const now = performance.now();
    if (final || now - lastRead.current > 90) { lastRead.current = now; read.current?.(stainedShare(slide.map, cutoff, c)); }
  }, [slide, detail, cutoff, stain, lens, zoom]);
  const drawNow = useRef(draw); drawNow.current = draw;
  const drawSoon = () => { cancelAnimationFrame(drawId.current); drawId.current = requestAnimationFrame(() => drawNow.current(false)); };

  const glide = useCallback((x: number, y: number, ms = 380) => {
    cancelAnimationFrame(glideId.current);
    const from = at.current, to = inside(x, y);
    if (reduce) { at.current = to; drawNow.current(); return; }
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.max(0, Math.min(1, (t - t0) / ms)), e = 1 - (1 - p) ** 3;
      at.current = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
      drawNow.current(p === 1);
      if (p < 1) glideId.current = requestAnimationFrame(tick);
    };
    glideId.current = requestAnimationFrame(tick);
  }, [reduce]);
  /** Someone is using it: stop anything moving on its own, for good. */
  const mine = () => { touched.current = true; cancelAnimationFrame(glideId.current); cancelAnimationFrame(followId.current); followId.current = 0; };
  /** Keeps the glass the same distance from the finger. At the rim it takes a new grip, so it turns back the moment the finger does. */
  const carry = (by: number) => {
    grip.current.y -= by; rise.current -= by;
    const to = inside(finger.current.x + grip.current.x, finger.current.y + grip.current.y);
    grip.current = { x: to.x - finger.current.x, y: to.y - finger.current.y };
    target.current = to;
  };
  /** Slides after the cursor or finger with a little weight, so coming in from the side never makes it jump. */
  const follow = (x: number, y: number) => {
    if (held.current) { finger.current = { x, y }; carry(reduce ? rise.current : 0); } else target.current = inside(x, y);
    if (followId.current) return;
    mine();
    if (reduce) { at.current = target.current; drawSoon(); return; }
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(50, Math.max(0, now - last)), ease = (ms: number) => 1 - Math.exp(-dt / ms), k = ease(held.current ? 16 : 65);
      last = now;
      if (held.current && rise.current && (!grabbed.current.still || now - grabbed.current.t > QUICK)) carry(rise.current < 0.002 ? rise.current : rise.current * ease(80));
      const dx = target.current.x - at.current.x, dy = target.current.y - at.current.y, there = Math.hypot(dx, dy) < 0.0008 && !(held.current && rise.current);
      at.current = there ? target.current : { x: at.current.x + dx * k, y: at.current.y + dy * k };
      drawNow.current(there);
      followId.current = there ? 0 : requestAnimationFrame(tick);
    };
    followId.current = requestAnimationFrame(tick);
  };

  useImperativeHandle(ref, () => ({
    goTo: (x, y) => { mine(); park(true); glide(x, y); }, // held, so the cursor coming back doesn't drag it off
    snapshot: () => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d');
      if (g && glass.current) { g.imageSmoothingQuality = 'high'; g.drawImage(glass.current, 0, 0, 128, 128); }
      return { ...at.current, image: g ? c.toDataURL('image/jpeg', 0.8) : '' };
    },
  }), [glide]);

  useEffect(() => { if (base.current && slide) fit(base.current, slide, painted ?? slide.photo, px); }, [slide, painted, px]);
  useEffect(() => {
    const S = px ? Math.min(560, Math.round(px * lens * 2)) : 0;
    if (glass.current && S && glass.current.width !== S) glass.current.width = glass.current.height = S;
    draw();
  }, [draw, px, lens]);
  useEffect(() => () => { for (const id of [glideId, drawId, followId]) cancelAnimationFrame(id.current); }, []);

  // One short slide the first time it's on screen, so it's clear the glass moves. Then it waits for you.
  useEffect(() => {
    if (!slide || drift || reduce || !seen || touched.current) return;
    const id = setTimeout(() => { if (!touched.current) { touched.current = true; glide(0.44, 0.52, 1100); } }, 500);
    return () => clearTimeout(id);
  }, [slide, drift, reduce, seen, glide]);
  // Floating: a slow loop, joined at its nearest point to wherever the glass is, so it flows on instead of jumping back.
  useEffect(() => {
    if (!drift || !slide || reduce || !seen) return;
    const path = (t: number) => ({ x: 0.5 + 0.25 * Math.sin(0.42 * t), y: 0.5 + 0.21 * Math.sin(0.63 * t + 0.8) });
    let id = 0, last = performance.now(), speed = 0, t: number | null = null, off = { x: 0, y: 0 };
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now;
      if (over.current || held.current || press.current || keyed.current || followId.current || now < restUntil.current) { t = null; speed = 0; }
      else {
        if (t === null) {
          let best = Infinity;
          for (let i = 0; i < 240; i++) { const s = (i / 240) * (2 * Math.PI / 0.21), p = path(s), d = Math.hypot(p.x - at.current.x, p.y - at.current.y); if (d < best) { best = d; t = s; off = { x: at.current.x - p.x, y: at.current.y - p.y }; } }
        }
        speed = Math.min(1, speed + dt / 1.2);
        const s = dt * speed * speed * (3 - 2 * speed), k = Math.exp(-s / 3);
        t! += s; off = { x: off.x * k, y: off.y * k };
        const p = path(t!); at.current = inside(p.x + off.x, p.y + off.y); drawNow.current(false);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [drift, slide, reduce, seen]);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.5 }); io.observe(el);
    // Trackpad pinch arrives as ctrl + wheel. Plain scrolling is left alone.
    let sum = 0;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault(); sum += e.deltaY;
      if (Math.abs(sum) > 18) { zoomTo.current(sum < 0 ? 1 : -1); sum = 0; }
    };
    // Once the glass is in hand, the page stays put.
    const still = (e: TouchEvent) => { if ((held.current || pinch.current) && e.cancelable) e.preventDefault(); };
    el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('touchmove', still, { passive: false });
    return () => { io.disconnect(); el.removeEventListener('wheel', wheel); el.removeEventListener('touchmove', still); window.clearTimeout(hold.current); };
  }, []);

  const where = (e: React.PointerEvent) => { const b = box.current!.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }; };
  const onSample = (p: { x: number; y: number }) => Math.hypot(p.x - 0.5, p.y - 0.5) <= 0.5;
  const grab = (p: { x: number; y: number }, id: number, since: number) => {
    window.clearTimeout(hold.current); press.current = null; held.current = true;
    box.current!.setPointerCapture(id); knob.current!.dataset.lift = ''; navigator.vibrate?.(8);
    mine();
    grabbed.current = { ...p, t: since, still: true }; // the touch's own clock, so a busy phone doesn't turn a tap into a hold
    const from = at.current;
    grip.current = { x: from.x - p.x, y: from.y - p.y };
    rise.current = Math.hypot(grip.current.x, grip.current.y) < lens ? hop(from.y, p.y, lens, CLEAR / (box.current!.clientWidth || 1)) : 0;
    follow(p.x, p.y);
  };
  const spread = () => { const [a, b] = [...fingers.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const p = where(e);
    if (e.pointerType === 'mouse') { dragFrom.current = { x: e.clientX, y: e.clientY, wasParked: parked.current }; if (onSample(p)) follow(p.x, p.y); return; }
    if (e.isPrimary) fingers.current.clear();
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    touched.current = true; cancelAnimationFrame(glideId.current); window.clearTimeout(hold.current);
    if (fingers.current.size === 2 && onZoom) { drop(); pinch.current = spread(); return; }
    if (!e.isPrimary) return;
    if (knob.current!.contains(e.target as Node)) { grab(p, e.pointerId, e.timeStamp); return; }
    press.current = { x: e.clientX, y: e.clientY }; // might be a scroll, wait and see
    const since = e.timeStamp;
    if (onSample(p)) hold.current = window.setTimeout(() => { if (press.current) grab(p, e.pointerId, since); }, HOLD);
  };
  const drop = () => { window.clearTimeout(hold.current); press.current = null; if (knob.current) delete knob.current.dataset.lift; if (held.current) { held.current = false; rise.current = 0; restUntil.current = performance.now() + REST; } };
  const cancel = (e: React.PointerEvent) => {
    fingers.current.delete(e.pointerId);
    if (pinch.current) { if (fingers.current.size < 2) { pinch.current = 0; restUntil.current = performance.now() + REST; } return; }
    if (e.isPrimary) drop();
  };
  const move = (e: React.PointerEvent) => {
    const p = where(e);
    if (e.pointerType === 'mouse') {
      if (!(e.buttons & 1)) dragFrom.current = null;
      over.current = onSample(p);
      if (over.current && (!parked.current || dragFrom.current)) follow(p.x, p.y);
      return;
    }
    if (!fingers.current.has(e.pointerId)) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && fingers.current.size === 2) {
      const now = spread(), by = now / pinch.current;
      if (by > 1.4 || by < 0.714) { zoomTo.current(by > 1 ? 1 : -1); pinch.current = now; }
    } else if (held.current) {
      if (Math.hypot(p.x - grabbed.current.x, p.y - grabbed.current.y) * box.current!.clientWidth > 5) grabbed.current.still = false;
      follow(p.x, p.y);
    }
    else if (press.current) {
      const dx = Math.abs(e.clientX - press.current.x), dy = Math.abs(e.clientY - press.current.y);
      if (dx > 6 && dx > dy) { grab(p, e.pointerId, e.timeStamp); grabbed.current.still = false; } else if (dy > TAP) window.clearTimeout(hold.current);
    }
  };
  const leave = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    over.current = false; dragFrom.current = null;
    if (drift) { keyed.current = false; park(false); }
  };
  const up = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') {
      const from = dragFrom.current; dragFrom.current = null;
      // A plain click holds or lets go. Dragging it somewhere means leave it there.
      if (from) park(Math.hypot(e.clientX - from.x, e.clientY - from.y) < TAP ? !from.wasParked : true);
      return;
    }
    const tapped = e.isPrimary && !pinch.current && (held.current ? grabbed.current.still && e.timeStamp - grabbed.current.t < TAP_MS
      : !!press.current && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) < TAP);
    cancel(e);
    if (tapped) { const p = where(e); restUntil.current = performance.now() + REST; mine(); glide(p.x, p.y, 240); }
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (onZoom && '+=-_'.includes(e.key)) { e.preventDefault(); mine(); keyed.current = true; zoomTo.current('+='.includes(e.key) ? 1 : -1); return; }
    const s = (e.shiftKey ? 0.16 : 0.05) / zoom, d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (!d) return;
    e.preventDefault(); mine(); keyed.current = true; park(true);
    at.current = inside(at.current.x + d[0], at.current.y + d[1]); draw();
  };

  return (
    <div ref={box} className="relative aspect-square w-full cursor-crosshair select-none" style={{ touchAction: 'pan-y', WebkitTouchCallout: 'none' }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={leave} onPointerCancel={cancel} onLostPointerCapture={e => { if (e.target === e.currentTarget) cancel(e); /* picking up the glass moves the grip off a child, which isn't letting go */ }} onContextMenu={e => { if (held.current) e.preventDefault(); }}>
      <canvas ref={base} role="img" aria-label={label} className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${slide ? 'opacity-100' : 'opacity-0'}`} />
      {children}
      <button ref={knob} type="button" aria-label={`Magnifier. Arrow keys move it${onZoom ? ', plus and minus zoom' : ''}.`} onKeyDown={key} data-held={isParked || undefined}
        onFocus={e => { if (e.currentTarget.matches(':focus-visible')) keyed.current = true; }} onBlur={() => { keyed.current = false; if (drift) park(false); }}
        className={`tl-lens ${slide ? '' : 'opacity-0'}`} style={{ width: `${lens * 200}%`, left: '60%', top: '40%' }}>
        <canvas ref={glass} width={420} height={420} aria-hidden="true" className="relative h-full w-full rounded-full" />
      </button>
    </div>
  );
});
