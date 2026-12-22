import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { motion, useMotionValue, useReducedMotion, useScroll, useTransform, useMotionValueEvent } from 'framer-motion';

/** Small drawn scenes for the older projects. They illustrate the idea, they are not the original builds. */
const Frame = ({ hint, children }: { hint: string; children: React.ReactNode }) => (
  <figure className="rd-solid overflow-hidden p-3">
    {children}
    <figcaption className="px-1 pt-3 text-[13px] text-muted-foreground">{hint} <span className="opacity-75">Drawing, not the original build.</span></figcaption>
  </figure>
);

/** 0 to 1 while the scene crosses the screen. The pointer takes over once someone drags across it. */
function useSceneProgress() {
  const ref = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const t = useMotionValue(0.35);
  useMotionValueEvent(scrollYProgress, 'change', v => { if (!held.current && !reduce) t.set(Math.min(1, Math.max(0, (v - 0.15) / 0.7))); });
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    held.current = true;
    t.set(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
  };
  return { ref, t, bind: { onPointerMove, onPointerLeave: () => { held.current = false; } } };
}

export function SolarScene() {
  const { ref, t, bind } = useSceneProgress();
  const angle = (v: number) => Math.PI * (0.88 - 0.76 * v);
  const cx = useTransform(t, v => 200 + Math.cos(angle(v)) * 160);
  const cy = useTransform(t, v => 190 - Math.sin(angle(v)) * 145);
  const tilt = useTransform(t, v => 90 - (angle(v) * 180) / Math.PI);
  return (
    <Frame hint="Move across it. The panel turns to face the sun.">
      <div ref={ref} {...bind} className="touch-pan-y rounded-[20px] bg-gradient-to-b from-[#BFD7FF] to-[#FFE6CF]">
        <svg viewBox="0 0 400 240" className="block w-full" aria-hidden="true">
          <path d="M51 137 A160 145 0 0 1 349 137" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round" />
          <motion.circle cx={cx} cy={cy} r="34" fill="#FFD25E" opacity=".35" />
          <motion.circle cx={cx} cy={cy} r="20" fill="#FFB937" />
          <rect y="214" width="400" height="26" fill="#1E1C1B" opacity=".12" />
          <path d="M196 170h8v44h-8z M172 210h56v8h-56z" fill="#1E1C1B" />
          <motion.g style={{ rotate: tilt, transformBox: 'view-box', transformOrigin: '200px 170px' }}>
            <rect x="130" y="158" width="140" height="14" rx="3" fill="#24348F" stroke="#1E1C1B" strokeWidth="2" />
            {[153, 177, 200, 223, 247].map(x => <path key={x} d={`M${x} 158v14`} stroke="#9FB2F5" strokeWidth="1.5" />)}
          </motion.g>
          <circle cx="200" cy="172" r="6" fill="#DDF247" stroke="#1E1C1B" strokeWidth="2" />
        </svg>
      </div>
    </Frame>
  );
}

const roadY = (x: number) => 140 + Math.sin(x / 52) * 34;
const ROAD = Array.from({ length: 81 }, (_, i) => `${i ? 'L' : 'M'}${i * 5} ${roadY(i * 5).toFixed(1)}`).join(' ');

export function CarScene() {
  const { ref, t, bind } = useSceneProgress();
  const car = useRef<SVGGElement>(null);
  // A plain attribute keeps the pivot at the car's own centre in every browser.
  const place = (v: number) => {
    const x = 40 + v * 320, slope = (Math.cos(x / 52) * 34) / 52;
    car.current?.setAttribute('transform', `translate(${x.toFixed(1)} ${roadY(x).toFixed(1)}) rotate(${((Math.atan(slope) * 180) / Math.PI).toFixed(1)})`);
  };
  useMotionValueEvent(t, 'change', place);
  useEffect(() => place(t.get()));
  return (
    <Frame hint="Move across it, or just scroll. The car stays on the road.">
      <div ref={ref} {...bind} className="touch-pan-y rounded-[20px] bg-[#DDE8DF]">
        <svg viewBox="0 0 400 240" className="block w-full" aria-hidden="true">
          <path d={ROAD} fill="none" stroke="#1E1C1B" strokeWidth="52" />
          <path d={ROAD} fill="none" stroke="#DDF247" strokeWidth="2.5" strokeDasharray="12 10" />
          <g ref={car}>
            <path d="M20 -5L68 -22V22L20 5Z" fill="#DDF247" opacity=".35" />
            <path d="M-15 -14h9v28h-9z M8 -14h9v28h-9z" fill="#0c0b0b" stroke="#fff" strokeWidth=".6" />
            <rect x="-22" y="-11" width="46" height="22" rx="7" fill="#F08A5D" />
            <rect x="-10" y="-8" width="20" height="16" rx="4" fill="#FFE6D8" />
          </g>
        </svg>
      </div>
    </Frame>
  );
}

const KEYS = ['A', 'P', 'O', 'C', '1'];

export function KeyboardScene() {
  const [presses, setPresses] = useState(0);
  const lit = Math.min(presses, 10);
  return (
    <Frame hint="Press the keys. Pressure on a piezoelectric part makes a small voltage.">
      <div className="rounded-[20px] bg-[#1E1C1B] px-4 py-7 sm:px-8 sm:py-9">
        <div className="mx-auto flex max-w-[340px] gap-1.5" role="img" aria-label={`${lit} of 10 lights on`}>
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className={`h-3 flex-1 rounded-full transition-[background-color,box-shadow] duration-200 ${i < lit ? 'bg-[var(--rd-lime)] shadow-[0_0_14px_rgba(221,242,71,.8)]' : 'bg-white/15'}`} />
          ))}
        </div>
        <div className="mx-auto mt-7 grid max-w-[340px] grid-cols-5 gap-2">
          {KEYS.map(k => (
            <button key={k} type="button" aria-label={`Key ${k}`} onClick={() => setPresses(n => (n >= 10 ? 1 : n + 1))}
              className="h-14 rounded-xl bg-[#F6F2EE] text-[18px] font-medium text-[#1E1C1B] shadow-[0_6px_0_#a79f98] transition-[transform,box-shadow] duration-75 active:translate-y-[5px] active:shadow-[0_1px_0_#a79f98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rd-lime)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1E1C1B]">
              {k}
            </button>
          ))}
        </div>
      </div>
    </Frame>
  );
}
