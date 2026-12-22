import { useEffect, useState } from 'react';
import { motion, useScroll, useSpring, useReducedMotion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, Sparkles, Info, ShieldCheck, type LucideIcon } from 'lucide-react';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from '@/components/ui/command';

const CARD = '.rd-glass, .rd-solid, .rd-ink, .rd-blob';
const MAGNET = '.rd-round, .rd-round-btn, .rd-pill-dark, .vax-btn-primary';

/**
 * One pointer listener for the whole page:
 *  - cards get a soft light that follows the cursor
 *  - .rd-tilt cards lean toward the cursor in 3D
 *  - round and primary buttons are pulled a few pixels toward the cursor
 * Off for touch screens and for reduced motion.
 */
export function usePointerFX() {
  useEffect(() => {
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!fine || calm) return;
    let card: HTMLElement | null = null, tilt: HTMLElement | null = null, mag: HTMLElement | null = null, raf = 0;
    let ev: PointerEvent | null = null;
    const ensureGlow = (el: HTMLElement) => {
      if (el.querySelector(':scope > .rd-spot-glow')) return;
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      const g = document.createElement('span'); g.className = 'rd-spot-glow'; g.setAttribute('aria-hidden', 'true');
      el.appendChild(g);
    };
    const reset = (el: HTMLElement | null, kind: 'card' | 'tilt' | 'mag') => {
      if (!el) return;
      if (kind === 'card') el.classList.remove('rd-spot-on');
      if (kind === 'tilt') { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); }
      if (kind === 'mag') { el.style.setProperty('--tx', '0px'); el.style.setProperty('--ty', '0px'); }
    };
    const frame = () => {
      raf = 0; if (!ev) return;
      const t = ev.target as Element | null;
      const c = t?.closest?.(CARD) as HTMLElement | null;
      if (c !== card) { reset(card, 'card'); card = c; if (c) { ensureGlow(c); c.classList.add('rd-spot-on'); } }
      if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${ev.clientX - r.left}px`); c.style.setProperty('--my', `${ev.clientY - r.top}px`); }
      const tl = t?.closest?.('.rd-tilt') as HTMLElement | null;
      if (tl !== tilt) { reset(tilt, 'tilt'); tilt = tl; }
      if (tl) { const r = tl.getBoundingClientRect(); const px = (ev.clientX - r.left) / r.width - 0.5, py = (ev.clientY - r.top) / r.height - 0.5;
        tl.style.setProperty('--rx', `${(-py * 5).toFixed(2)}deg`); tl.style.setProperty('--ry', `${(px * 6).toFixed(2)}deg`); }
      const m = t?.closest?.(MAGNET) as HTMLElement | null;
      if (m !== mag) { reset(mag, 'mag'); mag = m; }
      if (m) { const r = m.getBoundingClientRect(); const s = m.classList.contains('rd-round') || m.classList.contains('rd-round-btn') ? 0.3 : 0.14;
        m.style.setProperty('--tx', `${((ev.clientX - r.left - r.width / 2) * s).toFixed(1)}px`); m.style.setProperty('--ty', `${((ev.clientY - r.top - r.height / 2) * s).toFixed(1)}px`); }
    };
    const move = (e: PointerEvent) => { ev = e; if (!raf) raf = requestAnimationFrame(frame); };
    const out = () => { reset(card, 'card'); reset(tilt, 'tilt'); reset(mag, 'mag'); card = tilt = mag = null; };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', out);
    return () => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', out); cancelAnimationFrame(raf); };
  }, []);
}

/** Thin lime bar at the very top that fills as you scroll. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const reduce = useReducedMotion();
  const x = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.3 });
  return <motion.div aria-hidden="true" className="fixed left-0 right-0 top-0 z-[120] h-[3px] origin-left bg-[var(--rd-lime)] shadow-[0_0_12px_rgba(221,242,71,.8)]" style={{ scaleX: reduce ? scrollYProgress : x }} />;
}

export type Screen = { tab: number; label: string; num: string; icon: LucideIcon; blurb: string };

/** ⌘K / Ctrl+K quick-jump menu, plus number keys 1-4 for the screens. */
export function CommandMenu({ screens, setTab }: { screens: readonly Screen[]; setTab: (t: number) => void }) {
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el?.closest?.('input, textarea, select, [contenteditable=true], [role=dialog]');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(o => !o); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      const i = Number(e.key) - 1;
      if (i >= 0 && i < screens.length) setTab(screens[i].tab);
      if (e.key === '/') { e.preventDefault(); setOpen(true); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [screens, setTab]);
  const go = (f: () => void) => { setOpen(false); f(); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="rd-round sm:!inline-flex sm:!w-auto sm:!px-4 sm:items-center sm:gap-2 text-[13px]" aria-label="Quick jump (Command K)">
        <Search size={16} strokeWidth={1.75} aria-hidden="true" />
        <span className="hidden sm:inline text-muted-foreground">Jump to</span>
        <kbd className="hidden sm:inline rounded-md bg-black/[0.06] px-1.5 py-0.5 text-[11px] font-mono">⌘K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Jump to a screen or page…" />
        <CommandList>
          <CommandEmpty>Nothing matches.</CommandEmpty>
          <CommandGroup heading="Screens">
            {screens.map((s, i) => (
              <CommandItem key={s.tab} value={`${s.label} ${s.blurb}`} onSelect={() => go(() => setTab(s.tab))} className="min-h-[44px] gap-3">
                <s.icon size={16} aria-hidden="true" /><span>{s.label}</span><span className="text-muted-foreground text-[12px] truncate">{s.blurb}</span>
                <CommandShortcut>{i + 1}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Pages">
            <CommandItem value="Home landing intro" onSelect={() => go(() => nav('/'))} className="min-h-[44px] gap-3"><Sparkles size={16} aria-hidden="true" />Home</CommandItem>
            <CommandItem value="About the project science fair story" onSelect={() => go(() => nav('/about'))} className="min-h-[44px] gap-3"><Info size={16} aria-hidden="true" />About the project</CommandItem>
            <CommandItem value="Production access" onSelect={() => go(() => nav('/access'))} className="min-h-[44px] gap-3"><ShieldCheck size={16} aria-hidden="true" />Production access</CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

/** Big "next screen" card at the end of each screen so the app reads in order. */
export function NextUp({ screens, tab, setTab }: { screens: readonly Screen[]; tab: number; setTab: (t: number) => void }) {
  const nav = useNavigate();
  const i = screens.findIndex(s => s.tab === tab);
  const next = screens[i + 1];
  const label = next ? next.label : 'About the project';
  const blurb = next ? next.blurb : 'Where this came from: my senior science fair project.';
  const num = next ? next.num : '→';
  const Icon = next ? next.icon : Info;
  return (
    <button type="button" onClick={() => (next ? setTab(next.tab) : nav('/about'))}
      className="group rd-ink rd-tilt mt-10 flex w-full items-center gap-4 sm:gap-6 p-5 sm:p-7 text-left min-h-[88px]">
      <span className="rd-dot text-[34px] sm:text-[48px] text-[var(--rd-lime)] w-[2.2ch] shrink-0">{num}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] uppercase tracking-[.14em] text-white/55">Next up</span>
        <span className="mt-1 flex items-center gap-2 text-[22px] sm:text-[28px] font-light tracking-tight text-white"><Icon size={20} strokeWidth={1.75} aria-hidden="true" />{label}</span>
        <span className="mt-1 block text-[13px] text-white/65">{blurb}</span>
      </span>
      <span className="rd-round-btn !bg-[var(--rd-lime)] !text-[#1E1C1B] shrink-0"><ArrowRight size={18} aria-hidden="true" /></span>
    </button>
  );
}

