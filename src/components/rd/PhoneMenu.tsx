import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUpRight, FileText, X } from 'lucide-react';
import { NAV } from './Nav';
import { LogoMark, Wordmark } from './Logo';

/** Same ids as the chapters in Storyline. Kept here so the menu doesn't pull the whole story into every page. */
export const YEARS = [
  { id: 'grade-9', num: '09', name: 'Solar tracker' },
  { id: 'grade-10', num: '10', name: 'Self-driving car' },
  { id: 'grade-11', num: '11', name: 'Power keyboard' },
  { id: 'grade-12', num: '12', name: 'OncoSync' },
  { id: 'now', num: '→', name: 'Real patients' },
];

/** The three lines on phones. Opens a full screen list of everything: the story, each year, and the app. */
export function PhoneMenu({ tab, setTab, className = '' }: { /** Current app screen, when we're in the app. */ tab?: number; setTab?: (t: number) => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const shut = () => setOpen(false), here = pathname === '/about';
  const row = 'flex min-h-[52px] items-center gap-4 border-b border-white/10 text-[19px] font-light tracking-tight';
  const head = 'mb-1 mt-8 text-[13px] text-white/65';
  const inside = (n: string, i: React.ReactNode) => <>{i}{n}<ArrowUpRight size={16} aria-hidden="true" className="ml-auto opacity-50" /></>;
  const brief = inside('Study brief', <span className="grid w-9 place-items-center"><FileText size={20} strokeWidth={1.6} aria-hidden="true" /></span>);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger aria-label="Menu" className={`phone-burger md:hidden ${className}`}><span /><span /><span /></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content aria-describedby={undefined} className="phone-menu md:hidden" onCloseAutoFocus={e => { if (window.location.hash) e.preventDefault(); }}>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2.5"><LogoMark size={36} /><Wordmark /></span>
            <Dialog.Close aria-label="Close menu" className="grid h-12 w-12 place-items-center rounded-full bg-white/15"><X size={20} aria-hidden="true" /></Dialog.Close>
          </div>
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <nav aria-label="Everything on this site">
            <ul className="mt-7">
              <li><Link to="/" onClick={shut} className="rd-display flex min-h-[56px] items-center text-[38px]">Home</Link></li>
              <li><Link to="/about" onClick={() => { shut(); if (here) window.scrollTo({ top: 0 }); }} className="rd-display flex min-h-[56px] items-center text-[38px]">The story</Link></li>
            </ul>
            <p className={head}>Jump to a year</p>
            <ul>
              {YEARS.map(y => {
                const label = inside(y.name, <span aria-hidden="true" className="rd-dot w-9 text-[26px] text-[var(--rd-lime)]">{y.num}</span>);
                // On the story page a plain link tells the page the year changed.
                return <li key={y.id}>{here ? <a href={`#${y.id}`} onClick={shut} className={row}>{label}</a> : <Link to={`/about#${y.id}`} onClick={shut} className={row}>{label}</Link>}</li>;
              })}
            </ul>
            <p className={head}>The research</p>
            <ul>
              <li>{here ? <a href="#study-brief" onClick={shut} className={row}>{brief}</a> : <Link to="/about#study-brief" onClick={shut} className={row}>{brief}</Link>}</li>
              {NAV.map(n => (
                <li key={n.tab}>
                  <Link to={`/app?tab=${n.tab}`} aria-current={tab === n.tab ? 'page' : undefined} className={`${row} aria-[current=page]:text-[var(--rd-lime)]`}
                    onClick={e => { shut(); if (setTab) { e.preventDefault(); setTab(n.tab); } }}>
                    {inside(n.label, <span className="grid w-9 place-items-center"><n.icon size={20} strokeWidth={1.6} aria-hidden="true" /></span>)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
