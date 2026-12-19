import { Rocket, LayoutDashboard, BarChart3, FlaskConical, Menu } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';

/** Phone-only bottom navigation (under 640 px): 64 px high, 44 px+ targets. "More" opens the full sidebar sheet. */
const ITEMS = [
  { tab: 11, label: 'Start', icon: Rocket },
  { tab: 0, label: 'Dashboard', icon: LayoutDashboard },
  { tab: 3, label: 'Survival', icon: BarChart3 },
  { tab: 4, label: 'VLP', icon: FlaskConical },
];

export default function MobileTabBar({ tab, setTab }: { tab: number; setTab: (t: number) => void }) {
  const { setOpenMobile } = useSidebar();
  const inMore = !ITEMS.some((i) => i.tab === tab);
  return (
    <nav aria-label="Main" className="sm:hidden fixed bottom-0 inset-x-0 z-40 h-16 pb-[env(safe-area-inset-bottom)] bg-card/95 backdrop-blur border-t border-border grid grid-cols-5" style={{ boxShadow: '0 -8px 24px rgba(15,27,45,.06)' }}>
      {ITEMS.map(({ tab: t, label, icon: Icon }) => {
        const on = tab === t;
        return (
          <button key={t} type="button" onClick={() => setTab(t)} aria-current={on ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[11px] font-semibold ${on ? 'text-primary' : 'text-muted-foreground'}`}>
            <span className={`grid place-items-center h-7 w-12 rounded-full transition-colors ${on ? 'bg-[var(--rd-tint-sky)]' : ''}`}><Icon size={18} strokeWidth={1.75} aria-hidden="true" /></span>
            {label}
          </button>
        );
      })}
      <button type="button" onClick={() => setOpenMobile(true)} className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[11px] font-semibold ${inMore ? 'text-primary' : 'text-muted-foreground'}`}>
        <span className={`grid place-items-center h-7 w-12 rounded-full ${inMore ? 'bg-[var(--rd-tint-sky)]' : ''}`}><Menu size={18} strokeWidth={1.75} aria-hidden="true" /></span>
        More
      </button>
    </nav>
  );
}
