import { useId } from 'react';

/** The curve is a stylised survival step line: it starts at the lime dot (time zero) and steps down. */
export const LOGO_CURVE = 'M14 22H23V28.5H31V36H37V41.5H50';

export const LogoMark = ({ size = 36, className = '' }: { size?: number; className?: string }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={`rd-logo ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`lg-${id}`} cx="86%" cy="8%" r="88%">
          <stop offset="0" stopColor="#F08A5D" />
          <stop offset=".42" stopColor="#8B5CF6" stopOpacity=".78" />
          <stop offset="1" stopColor="#1E1C1B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="19" fill="#1E1C1B" />
      <rect className="rd-logo-glow" width="64" height="64" rx="19" fill={`url(#lg-${id})`} />
      <path className="rd-logo-curve" d={LOGO_CURVE} pathLength={1} stroke="#fff" strokeWidth="4.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle className="rd-logo-dot" cx="14" cy="22" r="5.6" fill="#DDF247" />
    </svg>
  );
};

export const Wordmark = ({ className = '' }: { className?: string }) => (
  <span className={`text-[18px] font-medium tracking-[-0.02em] ${className}`}>Onco<span className="font-light opacity-45">Sync</span></span>
);
