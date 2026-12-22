import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

/** Where on the screen you are "reading", as a share of its height. */
export const READ_LINE = 0.55;
const PAIRS = [['#E2734A', '#3F51C8'], ['#7457D2', '#B7CC1F'], ['#3F51C8', '#E2734A'], ['#B7CC1F', '#7457D2']];
const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** DNA down the side of the story. It is open and grey ahead of you, then twists shut and colours in as you read. */
export function DnaRail() {
  const rail = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const box = rail.current, el = canvas.current, g = el?.getContext?.('2d');
    if (!box || !el || !g) return;
    let raf = 0, w = 0, h = 0, spin = 0, head = NaN;

    const size = () => {
      const d = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth; h = el.clientHeight;
      el.width = Math.round(w * d); el.height = Math.round(h * d);
      g.setTransform(d, 0, 0, d, 0, 0);
    };

    const draw = (time: number) => {
      raf = 0;
      const r = box.getBoundingClientRect(), top = el.getBoundingClientRect().top;
      const goal = Math.min(r.height, Math.max(0, window.innerHeight * READ_LINE - r.top));
      if (Number.isNaN(head) || reduce) head = goal;
      head += (goal - head) * 0.14;
      spin = reduce ? 0 : head * 0.011;
      g.clearRect(0, 0, w, h);
      const off = r.top - top; // canvas y = story y + off
      const y0 = Math.max(0, -off), y1 = Math.min(r.height, h - off);
      const c = w / 2, amp = w * 0.36, k = (Math.PI * 2) / (w * 2.6);
      /** x of one strand, and how far it is toward the viewer. */
      const at = (y: number, s: 1 | -1): [number, number] => {
        const open = smooth((y - head + 20) / 170), t = y * k - spin;
        const wave = Math.sin(y * 0.03 + s) * 1.2;
        return [c + s * ((1 - open) * Math.sin(t) * amp + open * (amp * 1.12 + wave)), (1 - open) * s * Math.cos(t)];
      };

      for (let n = Math.ceil(y0 / 13); n * 13 < y1; n++) {
        const y = n * 13, read = y <= head, [a] = at(y, 1), [b] = at(y, -1);
        const mid = (a + b) / 2, gap = smooth((y - head + 20) / 110) * 0.55, [ca, cb] = PAIRS[n % 4];
        g.lineWidth = 2.2; g.lineCap = 'round'; g.globalAlpha = read ? 0.85 : 0.75;
        for (const [x, col] of [[a, ca], [b, cb]] as const) {
          g.strokeStyle = read ? col : '#cfcac5';
          g.beginPath(); g.moveTo(x, y + off); g.lineTo(x + (mid - x) * (1 - gap), y + off); g.stroke();
        }
      }
      g.globalAlpha = 1;
      // Back halves first, so the strands cross over each other properly.
      for (const front of [false, true]) for (const s of [1, -1] as const) {
        for (let y = y0; y < y1; y += 4) {
          const [x, z] = at(y, s), [x2] = at(y + 4, s);
          if (z >= 0 !== front) continue;
          g.strokeStyle = y > head ? '#c4beb8' : s === 1 ? '#3F51C8' : '#E2734A';
          g.lineWidth = 3 + z * 0.9;
          g.beginPath(); g.moveTo(x, y + off); g.lineTo(x2, y + 4 + off); g.stroke();
        }
      }
      if (head > 0 && head < r.height) {
        const y = head + off;
        g.fillStyle = 'rgba(221,242,71,.35)'; g.beginPath(); g.arc(c, y, w * 0.34, 0, 7); g.fill();
        g.fillStyle = '#DDF247'; g.strokeStyle = '#1E1C1B'; g.lineWidth = 2; g.beginPath(); g.arc(c, y, 5, 0, 7); g.fill(); g.stroke();
      }
      if (Math.abs(goal - head) > 0.4 && time) ask();
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const resize = () => { size(); ask(); };

    resize();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', resize);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(ask);
    ro?.observe(box);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', ask); window.removeEventListener('resize', resize); ro?.disconnect(); };
  }, [reduce]);

  return (
    <div ref={rail} aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-6 sm:left-1 sm:w-8 lg:left-0 lg:w-12">
      <canvas ref={canvas} className="sticky top-0 block h-screen max-h-full w-full" />
    </div>
  );
}
