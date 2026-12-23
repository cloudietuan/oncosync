import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Ribbon } from '@/components/rd/Logo';
import { DoorStrands, type StrandCues } from './DoorStrands';

const OPENED = 'oncosync-doors', GUEST = 'oncosync-guest';
const get = (k: string) => { try { return sessionStorage.getItem(k) ?? ''; } catch { return ''; } };
const put = (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } };

/** The opening shows once per visit. Links that point at a chapter skip it. */
export function useOpening() {
  const [showing, setShowing] = useState(() => !window.location.hash && get(OPENED) !== '1');
  const [guest, setGuest] = useState(() => get(GUEST));
  const enter = useCallback((name: string | null, done: boolean) => {
    if (name !== null) { setGuest(name); put(GUEST, name); }
    if (done) { put(OPENED, '1'); setShowing(false); }
  }, []);
  const replay = useCallback(() => { window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); setShowing(true); }, []);
  return { showing, guest, enter, replay };
}

const WHITE = [[255, 255, 255], [255, 244, 236], [255, 255, 255]];
/** How long the doors take once they start, and how long a name gets to be written first. */
const SWING = 1700, WRITE = 950;
/** Pull the seal this far, in pixels, and it lets go. */
const PULL = 84;

/** The hero line on the page behind, where the name ends up. */
export const GUEST_LINE = 'guest-line';

/**
 * The story arrives wrapped: two pale doors tied shut with DNA, and an invitation.
 * Put a name on it, then press the seal or pull it. The strands slip off, the doors open, and the name flies to its place on the page.
 */
export function StoryOpening({ guest, onEnter }: { guest: string; onEnter: (name: string | null, done: boolean) => void }) {
  const calm = !!useReducedMotion();
  const [name, setName] = useState(guest), [going, setGoing] = useState(false);
  // The loading strand ends its run down the gap between the doors. Hold the card back until it gets there.
  const [waiting, setWaiting] = useState(() => !calm && document.documentElement.classList.contains('booting'));
  const root = useRef<HTMLDivElement>(null), card = useRef<HTMLFormElement>(null), written = useRef<HTMLParagraphElement>(null), timer = useRef(0);
  const cues = useRef<StrandCues>({ from: 0, off: 0, beats: [], pull: 0 });
  const grip = useRef<{ x: number; y: number; far: number } | null>(null), pulled = useRef(false);
  const said = name.trim().replace(/\s+/g, ' ');

  useEffect(() => {
    const back = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    root.current?.focus({ preventScroll: true });
    return () => { document.documentElement.style.overflow = back; window.clearTimeout(timer.current); };
  }, []);
  useEffect(() => {
    if (!waiting) { cues.current.from = performance.now(); return; }
    const here = () => setWaiting(false), late = window.setTimeout(here, 6000);
    window.addEventListener('oncosync:landed', here, { once: true });
    return () => { window.clearTimeout(late); window.removeEventListener('oncosync:landed', here); };
  }, [waiting]);
  // Write the name across the doors, then fly it to where it lives on the page.
  useEffect(() => {
    const el = written.current; if (!going || !el?.animate) return;
    const to = document.getElementById(GUEST_LINE)?.getBoundingClientRect(); if (!to?.width) return;
    Object.assign(el.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px` });
    const ink = document.createRange(); ink.selectNodeContents(el);
    const own = ink.getBoundingClientRect().width || to.width, k = Math.min(3, (window.innerWidth - 48) / own);
    const mid = `translate(${window.innerWidth / 2 - to.left - (own * k) / 2}px, ${window.innerHeight * 0.46 - to.top - (to.height * k) / 2}px) scale(${k})`;
    el.animate([
      { transform: mid, clipPath: 'inset(-60% 105% -60% -10%)', easing: 'cubic-bezier(.45,.1,.4,1)' },
      { transform: mid, clipPath: 'inset(-60% -10% -60% -10%)', offset: 0.36 },
      { transform: mid, clipPath: 'inset(-60% -10% -60% -10%)', offset: 0.5, easing: 'cubic-bezier(.6,0,.15,1)' },
      { transform: 'none', clipPath: 'inset(-60% -10% -60% -10%)' },
    ], { duration: WRITE + SWING - 40, fill: 'both' });
  }, [going]);

  const tug = (v: number) => { cues.current.pull = v; root.current?.style.setProperty('--pull', String(v)); };
  const go = (n: string | null) => {
    if (going) return;
    onEnter(n, calm);
    if (calm) return;
    const wait = n ? WRITE : 150;
    root.current?.style.setProperty('--wait', `${wait}ms`);
    cues.current.off = performance.now() + wait * 0.45;
    setGoing(true);
    timer.current = window.setTimeout(() => onEnter(null, true), wait + SWING);
  };
  const skip = () => onEnter(null, true);
  /** The light on the doors and the lean of the card follow you. */
  const lean = (e: React.PointerEvent) => {
    const s = root.current?.style; if (!s) return;
    s.setProperty('--mx', (e.clientX / window.innerWidth).toFixed(3)); s.setProperty('--my', (e.clientY / window.innerHeight).toFixed(3));
  };
  const seal = {
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { if (e.button) return; pulled.current = false; grip.current = { x: e.clientX, y: e.clientY, far: 0 }; e.currentTarget.setPointerCapture?.(e.pointerId); },
    onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
      const g = grip.current; if (!g) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y; g.far = Math.hypot(dx, dy);
      const give = 70 * (1 - Math.exp(-g.far / 90)) / (g.far || 1);
      e.currentTarget.style.translate = `${dx * give}px ${dy * give}px`; tug(Math.min(1, g.far / PULL));
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      const far = grip.current?.far ?? 0; grip.current = null; e.currentTarget.style.translate = ''; tug(0);
      pulled.current = far > 8; // the click that follows a pull shouldn't count twice
      if (far >= PULL) go(said);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => { grip.current = null; e.currentTarget.style.translate = ''; tug(0); },
    onClick: (e: React.MouseEvent) => { if (pulled.current && e.detail) { e.preventDefault(); pulled.current = false; } },
  };

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-labelledby="door-title" tabIndex={-1} data-going={going} data-waiting={waiting} className="lux-doors"
      onPointerMove={lean} onKeyDown={e => { if (e.key === 'Escape') skip(); }}>
      <span aria-hidden="true" className="lux-light" />
      <span aria-hidden="true" className="lux-door lux-door-l"><i /></span><span aria-hidden="true" className="lux-door lux-door-r"><i /></span>
      <DoorStrands cues={cues} card={card} calm={calm} />
      <form ref={card} className="lux-card" onSubmit={e => { e.preventDefault(); go(said); }}>
        <p className="lux-years rd-dot" aria-hidden="true">{['09', '10', '11', '12'].map((y, i) => <span key={y} data-on={going || name.length > i}>{y}</span>)}</p>
        <h2 id="door-title" className="lux-title">You're invited.</h2>
        <p className="lux-lede">Three of us, four years of science fairs.</p>
        <label className="lux-field">
          <span>Who should we make this out to?</span>
          <input value={name} onChange={e => { setName(e.target.value); cues.current.beats.push(performance.now()); }} maxLength={22} autoComplete="given-name" autoCapitalize="words" spellCheck={false} enterKeyHint="go" placeholder="Your name" className="lux-hand" />
        </label>
        <button type="submit" className="lux-seal" aria-label="Open the doors" {...seal}><Ribbon size={78} colors={WHITE} /></button>
        <p className="lux-pull" aria-hidden="true">Press the seal, or pull it</p>
        <p className="lux-note">You can leave the name blank. Only this browser sees it.</p>
      </form>
      {going && said && <p ref={written} aria-hidden="true" className="lux-hand lux-written">For {said},</p>}
      <button type="button" className="lux-skip" onClick={skip}>Skip</button>
    </div>
  );
}
