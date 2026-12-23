import { isGeo } from '@/data/gse62452';
import { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { BookOpen, Info } from 'lucide-react';
import Overview from '@/components/vax/Overview';
import DataBadge, { KIND_TO_DATASET, type DataKind } from '@/components/vax/DataBadge';
import ProvenanceLabel from '@/components/vax/ProvenanceLabel';
import { ChartSkeleton } from '@/components/vax/ChartSkeleton';
import { Rail, BottomBar, Brand, NAV } from '@/components/rd/Nav';
import { PhoneMenu } from '@/components/rd/PhoneMenu';
import { Backdrop } from '@/components/rd/LightField';
import { usePointerFX, ScrollProgress, CommandMenu, NextUp } from '@/components/rd/Interact';
import {
  GSE62452_GENES, GSE62452_SAMPLES, GSE62452_EXPR, GSE62452_CLIN,
  type ExpressionData, type ClinicalRecord,
} from '@/data/gse62452';

// Screens are code-split so the dashboard loads without the analysis bundle.
const Analysis = lazy(() => import('@/components/vax/Analysis'));
const TissueScreen = lazy(() => import('@/components/tissue/TissueScreen'));
const MethodsSources = lazy(() => import('@/components/vax/MethodsSources'));
const StartHere = lazy(() => import('@/components/onboarding/StartHere'));

export const TISSUE_TAB = 2;
export const METHODS_TAB = 10;
export const START_TAB = 11;
const LAST_TAB_KEY = 'oncosync-last-tab';

/** Five screens. IDs match the old app so links like ?tab=3 keep working. */
const TABS: Record<number, { title: string; lead?: string; desc: string; data?: DataKind[] }> = {
  0: { title: 'Does APOC1', lead: 'predict survival?', desc: 'Comparing survival for pancreatic cancer patients with high and low APOC1, using public data from NCBI GEO.', data: ['geo'] },
  2: { title: 'Is there APOC1', lead: 'in this tissue?', desc: 'Real tumour photos stained for APOC1. Move the lens to pull the stain out, or bring your own slide.', data: ['hpa'] },
  3: { title: 'Survival by', lead: 'APOC1 level', desc: 'Kaplan-Meier, log-rank and Cox models on 65 tumours from GSE62452.', data: ['geo'] },
  10: { title: 'Methods', lead: '& sources', desc: 'Where the data come from, how the statistics work, and what this cannot tell you.' },
  11: { title: 'Practice', lead: 'workspace', desc: 'A practice workspace with made-up records. Pick a role and finish one task in about a minute.' },
};

const firstTab = () => {
  const linked = parseInt(new URLSearchParams(window.location.search).get('tab') ?? '', 10);
  if (Number.isInteger(linked) && linked in TABS) return linked;
  try {
    const t = Number(localStorage.getItem(LAST_TAB_KEY));
    return localStorage.getItem(LAST_TAB_KEY) !== null && t in TABS ? t : 0;
  } catch { return 0; }
};

const ModuleFallback = () => (
  <div role="status" aria-live="polite" className="rd-glass p-6">
    <span className="sr-only">Loading…</span>
    <ChartSkeleton height={320} bars={10} />
  </div>
);

const Index = () => {
  const [tab, setTabState] = useState(firstTab);
  const [expr, setExpr] = useState<ExpressionData | null>({ genes: GSE62452_GENES, samples: GSE62452_SAMPLES, values: GSE62452_EXPR, fileName: 'GSE62452_expression.csv' });
  const [clin, setClin] = useState<ClinicalRecord[] | null>(GSE62452_CLIN);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const setTab = useCallback((t: number) => {
    setTabState(t);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?tab=${t}`);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    try { localStorage.setItem(LAST_TAB_KEY, String(tab)); } catch { /* private mode */ }
    if (firstRender.current) { firstRender.current = false; return; }
    headingRef.current?.focus({ preventScroll: true });
  }, [tab]);

  // Old builds could leave the dark theme on; this design is light only.
  useEffect(() => { document.documentElement.classList.remove('dark'); }, []);

  const meta = TABS[tab] ?? TABS[0];
  const crumb = NAV.find(n => n.tab === tab)?.label ?? 'Dashboard';
  usePointerFX();

  return (
    <div className="rd-stage min-h-screen text-foreground">
      <Backdrop />
      <ScrollProgress />
      <a href="#main-content" className="sr-only-focusable fixed left-2 top-2 z-[200] rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background">Skip to content</a>

      <div className="mx-auto max-w-[1440px] flex gap-5 lg:gap-7 px-3 sm:px-5 lg:px-7 pt-4">
        <Rail tab={tab} setTab={setTab} />
        <main id="main-content" className="flex-1 min-w-0 pb-28 md:pb-12">
          {/* Top bar: crumb on the left, round buttons on the right */}
          <div className="flex items-center justify-between gap-3 min-h-[48px]">
            <div className="md:hidden"><Brand /></div>
            <p className="hidden md:flex items-center gap-2 text-[13px] text-muted-foreground"><span>OncoSync</span><span aria-hidden="true">→</span><span className="text-foreground font-medium">{crumb}</span></p>
            <div className="flex items-center gap-2">
              <CommandMenu screens={NAV} setTab={setTab} />
              <button type="button" onClick={() => setTab(METHODS_TAB)} className="rd-round max-md:!hidden" aria-label="Methods and sources"><BookOpen size={17} strokeWidth={1.75} aria-hidden="true" /></button>
              <Link to="/about" className="rd-round max-md:!hidden" aria-label="About the project"><Info size={17} strokeWidth={1.75} aria-hidden="true" /></Link>
              <PhoneMenu tab={tab} setTab={setTab} />
            </div>
          </div>

          <header className="mt-4 sm:mt-6 mb-6 sm:mb-8 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="min-w-0">
              <h1 ref={headingRef} tabIndex={-1} className="rd-display text-[40px] sm:text-[56px] lg:text-[64px] outline-none">
                {meta.title} {meta.lead && <span className="text-foreground/40">{meta.lead}</span>}
              </h1>
              <p className="text-[14.5px] text-muted-foreground mt-3 max-w-[56ch]">{meta.desc}</p>
            </div>
            {meta.data && (
              <div className="flex flex-col gap-1.5 lg:items-end">
                <div className="flex flex-wrap gap-1.5 items-center">
                  {meta.data.map(k => <DataBadge key={k} kind={k === 'geo' && !isGeo(expr, clin) ? 'user' : k} />)}
                  <button type="button" onClick={() => setTab(METHODS_TAB)} className="rd-chip !pl-3.5">About this data</button>
                </div>
                <ProvenanceLabel dataset={meta.data.map(k => k === 'geo' && !isGeo(expr, clin) ? 'user' : KIND_TO_DATASET[k])} />
              </div>
            )}
          </header>

          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }} className="min-w-0">
              <Suspense fallback={<ModuleFallback />}>
                {tab === 0 && <Overview setTab={setTab} />}
                {tab === 3 && <Analysis expr={expr} setExpr={setExpr} clin={clin} setClin={setClin} />}
                {tab === TISSUE_TAB && <TissueScreen />}
                {tab === METHODS_TAB && <MethodsSources />}
                {tab === START_TAB && <StartHere onOpenWorkspace={() => setTab(0)} />}
              </Suspense>
              <NextUp screens={NAV} tab={tab} setTab={setTab} />
            </motion.div>
          </AnimatePresence>

          <footer className="mt-12 pt-5 border-t border-foreground/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12.5px] text-muted-foreground">
            <p>© 2026 OncoSync · Built by John Vu, Joshua John and Anthony Zhu · Not for clinical use</p>
            <p>
              <button type="button" onClick={() => setTab(METHODS_TAB)} className="underline underline-offset-2 hover:text-foreground min-h-[44px] px-1">Methods &amp; sources</button>
              {' · '}
              <Link to="/about" className="underline underline-offset-2 hover:text-foreground inline-flex items-center min-h-[44px] px-1">About the project</Link>
            </p>
          </footer>
        </main>
      </div>
      <BottomBar tab={tab} setTab={setTab} />
    </div>
  );
};

export default Index;
