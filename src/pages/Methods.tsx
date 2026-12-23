import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { LogoMark, Wordmark } from '@/components/rd/Logo';
import { PhoneMenu } from '@/components/rd/PhoneMenu';
import MethodsSources from '@/components/vax/MethodsSources';

/** Standalone, shareable Methods & Sources page (/methods). */
const Methods = () => (
  <div className="min-h-screen bg-background text-foreground">
    <header className="border-b border-foreground/5">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        <Link to="/" className="rd-brand flex min-h-[44px] items-center gap-2.5" aria-label="OncoSync home"><LogoMark size={34} /><Wordmark /></Link>
        <Link to="/app" className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted max-md:ml-auto">
          <ArrowLeft size={16} aria-hidden="true" /> Open workspace
        </Link>
        <PhoneMenu />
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
