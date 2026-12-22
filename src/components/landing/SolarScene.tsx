import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';
import { headToWorld, miniPower, stepTracker, sunVector, type Mini, type Pose, type V3 } from './solarTracker';

const W = 400, H = 350, CX = 200, FLOOR = 306, S = 74;
const CAM = 0.2;
const PIVOT = 1.72;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const project = ([x, y, z]: V3): [number, number] => [CX + x * S, FLOOR - (y * Math.cos(CAM) - z * Math.sin(CAM)) * S];
const pts = (vs: V3[]) => vs.map(v => project(v).map(n => n.toFixed(1)).join(',')).join(' ');
const spin = ([x, y, z]: V3, a: number): V3 => [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)];

/** The sun sits in the sky where the pointer is. That spot also sets the direction it shines from. */
const sunSpot = (p: Pose) => ({ x: CX + (p.turn / 0.95) * 160, y: 118 - ((p.tilt - 0.35) / 0.8) * 86 });
const sunAt = (fx: number, fy: number): Pose => ({ turn: (fx - 0.5) * 1.9, tilt: 1.15 - clamp(fy / 0.6, 0, 1) * 0.8 });

const MINI_AT: Record<Mini, V3> = { left: [-1.2, 0, 0], right: [1.2, 0, 0], top: [0, 0.98, 0], bottom: [0, -0.98, 0] };
const M = 0.2, L = 0.14;
const MINI_CORNERS: Record<Mini, V3[]> = {
  left: [[-L, -M, -L], [-L, M, -L], [L, M, L], [L, -M, L]],
  right: [[-L, -M, L], [-L, M, L], [L, M, -L], [L, -M, -L]],
  top: [[-M, -L, L], [M, -L, L], [M, L, -L], [-M, L, -L]],
  bottom: [[-M, -L, -L], [M, -L, -L], [M, L, L], [-M, L, L]],
};
const INK = '#1E1C1B', WOOD = '#D9A66C', WOOD_DARK = '#B98249', WOOD_LIGHT = '#EBC591';

function Disc({ y, r, h, fill }: { y: number; r: number; h: number; fill: string }) {
  const [, top] = project([0, y + h, 0]), [, low] = project([0, y, 0]);
  const rx = r * S, ry = rx * Math.sin(CAM);
  return (
    <g stroke={INK} strokeWidth="1.5">
      <path d={`M${CX - rx} ${top}V${low}A${rx} ${ry} 0 0 0 ${CX + rx} ${low}V${top}`} fill={WOOD_DARK} />
      <ellipse cx={CX} cy={top} rx={rx} ry={ry} fill={fill} />
    </g>
  );
}

const Tag = ({ x, y, to, end, children }: { x: number; y: number; to: [number, number]; end?: boolean; children: string }) => (
  <g>
    <path d={`M${x + (end ? -children.length * 6.6 - 4 : children.length * 6.6 + 4)} ${y - 4}L${to[0].toFixed(1)} ${to[1].toFixed(1)}`} stroke={INK} strokeWidth="1.2" fill="none" />
    <circle cx={to[0]} cy={to[1]} r="2.6" fill={INK} />
    <text x={x} y={y} textAnchor={end ? 'end' : 'start'} fontSize="13" fontWeight="500" fill={INK}>{children}</text>
  </g>
);

const START: Pose = { turn: -0.6, tilt: 0.6 };

/** Our tracker, drawn from the poster photos. Four small panels steer two motors, with no computer. */
export function SolarScene() {
  const box = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const pose = useRef<Pose>(START);
  const target = useRef<Pose>(START);
  const frame = useRef(0);
  const [view, setView] = useState({ pose: START, sun: START });
  const reduce = useReducedMotion();

  const aim = (next: Pose) => {
    target.current = next;
    if (reduce) { pose.current = next; setView({ pose: next, sun: next }); return; }
    if (frame.current) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pose.current = stepTracker(pose.current, sunVector(target.current), dt);
      setView({ pose: pose.current, sun: target.current });
      const off = Math.abs(pose.current.turn - target.current.turn) + Math.abs(pose.current.tilt - target.current.tilt);
      frame.current = off > 0.004 ? requestAnimationFrame(tick) : 0;
    };
    frame.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => { cancelAnimationFrame(frame.current); frame.current = 0; }, []);

  const { scrollYProgress } = useScroll({ target: box, offset: ['start end', 'end start'] });
  useMotionValueEvent(scrollYProgress, 'change', v => {
    if (held.current || reduce) return;
    const t = clamp((v - 0.15) / 0.7, 0, 1);
    aim({ turn: (t - 0.5) * 1.7, tilt: 0.45 + Math.sin(Math.PI * t) * 0.6 });
  });
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    held.current = true;
    aim(sunAt(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)));
  };

  const p = view.pose;
  const sun = sunSpot(view.sun);
  const power = miniPower(p, sunVector(view.sun));
  const head = (v: V3): V3 => { const [x, y, z] = headToWorld(v, p); return [x, y + PIVOT, z]; };
  const base = (v: V3) => spin(v, p.turn);
  const upright = (side: 1 | -1) => {
    const x = 0.34 * side, w = 0.06, d = 0.13, y0 = 0.52, y1 = PIVOT + 0.12;
    const wide: V3[] = [[x, y0, -d], [x, y0, d], [x, y1, d], [x, y1, -d]];
    const front: V3[] = [[x - w, y0, d], [x + w, y0, d], [x + w, y1, d], [x - w, y1, d]];
    return (
      <g key={side} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
        <polygon points={pts(wide.map(base))} fill={WOOD_DARK} />
        <polygon points={pts(front.map(base))} fill={WOOD_LIGHT} />
      </g>
    );
  };
  const wheel = Array.from({ length: 28 }, (_, i): V3 => { const a = (i / 28) * Math.PI * 2; return [0.12, PIVOT - 0.16 + Math.sin(a) * 0.42, Math.cos(a) * 0.42]; });
  const tiltMotor = project(base([0.46, 0.98, 0.14]));
  const turnMotor = project([1.02, 0.42, 0.25]);
  const bar = (a: V3, b: V3, width: number, color: string) => {
    const [x1, y1] = project(head(a)), [x2, y2] = project(head(b));
    return <><path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={INK} strokeWidth={width + 3} strokeLinecap="round" /><path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={color} strokeWidth={width} strokeLinecap="round" /></>;
  };
  const cell = (u: number, v: number): V3 => head([u * 0.88, v * 0.56, 0.42]);
  const main = project(cell(-0.8, 0.55)), mini = project(head(p.turn > 0.3 ? MINI_AT.bottom : MINI_AT.right));
  const belt: [number, number] = [CX - 0.5 * S, project([0, 0.24, 0.3])[1]];
  const gap = Math.max(Math.abs(power.right - power.left), Math.abs(power.top - power.bottom));

  return (
    <figure className="rd-solid min-w-0 overflow-hidden p-3">
      <div ref={box} onPointerMove={onPointerMove} onPointerDown={onPointerMove} onPointerLeave={() => { held.current = false; }}
        className="cursor-crosshair touch-pan-y overflow-hidden rounded-[20px] bg-gradient-to-b from-[#BFD7FF] to-[#FFE6CF]">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img"
          aria-label="Drawing of our solar tracker. A main panel sits above four small panels on a wooden cross. The small panels power a turn motor and a tilt motor until both sides get the same light.">
          <circle cx={sun.x} cy={sun.y} r="32" fill="#FFD25E" opacity=".4" />
          <circle cx={sun.x} cy={sun.y} r="19" fill="#FFB937" />
          <rect y={FLOOR + 4} width={W} height={H - FLOOR} fill={INK} opacity=".12" />

          <polygon points={pts([[-1.25, 0, -0.85], [1.25, 0, -0.85], [1.25, 0, 0.85], [-1.25, 0, 0.85]])} fill={WOOD_LIGHT} stroke={INK} strokeWidth="1.5" />
          <Disc y={0.02} r={0.86} h={0.13} fill={WOOD} />
          <Disc y={0.17} r={0.62} h={0.1} fill="#4A4542" />
          <path d={`M${CX - 0.6 * S} ${project([0, 0.24, 0])[1]}L${turnMotor[0]} ${turnMotor[1] - 3}M${CX + 0.3 * S} ${project([0, 0.24, 0.55])[1]}L${turnMotor[0]} ${turnMotor[1] + 5}`} stroke={INK} strokeWidth="2.5" fill="none" />
          <Disc y={0.32} r={0.8} h={0.15} fill={WOOD} />
          <rect x={turnMotor[0] - 9} y={turnMotor[1] - 13} width="18" height="28" rx="4" fill="#8E97A3" stroke={INK} strokeWidth="1.5" />

          {upright(p.turn > 0 ? 1 : -1)}
          <polygon points={pts(wheel.map(base))} fill={WOOD} stroke={INK} strokeWidth="1.5" />
          {upright(p.turn > 0 ? -1 : 1)}
          <rect x={tiltMotor[0] - 8} y={tiltMotor[1] - 10} width="16" height="20" rx="4" fill="#8E97A3" stroke={INK} strokeWidth="1.5" />

          {bar(MINI_AT.top, MINI_AT.bottom, 7, WOOD_LIGHT)}
          {bar(MINI_AT.left, MINI_AT.right, 7, WOOD_LIGHT)}
          {(Object.keys(MINI_AT) as Mini[]).map(m => (
            <polygon key={m} data-mini={m} points={pts(MINI_CORNERS[m].map(c => head([c[0] + MINI_AT[m][0], c[1] + MINI_AT[m][1], c[2] + 0.06])))}
              fill={`color-mix(in srgb, #DDF247 ${Math.round(clamp((power[m] - 0.35) / 0.35, 0, 1) * 100)}%, #24348F)`} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          ))}
          {bar([0, 0, 0], [0, 0, 0.4], 5, '#8E97A3')}
          <polygon points={pts([cell(-1, -1), cell(1, -1), cell(1, 1), cell(-1, 1)])} fill="#24348F" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          {[-0.6, -0.2, 0.2, 0.6].map(u => <polyline key={u} points={pts([cell(u, -1), cell(u, 1)])} stroke="#9FB2F5" strokeWidth="1.2" />)}
          <polyline points={pts([cell(-1, 0), cell(1, 0)])} stroke="#9FB2F5" strokeWidth="1.2" />

          <Tag x={10} y={136} to={main}>Main panel</Tag>
          <Tag x={10} y={258} to={belt}>Belt and pulley</Tag>
          <Tag x={390} y={136} end to={mini}>Mini panel</Tag>
          <Tag x={390} y={232} end to={tiltMotor}>Tilt motor</Tag>
          <Tag x={390} y={258} end to={turnMotor}>Turn motor</Tag>
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 px-1 pt-3" aria-hidden="true">
        {([['left', 'Left'], ['right', 'Right'], ['top', 'Top'], ['bottom', 'Bottom']] as const).map(([m, label]) => (
          <span key={m} className="flex items-center gap-2 text-[12px] text-muted-foreground">
            <span className="w-11">{label}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-black/10"><span className="block h-full rounded-full bg-[#24348F]" style={{ width: `${Math.round(power[m] * 100)}%` }} /></span>
          </span>
        ))}
      </div>
      <figcaption className="px-1 pt-3 text-[13px] leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">{gap > 0.05 ? 'One side gets more light, so the motor runs.' : 'Both sides match, so it stops.'}</span>{' '}
        Move the sun around. The bars show the light on each mini panel. Drawing, simplified from our build.
      </figcaption>
    </figure>
  );
}
