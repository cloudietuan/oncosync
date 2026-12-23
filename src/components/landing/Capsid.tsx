import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import data from '@/data/qbeta-1qbe.json';
import { VlpClay } from '@/components/rd/Clay';

/** Copies of the coat protein in one Qβ particle: 3 chains in the crystal unit × 60 icosahedral positions. */
export const COATS = data.chains.length * (data.ops.length / 9);

const VERT = `#version 300 es
in vec3 p; in vec2 k; uniform mat3 rot; uniform float aspect, px, cut, shown; out vec3 col; out float zc; out float rad;
void main(){
  vec3 q = rot * p; float r = length(p); bool tag = k.x > 2.5;
  rad = tag ? 5.2 : 3.4;
  float persp = 520. / (520. - q.z);
  gl_Position = vec4(q.x * persp / 178. / max(aspect,1.), q.y * persp / 178. / max(1./aspect,1.), -q.z / 400., 1.);
  gl_PointSize = rad * 2. * px * persp;
  if ((tag && k.y >= shown) || q.z > cut) gl_Position = vec4(2.,2.,2.,1.);
  vec3 a = k.x < .5 ? vec3(.40,.47,.93) : k.x < 1.5 ? vec3(.62,.50,.90) : vec3(.95,.58,.42);
  col = tag ? vec3(.87,.95,.28) : a * mix(.30, 1.08, smoothstep(104., 138., r));
  col *= mix(.45, 1.05, smoothstep(-140., 120., q.z)); zc = q.z;
}`;
const FRAG = `#version 300 es
precision highp float; in vec3 col; in float zc; in float rad; out vec4 o;
void main(){
  vec2 u = gl_PointCoord * 2. - 1.; float d = dot(u,u); if (d > 1.) discard;
  vec3 n = vec3(u.x, -u.y, sqrt(1. - d));
  float l = max(dot(n, normalize(vec3(-.5,.75,.6))), 0.), s = pow(max(dot(n, normalize(vec3(-.3,.5,1.))), 0.), 28.);
  o = vec4(col * (.38 + .78 * l) + s * .22, 1.);
  gl_FragDepth = .5 - (zc + n.z * rad) / 800.;
}`;

/** Position (Å from centre) plus [kind, order] for every point. kind 0-2 = protein chain, 3 = attached piece. */
function buildPoints() {
  const { ca, ops, chains, sites } = data;
  const n = ca.length / 3, out: number[] = [];
  const at = (m: number, i: number) => [0, 1, 2].map(r => (ops[m * 9 + r * 3] * ca[i * 3] + ops[m * 9 + r * 3 + 1] * ca[i * 3 + 1] + ops[m * 9 + r * 3 + 2] * ca[i * 3 + 2]) / 10);
  for (let m = 0; m < ops.length / 9; m++) {
    for (let i = 0; i < n; i++) out.push(...at(m, i), i < chains[0] ? 0 : i < chains[0] + chains[1] ? 1 : 2, 0);
    sites.forEach((s, c) => {
      const p = at(m, s), r = Math.hypot(...p), order = ((m * 3 + c) * 77) % COATS; // 77 and 180 share no factor, so pieces spread evenly
      for (let b = 0; b < 4; b++) out.push(...p.map(v => v * (1 + (5 + b * 6) / r)), 3, order);
    });
  }
  return new Float32Array(out);
}

function start(canvas: HTMLCanvasElement, get: () => { pieces: number; open: boolean; calm: boolean }) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const pts = buildPoints(), count = pts.length / 5;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
  for (const [name, size, off] of [['p', 3, 0], ['k', 2, 12]] as const) {
    const loc = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 20, off);
  }
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uRot = u('rot'), uAspect = u('aspect'), uPx = u('px'), uCut = u('cut'), uShown = u('shown');
  gl.enable(gl.DEPTH_TEST);

  let rx = 0.35, ry = 0.4, vx = 0, vy = 0, cut = 200, drag: { x: number; y: number } | null = null, visible = false, raf = 0, last = 0;
  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(50, now - (last || now)) / 16.7; last = now;
    const { pieces, open, calm } = get();
    if (!drag) { ry += (calm ? 0 : 0.0032 * dt) + vy; rx += vx; vx *= 0.93; vy *= 0.93; }
    rx = Math.max(-1.4, Math.min(1.4, rx));
    const goal = open ? 0 : 200; cut = calm ? goal : cut + (goal - cut) * Math.min(1, 0.07 * dt);
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const [cx, sx, cy, sy] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry)];
    gl.uniformMatrix3fv(uRot, false, [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
    gl.uniform1f(uAspect, w / h); gl.uniform1f(uPx, Math.min(w, h) / 356); gl.uniform1f(uCut, cut); gl.uniform1f(uShown, pieces);
    gl.drawArrays(gl.POINTS, 0, count);
    const moving = !calm || drag || Math.abs(vx) + Math.abs(vy) > 1e-4;
    if (visible && moving) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } };
  const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY }; vx = vy = 0; canvas.setPointerCapture(e.pointerId); kick(); };
  const move = (e: PointerEvent) => { if (!drag) return; vy = (e.clientX - drag.x) * 0.007; vx = (e.clientY - drag.y) * 0.007; ry += vy; rx += vx; drag = { x: e.clientX, y: e.clientY }; kick(); };
  const up = () => { drag = null; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }); io.observe(canvas);
  const ro = new ResizeObserver(kick); ro.observe(canvas);
  const turn = (a: number, b: number) => { ry += a; rx += b; kick(); };
  return { kick, turn, stop: () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); } };
}

/** The real Qβ capsid (PDB 1QBE), one bead per amino acid. Drag to turn it, cut it open, attach pieces. */
export function Capsid() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const calm = !!useReducedMotion();
  const [pieces, setPieces] = useState(0);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const state = useRef({ pieces, open, calm });
  state.current = { pieces, open, calm };
  const view = useRef<ReturnType<typeof start>>(null);
  useEffect(() => {
    if (!canvas.current || typeof WebGL2RenderingContext === 'undefined') { setFailed(true); return; }
    view.current = start(canvas.current, () => state.current);
    if (!view.current) setFailed(true);
    return () => view.current?.stop();
  }, []);
  useEffect(() => { view.current?.kick(); }, [pieces, open, calm]);

  return (
    <figure className="overflow-hidden rounded-[28px] bg-[#1E1C1B] text-[#F6F2EE] shadow-[var(--rd-shadow-lg)]">
      <div className="relative">
        {failed ? <div className="grid h-[340px] place-items-center"><VlpClay size={220} /></div> : (
          <canvas ref={canvas} tabIndex={0} role="img" aria-label="3D model of the Qβ virus-like particle. Drag or use the arrow keys to turn it."
            onKeyDown={e => { const d = ({ ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] } as Record<string, number[]>)[e.key]; if (d) { e.preventDefault(); view.current?.turn(d[0], d[1]); } }}
            className="block h-[340px] w-full cursor-grab touch-pan-y active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[var(--rd-lime)] sm:h-[520px]" />
        )}
        {!failed && (
          <button type="button" aria-pressed={open} onClick={() => setOpen(o => !o)} className="absolute right-4 top-4 min-h-[44px] rounded-full bg-white/15 px-5 text-[14px] font-medium backdrop-blur transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rd-lime)]">
            {open ? 'Close it' : 'Cut it open'}
          </button>
        )}
      </div>
      <div className="grid gap-5 border-t border-white/10 p-5 sm:grid-cols-[1fr_1fr] sm:gap-10 sm:p-7">
        <div>
          <label htmlFor="capsid-pieces" className="flex items-baseline justify-between gap-4 text-[15px]">
            <span>Attach APOC1 pieces</span><span className="rd-dot text-[28px]">{pieces}<span className="text-white/60">/{COATS}</span></span>
          </label>
          <input id="capsid-pieces" type="range" min={0} max={COATS} value={pieces} disabled={failed} onChange={e => setPieces(+e.target.value)} className="h-11 w-full cursor-pointer accent-[#DDF247]" />
        </div>
        <figcaption className="text-[13.5px] leading-relaxed text-white/75">
          The shell is the real Qβ structure, one bead per amino acid, {COATS} copies of one protein. The green pieces show the plan. We made the particles and the APOC1 piece in the lab, and joining them was the next step.{' '}
          <a href="https://www.rcsb.org/structure/1QBE" target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center text-white underline underline-offset-2">PDB 1QBE, Golmohammadi 1996</a>
        </figcaption>
      </div>
    </figure>
  );
}
