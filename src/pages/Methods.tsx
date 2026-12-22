import { Link } from 'react-router-dom';
import { ArrowLeft, Dna } from 'lucide-react';
import MethodsSources from '@/components/vax/MethodsSources';

/** Standalone, shareable Methods & Sources page (/methods). */
const Methods = () => (
  <div className="min-h-screen bg-background text-foreground">
    <header className="border-b border-foreground/5">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
        <Link to="/about" className="flex items-center gap-2 font-bold min-h-[44px]">
          <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center" aria-hidden="true">
            <Dna size={16} className="text-primary-foreground" />
          </span>
          OncoSync
        </Link>
        <Link to="/app" className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted">
          <ArrowLeft size={16} aria-hidden="true" /> Open workspace
        </Link>
      </div>
    </header>
    <main id="main-content" className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="vax-section-title text-2xl sm:text-3xl mb-1">Methods &amp; Sources</h1>
      <p className="text-[14px] text-muted-foreground mb-6">Where the data come from, how each statistic is computed, and what the results can and cannot support.</p>
      <MethodsSources />
    </main>
  </div>
);

export default Methods;
