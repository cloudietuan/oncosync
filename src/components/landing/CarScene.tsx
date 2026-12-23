import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useReducedMotion } from 'framer-motion';
import { CupSoda, Pause, Play } from 'lucide-react';
import { CUP, drive, fromCar, INNER, OUTER, placeCup, read, SENSOR, START_CAR, VIEW, type Car, type Pt } from './carTrack';

const INK = '#1E1C1B';

/** The car on our real track, seen from above like the lap video next to it. Two floor sensors steer it and a front sensor stops it. */
export function CarScene() {
  const box = useRef<HTMLDivElement>(null);
  const car = useRef<Car>(START_CAR);
  const cup = useRef<Pt | null>(null);
  const [, draw] = useState(0);
  const [seen, setSeen] = useState(false);
  const reduce = useReducedMotion();
  const [choice, setChoice] = useState<boolean | null>(null);
  const on = choice ?? !reduce;

  useEffect(() => {
    if (!box.current || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.2 });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!on || !seen) return;
    let id = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const next = drive(car.current, cup.current, dt);
      if (next !== car.current) {
        car.current = next;
        draw(n => n + 1);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [on, seen]);

  const setCup = (p: Pt | null) => { cup.current = p; draw(n => n + 1); };
  const tap = (e: MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setCup(placeCup(car.current, { x: ((e.clientX - r.left) / r.width) * VIEW.w, y: ((e.clientY - r.top) / r.height) * VIEW.h }));
  };

  const c = car.current, s = read(c, cup.current);
  const eyes = [[-1, s.left], [1, s.right]] as const;
  const status = s.cup ? 'Cup ahead, so it stops.' : s.left ? 'Left sensor sees white, so it turns right.' : s.right ? 'Right sensor sees white, so it turns left.' : 'Black under both sensors, so it goes straight.';
  const chip = 'inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <figure className="rd-solid h-full min-w-0 overflow-hidden p-3">
      <div ref={box} className="overflow-hidden rounded-[20px] bg-[#2F5FC4]">
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} onClick={tap} className="block w-full cursor-pointer" role="img"
          aria-label="Our track from above, a black lane with white edges and a yellow middle. A small car follows the lane by itself.">
          <rect x="9" y="17" width="282" height="388" fill="#F2CE2E" />
          <rect x="20" y="27" width="264" height="368" fill="#F7F5F2" />
          <polygon points={OUTER.map(p => p.join(',')).join(' ')} fill="#292B2E" />
          <rect x={INNER.x} y={INNER.y} width={INNER.w} height={INNER.h} fill="#F7F5F2" />
          <rect x={INNER.x + 11} y={INNER.y + 11} width={INNER.w - 22} height={INNER.h - 22} fill="#F2CE2E" />
          <path d="M37 213H92M221 213H276" stroke="#000" strokeOpacity=".35" />

          {cup.current && (
            <g transform={`translate(${cup.current.x} ${cup.current.y})`} data-cup>
              <circle r={CUP} cx="-5" cy="-5" fill="#000" opacity=".4" />
              <circle r={CUP} fill="#fff" stroke={INK} strokeWidth="1.5" /><circle r={CUP - 4} fill="#E3E4E4" stroke="#BDB5AE" /><circle r="9" cx="1" cy="1" fill="#F3F3F2" />
            </g>
          )}

          <g transform={`translate(${c.x.toFixed(2)} ${c.y.toFixed(2)}) rotate(${((c.a * 180) / Math.PI).toFixed(2)})`} stroke={INK} strokeWidth="1.2">
            <path d="M40 0L114 -40A130 130 0 0 1 114 40Z" fill={s.cup ? '#FF6B4A' : '#9CC2FF'} opacity={s.cup ? 0.5 : 0.16} stroke="none" />
            <rect x="-15" y="-29" width="31" height="9" rx="3" fill="#D9322B" /><rect x="-15" y="20" width="31" height="9" rx="3" fill="#D9322B" />
            <path d="M-36 -13L-27 -22H12Q31 -19 34 -7V7Q31 19 12 22H-27L-36 13Z" fill="#F7F5F2" />
            <g stroke="#B9B2AB" strokeWidth="2" strokeLinecap="round"><path d="M17 -14L23 -10M12 -16L18 -11M17 14L23 10M12 16L18 11" /></g>
            <rect x="-42" y="-8" width="10" height="16" rx="1.5" fill="#6A6663" />
            <rect x="-31" y="-12" width="25" height="21" rx="2" fill="#2467C9" /><rect x="-27" y="-8" width="13" height="4" fill="#173F80" stroke="none" />
            <rect x="-3" y="-14" width="18" height="28" rx="2" fill="#FFF7E3" />
            <g fill="none" strokeWidth="1.3"><path d="M-12 -10C-4 -21 6 -20 7 -11M-14 2C-6 12 0 -2 6 6S14 14 18 8" stroke="#D9322B" /><path d="M-9 6C-4 20 8 18 12 10M-10 -4C0 -6 2 6 13 3M12 -10C22 -16 24 -14 22 -20M12 11C20 16 24 14 22 20" /></g>
            <circle cx="1" cy="-8" r="2.4" fill="#FF3B30" stroke="none" /><circle cx="10" cy="-1" r="2.4" fill="#FF3B30" stroke="none" />
            <rect x="28" y="-11" width="5" height="22" rx="1.5" fill="#3C7BD9" />
            <rect x="33" y="-9" width="8" height="7.5" rx="2" fill="#D5DAE0" /><rect x="33" y="1.5" width="8" height="7.5" rx="2" fill="#D5DAE0" />
          </g>
          {eyes.map(([side, white]) => {
            const p = fromCar(c, SENSOR.fwd, side * SENSOR.side);
            return <circle key={side} cx={p.x} cy={p.y} r="4.4" fill={white ? '#FF6B4A' : '#DDF247'} stroke={INK} strokeWidth="1.3" />;
          })}
        </svg>
      </div>
      <div className="flex flex-wrap gap-2 px-1 pt-3">
        <button type="button" onClick={() => setCup(cup.current ? null : placeCup(car.current))} className={`${chip} bg-[#1E1C1B] text-white hover:bg-black`}>
          <CupSoda size={15} aria-hidden="true" />{cup.current ? 'Take the cup away' : 'Put a cup in the way'}
        </button>
        <button type="button" onClick={() => setChoice(!on)} className={`${chip} bg-black/[.06] hover:bg-black/10`}>
          {on ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}{on ? 'Pause' : 'Drive'}
        </button>
      </div>
      <figcaption className="px-1 pt-3 text-[13px] leading-relaxed text-muted-foreground">
        <span className="block font-medium text-foreground">{status}</span>
        Drawn from the video. A lap takes the real car about 10 seconds, and it stops 16 to 19 cm from the cup. Tap the track to move the cup.
      </figcaption>
    </figure>
  );
}
