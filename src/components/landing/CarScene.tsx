import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useReducedMotion } from 'framer-motion';
import { CupSoda, Pause, Play } from 'lucide-react';
import { drive, fromCar, INNER, OUTER, placeCup, read, SENSOR, START_CAR, type Car, type Pt } from './carTrack';

const INK = '#1E1C1B';

/** The car on our real track, seen from above. Two floor sensors steer it and a front sensor stops it. */
export function CarScene() {
  const box = useRef<HTMLDivElement>(null);
  const car = useRef<Car>(START_CAR);
  const cup = useRef<Pt | null>(null);
  const trail = useRef<Pt[]>([]);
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
        const t = trail.current, end = t[t.length - 1];
        if (!end || Math.hypot(end.x - next.x, end.y - next.y) > 4) trail.current = [...t.slice(-44), { x: next.x, y: next.y }];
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
    setCup(placeCup(car.current, { x: ((e.clientX - r.left) / r.width) * 400, y: ((e.clientY - r.top) / r.height) * 300 }));
  };

  const c = car.current, s = read(c, cup.current);
  const eyes = [[-1, s.left], [1, s.right]] as const;
  const status = s.cup ? 'Cup ahead, so it stops.' : s.left ? 'Left sensor sees white, so it turns right.' : s.right ? 'Right sensor sees white, so it turns left.' : 'Black under both sensors, so it goes straight.';
  const chip = 'inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <figure className="rd-solid min-w-0 overflow-hidden p-3">
      <div ref={box} className="overflow-hidden rounded-[20px] bg-[#2F5FC4]">
        <svg viewBox="0 0 400 300" onClick={tap} className="block w-full cursor-pointer" role="img"
          aria-label="Our track from above, a black lane with white edges and a yellow middle. A small car follows the lane by itself.">
          <rect x="6" y="6" width="388" height="288" fill="#F2CE2E" />
          <rect x="13" y="13" width="374" height="274" fill="#F7F5F2" />
          <polygon points={OUTER.map(p => p.join(',')).join(' ')} fill="#292B2E" />
          <rect x={INNER.x} y={INNER.y} width={INNER.w} height={INNER.h} fill="#F7F5F2" />
          <rect x={INNER.x + 9} y={INNER.y + 9} width={INNER.w - 18} height={INNER.h - 18} fill="#F2CE2E" />
          {trail.current.map((p, i, all) => <circle key={i} cx={p.x} cy={p.y} r="1.8" fill="#DDF247" opacity={(i / all.length) * 0.8} />)}

          {cup.current && (
            <g transform={`translate(${cup.current.x} ${cup.current.y})`} data-cup>
              <circle r="13" cx="2" cy="3" fill="#000" opacity=".35" />
              <circle r="13" fill="#fff" stroke={INK} strokeWidth="1.5" /><circle r="9" fill="#E9E4DF" stroke="#BDB5AE" />
            </g>
          )}

          <g transform={`translate(${c.x.toFixed(2)} ${c.y.toFixed(2)}) rotate(${((c.a * 180) / Math.PI).toFixed(2)})`} stroke={INK} strokeWidth="1.2">
            <path d="M24 0L74 -30A80 80 0 0 1 74 30Z" fill={s.cup ? '#FF6B4A' : '#9CC2FF'} opacity={s.cup ? 0.55 : 0.22} stroke="none" />
            <rect x="-9" y="-24" width="21" height="7" rx="2.5" fill="#D9322B" /><rect x="-9" y="17" width="21" height="7" rx="2.5" fill="#D9322B" />
            <path d="M-25 -11Q-25 -17 -19 -17H14Q23 -15 24 -7V7Q23 15 14 17H-19Q-25 17 -25 11Z" fill="#F7F5F2" />
            <rect x="-21" y="-8" width="11" height="16" rx="1.5" fill="#55504C" />
            <rect x="-6" y="-9" width="17" height="18" rx="2" fill="#2467C9" />
            <path d="M-10 -5C-4 -15 6 -14 9 -7M-10 4C-6 14 8 14 9 6" stroke="#D9322B" fill="none" />
            <rect x="19" y="-8" width="6" height="16" rx="1.5" fill="#3C7BD9" />
            <circle cx="24" cy="-4" r="2.6" fill="#D5DAE0" /><circle cx="24" cy="4" r="2.6" fill="#D5DAE0" />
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
        Tap the track to move the cup. In our tests the real car stopped 16 to 19 cm away. Drawing, not to scale.
      </figcaption>
    </figure>
  );
}
