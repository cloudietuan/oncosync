import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { millivolts } from './forceVolts';

const INK = '#1E1C1B';
const KEYS = [{ k: 'A', x: 60 }, { k: 'P', x: 122 }, { k: 'O', x: 184 }, { k: 'C', x: 246 }];
const W = 400, H = 312;
const TRAVEL = 14;

const spring = (x: number, top: number, bottom: number) => {
  const n = 7, h = (bottom - top) / n;
  return `M${x} ${top}` + Array.from({ length: n }, (_, i) => `L${x + (i % 2 ? -7 : 7)} ${(top + h * (i + 0.5)).toFixed(1)}`).join('') + `L${x} ${bottom}`;
};

const Note = ({ x, y, from, to, children }: { x: number; y: number; from: [number, number]; to: [number, number]; children: string }) => (
  <g>
    <path d={`M${from.join(' ')}L${to.join(' ')}`} stroke={INK} strokeWidth="1.2" /><circle cx={to[0]} cy={to[1]} r="2.6" fill={INK} />
    <text x={x} y={y} fontSize="13" fontWeight="500" fill={INK}>{children}</text>
  </g>
);

/** Our keyboard cut in half. Each switch taps a piezo disc, and the pulse runs to the supercapacitor. */
export function KeyboardScene() {
  const box = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(box, { once: true, amount: 0.6 });
  const [down, setDown] = useState(-1);
  const [hit, setHit] = useState({ n: 0, i: 0, mv: 0 });
  const [force, setForce] = useState(0.2);
  const [stored, setStored] = useState(0);
  const timers = useRef<number[]>([]);
  const later = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const press = (i: number, newtons: number) => {
    const mv = millivolts(newtons);
    setDown(i);
    setHit(h => ({ n: h.n + 1, i, mv }));
    setStored(s => Math.min(1, s + mv * 0.06));
    later(() => setDown(d => (d === i ? -1 : d)), 170);
  };
  // Types once by itself so people see what a key does.
  const intro = useRef(false);
  useEffect(() => {
    if (!inView || reduce || intro.current) return;
    intro.current = true;
    KEYS.forEach((_, i) => later(() => press(i, 0.2), 350 + i * 260));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- plays once
  }, [inView, reduce]);

  const ease = reduce ? undefined : { transition: 'transform 90ms ease-out' };
  const sag = down >= 0 ? 3 : 0;
  const size = hit.mv / 1.47;

  return (
    <figure className="rd-solid h-full min-w-0 overflow-hidden p-3">
      <div ref={box} className="relative overflow-hidden rounded-[20px] bg-gradient-to-b from-[#CFE0FF] to-[#EAF0FB]">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img"
          aria-label="Our keyboard cut in half. Under each key an L-shaped switch hangs above a brass piezo disc. Springs hold the key plate up. Wires run from the discs to a supercapacitor and a voltmeter.">
          <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
            <path d="M12 166H24V240H282V166H294V254H12Z" fill="#F7F5F2" />
            <path d="M60 245H306V206H330" fill="none" stroke="#D9322B" strokeWidth="2" />
            <path d="M356 184V132" fill="none" strokeWidth="2" />
            {!reduce && hit.n > 0 && (
              <motion.path key={hit.n} d={`M${KEYS[hit.i].x} 245H306V206H330`} fill="none" stroke="#DDF247" strokeWidth={4 + size * 5} strokeLinecap="round"
                initial={{ pathLength: 0.22, pathOffset: 0, opacity: 1 }} animate={{ pathLength: 0.22, pathOffset: 1, opacity: [1, 1, 0] }} transition={{ duration: 0.55, ease: 'easeOut' }} />
            )}

            {KEYS.map(({ k, x }, i) => {
              const on = down === i;
              return (
                <g key={k}>
                  <path d={`M${x - 24} 236Q${x} ${on ? 236 + 5 * size : 236} ${x + 24} 236`} stroke="#B98A2C" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <path d={`M${x - 13} 232Q${x} ${on ? 232 + 5 * size : 232} ${x + 13} 232`} stroke={on ? '#DDF247' : '#fff'} strokeWidth="4" strokeLinecap="round" fill="none" />
                  {on && [0, 1, 2].map(r => <path key={r} d={`M${x - 14 - r * 6} ${222 - r * 2}l${-5 - size * 4} ${-4 - size * 3}M${x + 26 + r * 4} ${222 - r * 3}l${5 + size * 4} ${-4 - size * 3}`} stroke="#E2A400" strokeWidth="2" strokeLinecap="round" />)}
                </g>
              );
            })}

            <path d={spring(34, 160 + sag, 240)} fill="none" stroke="#6F7883" strokeWidth="2" /><path d={spring(272, 160 + sag, 240)} fill="none" stroke="#6F7883" strokeWidth="2" />
            {KEYS.map(({ k, x }, i) => (
              <g key={k} style={{ ...ease, transform: `translateY(${down === i ? TRAVEL : 0}px)` }}>
                <path d={`M${x - 5} 128H${x + 5}V207H${x + 18}V215H${x - 5}Z`} fill="#A9D8C4" />
                <path d={`M${x - 20} 94H${x + 20}Q${x + 24} 94 ${x + 25} 98L${x + 29} 126Q${x + 29} 132 ${x + 24} 132H${x - 24}Q${x - 29} 132 ${x - 29} 126L${x - 25} 98Q${x - 24} 94 ${x - 20} 94Z`} fill="#fff" />
                <text x={x} y="119" textAnchor="middle" fontSize="17" fontWeight="500" fill={INK} stroke="none">{k}</text>
              </g>
            ))}
            <rect x="26" y="152" width="254" height="9" rx="2" fill="#DAD5CF" style={{ ...ease, transform: `translateY(${sag}px)` }} />

            <rect x="318" y="30" width="72" height="102" rx="12" fill="#7CC63F" /><rect x="326" y="40" width="56" height="32" rx="4" fill="#E9F1DC" />
            <circle cx="354" cy="102" r="17" fill="#2C2A29" /><path d="M354 102L364 91" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
            <text x="354" y="61" textAnchor="middle" fontSize="15" fontWeight="600" fill={INK} stroke="none">{hit.mv.toFixed(2)}</text>

            <rect x="330" y="184" width="52" height="42" rx="7" fill="#2C2A29" />
            <rect x="336" y="190" width="40" height="30" rx="3" fill="#4A4542" stroke="none" />
            <rect x="336" y={220 - 30 * stored} width="40" height={30 * stored} rx="3" fill="#DDF247" stroke="none" />
          </g>
          <text x="354" y="24" textAnchor="middle" fontSize="12" fill={INK}>Millivolts</text>
          <text x="356" y="243" textAnchor="middle" fontSize="11.5" fontWeight="500" fill={INK}>Supercapacitor</text>
          <Note x={10} y={290} from={[30, 276]} to={[34, 206]}>Spring</Note>
          <Note x={82} y={290} from={[122, 276]} to={[122, 196]}>L-shaped switch</Note>
          <Note x={216} y={290} from={[246, 276]} to={[246, 235]}>Piezo disc</Note>
        </svg>
        {KEYS.map(({ k, x }, i) => (
          <button key={k} type="button" aria-label={`Press key ${k}`} onClick={() => press(i, force)}
            className="absolute rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24348F]"
            style={{ left: `${((x - 31) / W) * 100}%`, width: `${(62 / W) * 100}%`, top: `${(84 / H) * 100}%`, height: `${(66 / H) * 100}%` }} />
        ))}
      </div>
      <label className="block px-1 pt-3 text-[13px]">
        <span className="flex justify-between"><span className="font-medium">How hard you press</span><span className="tabular-nums text-muted-foreground">{force.toFixed(2)} N</span></span>
        <input type="range" min={0.05} max={0.39} step={0.01} value={force} onChange={e => setForce(+e.target.value)} className="h-11 w-full accent-[#24348F]" />
      </label>
      <figcaption className="px-1 text-[13px] leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">Press the keys. Harder presses make more voltage.</span> Millivolts come from our weight test, read off the poster. The supercapacitor fills much faster here than it did for real.
      </figcaption>
    </figure>
  );
}
