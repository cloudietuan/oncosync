import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Helix, drawRing } from '@/components/rd/Logo';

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

const seal = (c: CanvasRenderingContext2D, s: number, p: number) => drawRing(c, s, p, { twists: 5, radius: 23, amp: 4.8, width: 3.4, rungs: true, edge: 1.3, bg: [255, 255, 255] });
const SWING = 1900;

/** Two pale doors in front of the story. Put a name on it, press the seal, and they open. */
export function StoryOpening({ guest, onEnter }: { guest: string; onEnter: (name: string | null, done: boolean) => void }) {
  const calm = useReducedMotion();
  const [name, setName] = useState(guest), [going, setGoing] = useState(false);
  const root = useRef<HTMLDivElement>(null), timer = useRef(0);

  useEffect(() => {
    const back = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    root.current?.focus({ preventScroll: true });
    return () => { document.documentElement.style.overflow = back; window.clearTimeout(timer.current); };
  }, []);

  const go = (n: string | null) => {
    if (going) return;
    onEnter(n === null ? null : n.trim().replace(/\s+/g, ' '), !!calm);
    if (calm) return;
    setGoing(true);
    timer.current = window.setTimeout(() => onEnter(null, true), SWING);
  };
  const skip = () => onEnter(null, true);

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-labelledby="door-title" tabIndex={-1} data-going={going} className="lux-doors"
      onKeyDown={e => { if (e.key === 'Escape') skip(); }}>
      <span aria-hidden="true" className="lux-door lux-door-l" /><span aria-hidden="true" className="lux-door lux-door-r" />
      <span aria-hidden="true" className="lux-seam" />
      <form className="lux-card" onSubmit={e => { e.preventDefault(); go(name); }}>
        <p className="lux-years rd-dot" aria-hidden="true">{['09', '10', '11', '12'].map((y, i) => <span key={y} data-on={going || name.length > i}>{y}</span>)}</p>
        <h2 id="door-title" className="lux-title">You're invited.</h2>
        <p className="lux-lede">Three of us, four years of science fairs.</p>
        <label className="lux-field">
          <span>Who should we make this out to?</span>
          <input value={name} onChange={e => setName(e.target.value)} maxLength={22} autoComplete="given-name" autoCapitalize="words" spellCheck={false} enterKeyHint="go" placeholder="Your name" className="lux-hand" />
        </label>
        <button type="submit" className="lux-seal" aria-label="Open the doors"><Helix size={132} idle={0.5} painter={seal} /><span aria-hidden="true">Open</span></button>
        <p className="lux-note">You can leave it blank. Only this browser sees your name.</p>
      </form>
      <button type="button" className="lux-skip" onClick={skip}>Skip</button>
    </div>
  );
}
