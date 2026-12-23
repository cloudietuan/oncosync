import { useEffect, useRef } from 'react';

const PAIRS = [['#E2734A', '#3F51C8'], ['#7457D2', '#B7CC1F'], ['#3F51C8', '#E2734A'], ['#B7CC1F', '#7457D2']];
const soft = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** What the opening tells the strands. Read every frame, so none of it re-renders React. */
export interface StrandCues { /** ms time they started wrapping round, 0 while the loading strand is still on its way */ from: number; /** time they were let go */ off: number; /** times a letter was typed */ beats: number[]; /** how hard the seal is being pulled, 0 to 1 */ pull: number }

/**
 * Two strands of DNA tied round the doors like ribbon on a box: one down the gap, one across behind the card.
 * They twang when you brush past, carry a bead of light out for every letter you type, and slip off when the doors open.
 */
export function DoorStrands({ cues, card, calm }: { cues: React.MutableRefObject<StrandCues>; card: React.RefObject<HTMLElement>; calm: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current, g = el?.getContext?.('2d');
    if (!el || !g) return;
    let raf = 0, w = 0, h = 0, last = performance.now(), spin = 0;
    const hand = { x: -999, y: -999 };
    const bend = [{ at: 0, by: 0, v: 0 }, { at: 0, by: 0, v: 0 }];
    const size = () => { const d = Math.min(2, window.devicePixelRatio || 1); w = el.clientWidth; h = el.clientHeight; el.width = Math.round(w * d); el.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0); };

    const strand = (upright: boolean, line: number, mid: number, long: number, now: number) => {
      const c = cues.current, b = bend[upright ? 0 : 1], amp = w < 600 ? 13 : 17, reach = Math.max(mid, long - mid) + 30;
      const grown = calm ? 1 : c.from ? (upright ? 1 : soft((now - c.from) / 900)) : 0, gone = c.off ? soft((now - c.off) / 1000) * reach : 0;
      if (!grown || gone >= reach) return;
      const beads = c.beats.map(t => (now - t) * 0.75);
      for (const way of [-1, 1]) {
        const far = Math.min(reach, reach * grown), P = (d: number, s: number) => {
          const thin = Math.min(1, (d - gone) / 60, (far - d) / 60 + (grown === 1 ? 1 : 0)), th = (d - gone) * 0.031 * way + spin + (s < 0 ? Math.PI : 0), along = mid + way * d;
          const off = line + Math.sin(th) * amp * thin * (1 + c.pull * 0.5) + b.by * Math.exp(-(((along - b.at) / 130) ** 2));
          return { x: upright ? off : along, y: upright ? along : off, z: Math.cos(th) };
        };
        g.lineCap = 'round';
        for (let d = Math.ceil(gone / 13) * 13, n = 0; d < far; d += 13) {
          n = Math.round(d / 13);
          const p = P(d, 1), q = P(d, -1), m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, lit = beads.some(x => Math.abs(x - d) < 34), [ca, cb] = PAIRS[n % 4];
          g.lineWidth = lit ? 4.5 : 2.2; g.globalAlpha = lit ? 1 : 0.8;
          for (const [o, col] of [[p, ca], [q, cb]] as const) { g.strokeStyle = lit ? '#C6DE2B' : col; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(m.x, m.y); g.stroke(); }
        }
        g.globalAlpha = 1;
        for (const front of [false, true]) for (const s of [1, -1]) {
          g.strokeStyle = s === 1 ? '#3F51C8' : '#E2734A'; g.lineWidth = front ? 3.8 : 2.6; g.beginPath();
          for (let d = gone, a = P(d, s); d < far; d += 5) { const e = P(Math.min(far, d + 5), s); if (a.z >= 0 === front) { g.moveTo(a.x, a.y); g.lineTo(e.x, e.y); } a = e; }
          g.stroke();
        }
      }
    };
    const draw = (now: number) => {
      const dt = Math.min(0.03, (now - last) / 1000), c = cues.current; last = now;
      spin += dt * (0.55 + c.pull * 5 + (c.off ? 7 : 0));
      c.beats = c.beats.filter(t => now - t < 1600);
      const r = card.current?.getBoundingClientRect(), across = r ? r.top + r.height / 2 : h / 2;
      ([[w / 2, hand.x, hand.y], [across, hand.y, hand.x]] as const).forEach(([line, side, along], i) => {
        const b = bend[i], d = side - line, near = Math.abs(d) < 90 ? (d >= 0 ? 1 : -1) * (90 - Math.abs(d)) * 0.7 : 0;
        if (near) b.at = along;
        b.v += ((near - b.by) * 190 - b.v * 6) * dt; b.by += b.v * dt;
      });
      g.clearRect(0, 0, w, h);
      strand(false, across, w / 2, w, now); strand(true, w / 2, across, h, now);
      raf = calm ? 0 : requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => { hand.x = e.clientX; hand.y = e.clientY; };
    const away = (e: PointerEvent) => { if (e.pointerType !== 'mouse') hand.x = hand.y = -999; };
    const resize = () => { size(); if (calm) draw(performance.now()); };
    size(); draw(performance.now());
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', away); window.addEventListener('pointercancel', away); window.addEventListener('resize', resize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', away); window.removeEventListener('pointercancel', away); window.removeEventListener('resize', resize); };
  }, [cues, card, calm]);
  return <canvas ref={ref} aria-hidden="true" className="lux-strands" />;
}
