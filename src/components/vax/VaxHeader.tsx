import { useState, useEffect } from 'react';
import { Sun, Moon, BookOpenText } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
// 96 px rendition of logo-icon.png (the 1024 px original is 521 kB and was on the critical path).
import logo from '@/assets/logo-icon-96.png';

interface VaxHeaderProps {
  onOpenMethods?: () => void;
}

const VaxHeader = ({ onOpenMethods }: VaxHeaderProps) => {
  const [dark, setDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('oncosync-theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    const saved = localStorage.getItem('oncosync-theme');
    if (saved === 'dark') {
      setDark(true);
    }
  }, []);

  return (
    <header className="h-14 px-2 sm:px-4 flex items-center justify-between gap-2 sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b border-foreground/5">
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <SidebarTrigger className="h-11 w-11 text-muted-foreground hover:text-foreground" aria-label="Toggle navigation" />
        <div className="w-px h-5 bg-foreground/10 mx-1 hidden sm:block" aria-hidden="true" />
        <img src={logo} alt="" width={28} height={28} className="w-7 h-7 rounded-lg shrink-0 object-contain" />
        <div className="min-w-0 flex flex-col justify-center">
          <p className="text-[15px] font-bold text-foreground tracking-tight truncate leading-tight" style={{ fontFamily: "'IBM Plex Serif', Georgia, serif" }}>
            OncoSync
          </p>
          <p className="text-[11px] text-muted-foreground font-medium tracking-wide hidden md:block leading-tight">
            Qβ–APOC1 VLP vaccine research workspace
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {onOpenMethods && (
          <button
            type="button"
            onClick={onOpenMethods}
            className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-lg text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <BookOpenText size={16} aria-hidden="true" /> Methods
          </button>
        )}
        <button
          type="button"
          onClick={() => setDark(!dark)}
          className="w-11 h-11 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-pressed={dark}
        >
          {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>
        <span className="vax-badge-amber shrink-0 text-[11px]" title="Educational research prototype. Not a medical device. Not for clinical decisions.">
          <span className="hidden sm:inline">Research prototype</span>
          <span className="sm:hidden">Research</span>
        </span>
      </div>
    </header>
  );
};

export default VaxHeader;
