import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, LayoutGrid, ChartSpline, BookOpen, Microscope, Info, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { LogoMark, Wordmark } from '@/components/rd/Logo';
import { geoSummary as geo } from '@/data/gse62452';

/** The five screens. Numeric IDs are kept from the old 12-tab app so existing deep links still work. */
export const NAV = [
  { tab: 0, num: '01', label: 'Dashboard', short: 'Home', icon: LayoutGrid, blurb: 'The question and the answer, in one screen.' },
  { tab: 3, num: '02', label: 'Survival', short: 'Survival', icon: ChartSpline, blurb: 'Kaplan-Meier, log-rank and Cox on 65 real tumours.' },
  { tab: 2, num: '03', label: 'Tissue', short: 'Tissue', icon: Microscope, blurb: 'Look for APOC1 on real stained tumour photos.' },
  { tab: 10, num: '04', label: 'Methods', short: 'Methods', icon: BookOpen, blurb: 'Where the data come from and what it cannot tell you.' },
  { tab: 11, num: '05', label: 'Practice', short: 'Practice', icon: Sparkles, blurb: 'A practice workspace with made-up records.' },
] as const;

export const Brand = ({ compact = false }: { compact?: boolean }) => (
  <Link to="/" className="rd-brand flex items-center gap-2.5 min-h-[44px] rounded-full pr-2" aria-label="OncoSync home">
    <LogoMark size={38} />
    {!compact && <Wordmark />}
  </Link>
);

/** Desktop and tablet rail: a two column grid of tiles, pill rows and a dataset card. */
export function Rail({ tab, setTab }: { tab: number; setTab: (t: number) => void }) {
  return (
    <nav aria-label="Main" className="hidden md:flex flex-col gap-3 w-[212px] lg:w-[232px] shrink-0 sticky top-4 self-start max-h-[calc(100vh-32px)] overflow-y-auto pb-4">
      <div className="px-1 pt-1"><Brand /></div>
      <ul className="grid grid-cols-2 gap-2.5 mt-1">
        {NAV.map(({ tab: t, num, label, icon: Icon }) => (
          <li key={t} className="last:odd:col-span-2 last:odd:[&_.rd-tile]:aspect-auto">
            <button type="button" onClick={() => setTab(t)} aria-current={tab === t ? 'page' : undefined} className="rd-tile w-full relative">
              <span className="absolute right-3 top-3 text-[10.5px] font-mono opacity-45" aria-hidden="true">{num}</span>
              <span className="rd-tile-ic"><Icon size={16} strokeWidth={1.75} aria-hidden="true" /></span>
              <span className="text-[13.5px] font-medium leading-tight">{label}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2 mt-1">
        <Link to="/about" className="rd-row"><span className="rd-row-ic"><Info size={15} aria-hidden="true" /></span>About the project<ArrowUpRight size={15} className="ml-auto opacity-50" aria-hidden="true" /></Link>
        <Link to="/access" className="rd-row"><span className="rd-row-ic"><ShieldCheck size={15} aria-hidden="true" /></span>Production access<ArrowUpRight size={15} className="ml-auto opacity-50" aria-hidden="true" /></Link>
      </div>
      <div className="rd-solid p-4 mt-1">
        <p className="rd-dot-label text-[17px]">GSE62452</p>
        <p className="text-[12.5px] text-muted-foreground mt-2 leading-snug">Real public data from NCBI GEO</p>
        <div className="flex items-end gap-2 mt-3">
          <span className="rd-dot text-[34px]">{geo.eligible}</span>
          <span className="text-[12px] text-muted-foreground pb-1">patients with follow-up</span>
        </div>
      </div>
    </nav>
  );
}

/** Phone bottom bar: five 44px+ targets inside a floating frosted pill. */
export function BottomBar({ tab, setTab }: { tab: number; setTab: (t: number) => void }) {
  return (
    <nav aria-label="Main" className="md:hidden fixed bottom-3 inset-x-3 z-40 pb-[env(safe-area-inset-bottom)]">
      {/* Fades the page out behind the bar so words don't show around it. */}
      <span aria-hidden="true" className="pointer-events-none absolute -inset-x-3 -bottom-3 -top-8 -z-10 bg-[linear-gradient(transparent,var(--rd-stage)_55%)]" />
      <ul className="grid grid-cols-5 gap-0.5 p-1.5 rounded-full bg-[#1F1C1B] shadow-[0_20px_40px_-16px_rgba(0,0,0,.5)]">
        {NAV.map(({ tab: t, short, icon: Icon }) => {
          const on = tab === t;
          return (
            <li key={t}>
              <button type="button" onClick={() => setTab(t)} aria-current={on ? 'page' : undefined}
                className={`relative w-full flex flex-col items-center justify-center gap-0.5 min-h-[52px] rounded-full text-[11px] font-medium transition-colors ${on ? 'text-[#1E1C1B]' : 'text-white/75'}`}>
                {on && <motion.span layoutId="rd-bottom-pill" className="absolute inset-0 rounded-full bg-white" transition={{ type: 'spring', stiffness: 420, damping: 34 }} aria-hidden="true" />}
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="relative" />
                <span className="relative">{short}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
