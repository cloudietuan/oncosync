import { useId } from 'react';

/**
 * Code-drawn glass objects (our own art, no licence needed). Decorative only.
 * GlassOrb: a frosted sphere with rim light and a soft caustic. GlassRing: a glossy torus.
 */
export function GlassOrb({ size = 96, className = '', hue = 'warm' }: { size?: number; className?: string; hue?: 'warm' | 'cool' }) {
  const id = useId().replace(/:/g, '');
  const [a, b] = hue === 'warm' ? ['#FFE7D6', '#B9A4F2'] : ['#DDF3FF', '#7F8CF0'];
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={`rd-float ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}b`} cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".35" stopColor={a} stopOpacity=".7" /><stop offset="1" stopColor={b} stopOpacity=".85" /></radialGradient>
        <radialGradient id={`${id}r`} cx="50%" cy="50%" r="50%"><stop offset=".78" stopColor="#fff" stopOpacity="0" /><stop offset=".97" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <filter id={`${id}s`}><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      <ellipse cx="60" cy="110" rx="30" ry="5" fill="rgba(40,20,30,.22)" filter={`url(#${id}s)`} />
      <circle cx="60" cy="56" r="44" fill={`url(#${id}b)`} />
      <circle cx="60" cy="56" r="44" fill={`url(#${id}r)`} />
      <ellipse cx="44" cy="36" rx="16" ry="9" fill="#fff" opacity=".85" transform="rotate(-30 44 36)" />
      <path d="M30 78 Q60 96 92 70" stroke={`url(#${id}c)`} strokeWidth="5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function GlassRing({ size = 120, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 160 120" width={size} height={size * 0.75} className={`rd-float ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".45" stopColor="#F6C9B0" /><stop offset="1" stopColor="#9C8BEA" /></linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <filter id={`${id}s`}><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <ellipse cx="80" cy="108" rx="48" ry="6" fill="rgba(40,20,30,.2)" filter={`url(#${id}s)`} />
      <ellipse cx="80" cy="58" rx="56" ry="34" fill="none" stroke={`url(#${id}g)`} strokeWidth="22" opacity=".92" />
      <ellipse cx="80" cy="58" rx="56" ry="34" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="22" strokeDasharray="60 300" />
      <path d="M38 40 Q80 18 122 40" stroke={`url(#${id}h)`} strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}
