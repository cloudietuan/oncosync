/**
 * In-house "clay" 3D accents for the Rondesign UI (Creative Director, Dec 18 2026).
 * VlpClay: a Qβ virus-like particle drawn as a shaded icosahedron with surface knobs, projected in code.
 * HelixClay: a soft DNA ribbon. Both are decorative (aria-hidden) and stay still under reduced motion.
 */
const PHI = (1 + Math.sqrt(5)) / 2;
const V: [number, number, number][] = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI],
  [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
];
const F = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];

function rot([x, y, z]: number[], ax: number, ay: number) {
  const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
  const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
  return [x1, y * cx - z1 * sx, y * sx + z1 * cx];
}
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const LILAC = [205, 194, 250], SKY = [176, 198, 255], DEEP = [92, 104, 200];

function vlpFaces() {
  const P = V.map((v) => rot(v, 0.42, 0.62));
  const L = [-0.45, 0.7, 0.55];
  const faces = F.map((f, i) => {
    const [a, b, c] = f.map((k) => P[k]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const len = Math.hypot(...n); const nn = n.map((q) => q / len);
    const z = (a[2] + b[2] + c[2]) / 3;
    const lit = Math.max(0, nn[0] * L[0] + nn[1] * L[1] + nn[2] * L[2]);
    const base = i % 3 === 0 ? SKY : LILAC;
    const col = lit > 0 ? mix(mix(DEEP, base, 0.55 + 0.45 * lit), [255, 255, 255], lit * 0.35) : mix(DEEP, base, 0.45);
    return { pts: [a, b, c], z, front: nn[2] > 0, col };
  }).filter((f) => f.front).sort((p, q) => p.z - q.z);
  const knobs = P.map((p) => ({ p, z: p[2] })).filter((k) => k.z > -0.2).sort((a, b) => a.z - b.z);
  return { faces, knobs };
}
const { faces, knobs } = vlpFaces();

export function VlpClay({ size = 200, className = '' }: { size?: number; className?: string }) {
  const s = 44, c = 100;
  return (
    <svg viewBox="0 0 200 220" width={size} height={size * 1.1} className={`rd-float ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="vlp-sheen" cx="35%" cy="28%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity=".6" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <radialGradient id="vlp-knob" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#9FB2F5" /></radialGradient>
        <filter id="vlp-blur"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <ellipse cx="100" cy="196" rx="52" ry="9" fill="rgba(15,27,45,.12)" filter="url(#vlp-blur)" />
      <g>
        {faces.map((f, i) => (
          <polygon key={i} points={f.pts.map(([x, y]) => `${c + x * s},${c - y * s}`).join(' ')} fill={`rgb(${f.col.join(',')})`} stroke="rgba(255,255,255,.55)" strokeWidth="1" strokeLinejoin="round" />
        ))}
        <circle cx={c} cy={c} r={s * 1.85} fill="url(#vlp-sheen)" />
        {knobs.map(({ p }, i) => <circle key={i} cx={c + p[0] * s * 1.06} cy={c - p[1] * s * 1.06} r={7 + p[2] * 1.5} fill="url(#vlp-knob)" stroke="rgba(52,81,209,.25)" />)}
      </g>
    </svg>
  );
}

export function HelixClay({ width = 220, className = '' }: { width?: number; className?: string }) {
  const pts = (ph: number) => Array.from({ length: 41 }, (_, i) => { const x = 10 + i * 5; return `${x},${60 + Math.sin(i / 40 * Math.PI * 3 + ph) * 34}`; }).join(' ');
  const rungs = Array.from({ length: 12 }, (_, i) => { const t = (i + 0.5) / 12; const x = 10 + t * 200; const a = t * Math.PI * 3; return { x, y1: 60 + Math.sin(a) * 34, y2: 60 + Math.sin(a + Math.PI) * 34, d: Math.cos(a) }; });
  return (
    <svg viewBox="0 0 220 130" width={width} className={`rd-float ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="hx-a" x1="0" x2="1"><stop offset="0" stopColor="#3451D1" /><stop offset="1" stopColor="#7C5AC9" /></linearGradient>
        <linearGradient id="hx-b" x1="0" x2="1"><stop offset="0" stopColor="#0F8C77" /><stop offset="1" stopColor="#9FB2F5" /></linearGradient>
        <filter id="hx-blur"><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      <ellipse cx="110" cy="118" rx="90" ry="6" fill="rgba(15,27,45,.1)" filter="url(#hx-blur)" />
      {rungs.map((r, i) => <line key={i} x1={r.x} x2={r.x} y1={r.y1} y2={r.y2} stroke="#C9D3F7" strokeWidth="4" strokeLinecap="round" opacity={0.5 + 0.5 * Math.abs(r.d)} />)}
      <polyline points={pts(Math.PI)} fill="none" stroke="url(#hx-b)" strokeWidth="9" strokeLinecap="round" opacity=".85" />
      <polyline points={pts(0)} fill="none" stroke="url(#hx-a)" strokeWidth="9" strokeLinecap="round" />
      <polyline points={pts(0)} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="2.5" strokeLinecap="round" transform="translate(0,-2)" />
    </svg>
  );
}

/** A Fluent Emoji 3D object (MIT, Microsoft) on a soft tinted disc. */
export function Object3D({ name, tint = 'var(--rd-tint-sky)', size = 56 }: { name: 'stethoscope' | 'syringe' | 'clipboard' | 'microscope' | 'dna'; tint?: string; size?: number }) {
  return (
    <span className="relative grid place-items-center shrink-0 rounded-[18px]" style={{ width: size, height: size, background: tint, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.7)' }} aria-hidden="true">
      <img src={`/illustrations/${name}_3d.png`} alt="" width={size * 0.72} height={size * 0.72} loading="lazy" decoding="async" style={{ filter: 'drop-shadow(0 6px 8px rgba(15,27,45,.18))' }} />
    </span>
  );
}

/** Count-up for big numbers on first view; instant under reduced motion. */
import { useEffect, useRef, useState } from 'react';
export function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [v, setV] = useState(value);
  const done = useRef(false);
  useEffect(() => {
    if (done.current || typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    done.current = true;
    const t0 = performance.now(); let raf = 0;
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / 600); const e = 1 - (1 - k) ** 3; setV(value * e); if (k < 1) raf = requestAnimationFrame(tick); else setV(value); };
    setV(0); raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{v.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</>;
}
