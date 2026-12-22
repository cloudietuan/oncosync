import { Link } from 'react-router-dom';
import { Sparkles, LayoutGrid, ChartSpline, BookOpen, Info, ShieldCheck, ArrowUpRight } from 'lucide-react';
import logo from '@/assets/logo-icon-96.png';
import { geoSummary as geo } from '@/data/gse62452';

/** The four screens. Numeric IDs are kept from the old 12-tab app so existing deep links still work. */
export const NAV = [
  { tab: 11, label: 'Start here', short: 'Start', icon: Sparkles },
  { tab: 0, label: 'Dashboard', short: 'Home', icon: LayoutGrid },
  { tab: 3, label: 'Survival', short: 'Survival', icon: ChartSpline },
  { tab: 10, label: 'Methods', short: 'Methods', icon: BookOpen },
] as const;

export const Brand = ({ compact = false }: { compact?: boolean }) => (
  <Link to="/about" className="flex items-center gap-2.5 min-h-[44px] rounded-full pr-2" aria-label="OncoSync, about the project">
    <span className="grid place-items-center h-9 w-9 rounded-full bg-white/80 shadow-sm"><img src={logo} alt="" width={22} height={22} className="h-[22px] w-[22px] object-contain" /></span>
    {!compact && <span className="text-[17px] font-semibold tracking-[-0.01em]">OncoSync</span>}
  </Link>
);

/** Desktop and tablet rail: a 2x2 grid of square tiles, pill rows and a dataset card. */
export function Rail({ tab, setTab }: { tab: number; setTab: (t: number) => void }) {
  return (
    <nav aria-label="Main" className="hidden md:flex flex-col gap-3 w-[212px] lg:w-[232px] shrink-0 sticky top-[60px] self-start max-h-[calc(100vh-72px)] overflow-y-auto pb-4">
      <div className="px-1 pt-1"><Brand /></div>
      <ul className="grid grid-cols-2 gap-2.5 mt-1">
        {NAV.map(({ tab: t, label, icon: Icon }) => (
          <li key={t}>
            <button type="button" onClick={() => setTab(t)} aria-current={tab === t ? 'page' : undefined} className="rd-tile w-full">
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

/** Phone bottom bar: four 44px+ targets inside a floating frosted pill. */
export function BottomBar({ tab, setTab }: { tab: number; setTab: (t: number) => void }) {
  return (
    <nav aria-label="Main" className="md:hidden fixed bottom-3 inset-x-3 z-40 pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-4 gap-1 p-1.5 rounded-full bg-[rgba(31,28,27,.92)] backdrop-blur-xl shadow-[0_20px_40px_-16px_rgba(0,0,0,.5)]">
        {NAV.map(({ tab: t, short, icon: Icon }) => {
          const on = tab === t;
          return (
            <li key={t}>
              <button type="button" onClick={() => setTab(t)} aria-current={on ? 'page' : undefined}
                className={`w-full flex flex-col items-center justify-center gap-0.5 min-h-[52px] rounded-full text-[11px] font-medium transition-colors ${on ? 'bg-white text-[#1E1C1B]' : 'text-white/75'}`}>
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                {short}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
