import { isGeo } from '@/data/gse62452';
import { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AppSidebar, type HelpAction } from '@/components/vax/AppSidebar';
import LoadingScreen from '@/components/vax/LoadingScreen';
import VaxHeader from '@/components/vax/VaxHeader';
import MobileTabBar from '@/components/rd/MobileTabBar';
import { TriangleAlert } from 'lucide-react';
import OnboardingTour from '@/components/vax/OnboardingTour';
import Overview from '@/components/vax/Overview';
import SessionManager from '@/components/vax/SessionManager';
import GuidedTutorial from '@/components/vax/GuidedTutorial';
import DataBadge, { KIND_TO_DATASET, type DataKind } from '@/components/vax/DataBadge';
import ProvenanceLabel from '@/components/vax/ProvenanceLabel';
import { ChartSkeleton } from '@/components/vax/ChartSkeleton';
import { useSessionPersistence } from '@/hooks/useSessionPersistence';
import {
  GSE62452_GENES, GSE62452_SAMPLES, GSE62452_EXPR, GSE62452_CLIN,
  DEMO_BATCHES, DEMO_LOGS,
  type ExpressionData, type ClinicalRecord, type Batch, type SafetyLog
} from '@/data/gse62452';
import { DEMO_IMMUNE_DATA, type ImmuneMarkerEntry } from '@/data/immuneData';
import type { TcellProxyState } from '@/lib/tcellProxy';

// Modules are code-split so the dashboard loads without Recharts-heavy views or jsPDF.
const WetLab = lazy(() => import('@/components/vax/WetLab'));
const TissueAnalysis = lazy(() => import('@/components/vax/TissueAnalysis'));
const Analysis = lazy(() => import('@/components/vax/Analysis'));
const Simulation = lazy(() => import('@/components/vax/Simulation'));
const ImmuneTracking = lazy(() => import('@/components/vax/ImmuneTracking'));
const SafetyTracking = lazy(() => import('@/components/vax/SafetyTracking'));
const Reports = lazy(() => import('@/components/vax/Reports'));
const TcellProxy = lazy(() => import('@/components/vax/TcellProxy'));
const Validation = lazy(() => import('@/components/vax/Validation'));
const MethodsSources = lazy(() => import('@/components/vax/MethodsSources'));
const StartHere = lazy(() => import('@/components/onboarding/StartHere'));

export const METHODS_TAB = 10;
export const START_TAB = 11;

/** First visit opens on Start here; returning users go back to the tab they last had open. */
const firstTab = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('vax-session') ?? 'null');
    const t = saved?.current?.tab;
    return typeof t === 'number' && t in TABS ? t : START_TAB;
  } catch { return START_TAB; }
};

const TABS: Record<number, { title: string; desc: string; data?: DataKind[] }> = {
  0: { title: 'Dashboard', desc: 'Qβ–APOC1 VLP vaccine concept: research overview' },
  1: { title: 'Lab Records', desc: 'VLP batch production logs and quality control', data: ['simulated'] },
  2: { title: 'Tissue Analysis', desc: 'IHC image colour deconvolution and DAB quantification', data: ['user'] },
  3: { title: 'Expression Analysis', desc: 'Kaplan-Meier, log-rank and Cox models on expression data', data: ['geo'] },
  4: { title: 'VLP Simulation', desc: 'Bootstrap what-if model of a hypothetical vaccine effect', data: ['geo', 'hypothetical'] },
  5: { title: 'Immune Tracking', desc: 'Antibody curves and decay analysis', data: ['simulated'] },
  6: { title: 'Safety Monitoring', desc: 'Adverse event tracking with CTCAE-style grades', data: ['simulated'] },
  7: { title: 'Export & Reports', desc: 'PDF report, CSV and JSON exports', data: ['simulated', 'geo'] },
  8: { title: 'T-Cell Proxy', desc: 'Heuristic T-cell activation score from assay inputs', data: ['user'] },
  9: { title: 'Validation', desc: 'Discrimination and calibration checks for the proxy score', data: ['simulated', 'geo'] },
  10: { title: 'Methods & Sources', desc: 'Data provenance, statistical methods, limitations and references' },
  11: { title: 'Start here', desc: 'Sample research workspace. Pick your role and finish one task in about a minute.' },
};

const ModuleFallback = () => (
  <div role="status" aria-live="polite">
    <span className="sr-only">Loading module…</span>
    <ChartSkeleton height={320} bars={10} />
  </div>
);

const Index = () => {
  const [appReady, setAppReady] = useState(false);
  const [tab, setTabState] = useState(firstTab);
  const [expr, setExpr] = useState<ExpressionData | null>(null);
  const [clin, setClin] = useState<ClinicalRecord[] | null>(null);
  const [batches, setBatches] = useState<Batch[]>(DEMO_BATCHES);
  const [logs, setLogs] = useState<SafetyLog[]>(DEMO_LOGS);
  const [immuneData, setImmuneData] = useState<ImmuneMarkerEntry[]>(DEMO_IMMUNE_DATA);
  const [tcellProxy, setTcellProxy] = useState<TcellProxyState | undefined>(undefined);
  const { sessions, saveSession, deleteSession, autoSave } = useSessionPersistence();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const [helpRequests, setHelpRequests] = useState({ tour: 0, tutorial: 0, tips: 0 });
  const onHelp = useCallback((a: HelpAction) => setHelpRequests(h => ({ ...h, [a]: h[a] + 1 })), []);

  const setTab = useCallback((t: number) => {
    setTabState(t);
    // Reset the query to just the tab; modules add their own figure params.
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?tab=${t}`);
    window.scrollTo({ top: 0 });
  }, []);

  // Move focus to the new page heading so keyboard and screen-reader users land on the content.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    headingRef.current?.focus({ preventScroll: true });
  }, [tab]);

  useEffect(() => {
    // Deep link: /?tab=3 opens a module directly (takes precedence over the autosaved tab).
    const linked = parseInt(new URLSearchParams(window.location.search).get('tab') ?? '', 10);
    const hasLink = Number.isInteger(linked) && linked in TABS;
    if (hasLink) setTabState(linked);
    if (sessions.current) {
      if (!hasLink) setTabState(sessions.current.tab);
      setBatches(sessions.current.batches);
      setLogs(sessions.current.logs);
      if (sessions.current.immuneData) setImmuneData(sessions.current.immuneData);
      if (sessions.current.tcellProxy) setTcellProxy(sessions.current.tcellProxy);
    }
  }, []);

  useEffect(() => {
    setExpr({ genes: GSE62452_GENES, samples: GSE62452_SAMPLES, values: GSE62452_EXPR, fileName: 'GSE62452_expression.csv' });
    setClin(GSE62452_CLIN);
    const t = setTimeout(() => setAppReady(true), 500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      autoSave({ tab, batches, logs, immuneData, tcellProxy });
    }, 2000);
    return () => clearTimeout(timer);
  }, [tab, batches, logs, immuneData, tcellProxy]);

  const handleSave = useCallback((name: string) => {
    saveSession(name, { tab, batches, logs, immuneData, tcellProxy });
  }, [tab, batches, logs, immuneData, tcellProxy, saveSession]);

  const handleLoad = useCallback((name: string) => {
    const s = sessions.saved.find(s => s.name === name);
    if (!s) return;
    setTabState(s.tab);
    setBatches(s.batches);
    setLogs(s.logs);
    if (s.immuneData) setImmuneData(s.immuneData);
    if (s.tcellProxy) setTcellProxy(s.tcellProxy);
  }, [sessions]);

  const handleTcellChange = useCallback((state: TcellProxyState) => {
    setTcellProxy(state);
  }, []);

  const meta = TABS[tab] ?? TABS[0];

  return (
    <SidebarProvider>
      <a href="#main-content" className="sr-only-focusable fixed left-2 top-2 z-[200] rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
        Skip to content
      </a>
      <div className="min-h-screen flex w-full bg-background">
        <LoadingScreen isLoading={!appReady} />
        <OnboardingTour currentTab={tab} tourRequest={helpRequests.tour} tipsRequest={helpRequests.tips} />
        <AppSidebar tab={tab} setTab={setTab} onHelp={onHelp} />
        <div className="flex-1 flex flex-col min-w-0">
          <VaxHeader onOpenMethods={() => setTab(METHODS_TAB)} />
          <div role="note" className="rd-proto-banner sticky top-14 z-30 gap-2 px-4 sm:px-6 lg:px-8 py-1.5 text-[12.5px] sm:text-[13px] text-center">
            <TriangleAlert size={15} aria-hidden="true" className="shrink-0" /><span><strong>Research prototype. Not for clinical use.</strong> Do not enter patient data.{' '}
            <Link to="/access" className="underline underline-offset-2">Production access</Link></span>
          </div>
          <main id="main-content" className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-24 sm:pb-10 max-w-[1280px] w-full mx-auto min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6">
              <div className="min-w-0">
                <h1 ref={headingRef} tabIndex={-1} className="text-[24px] sm:text-[28px] leading-[34px] font-bold tracking-[-0.02em] outline-none">{meta.title}</h1>
                <p className="text-[13px] text-muted-foreground mt-1">{meta.desc}</p>
                {meta.data && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {meta.data.map(k => <DataBadge key={k} kind={k==='geo' && !isGeo(expr,clin) ? 'user' : k} />)}
                    <button type="button" onClick={() => setTab(METHODS_TAB)} className="text-[12px] text-primary underline underline-offset-2 min-h-[24px] px-1">
                      About this data
                    </button>
                  </div>
                )}
                {meta.data && <ProvenanceLabel dataset={meta.data.map(k => k==='geo' && !isGeo(expr,clin) ? 'user' : KIND_TO_DATASET[k])} className="mt-1.5" />}
              </div>
              {tab !== START_TAB && <div className="sm:w-72 shrink-0">
                <SessionManager
                  sessions={sessions.saved}
                  onSave={handleSave}
                  onLoad={handleLoad}
                  onDelete={deleteSession}
                />
              </div>}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                className="min-w-0"
              >
                <Suspense fallback={<ModuleFallback />}>
                  {tab === 0 && <Overview expr={expr} clin={clin} batches={batches} logs={logs} immuneData={immuneData} setTab={setTab} />}
                  {tab === 1 && <WetLab batches={batches} setBatches={setBatches} />}
                  {tab === 2 && <TissueAnalysis />}
                  {tab === 3 && <Analysis expr={expr} setExpr={setExpr} clin={clin} setClin={setClin} />}
                  {tab === 4 && <Simulation expr={expr} clin={clin} />}
                  {tab === 5 && <ImmuneTracking immuneData={immuneData} setImmuneData={setImmuneData} logs={logs} />}
                  {tab === 6 && <SafetyTracking logs={logs} setLogs={setLogs} immuneData={immuneData} />}
                  {tab === 7 && <Reports expr={expr} clin={clin} batches={batches} logs={logs} immuneData={immuneData} tcellProxy={tcellProxy} />}
                  {tab === 8 && <TcellProxy initialState={tcellProxy} onStateChange={handleTcellChange} />}
                  {tab === 9 && <Validation expr={expr} clin={clin} />}
                  {tab === METHODS_TAB && <MethodsSources />}
                  {tab === START_TAB && <StartHere onOpenWorkspace={() => setTab(0)} />}
                </Suspense>
              </motion.div>
            </AnimatePresence>
            <GuidedTutorial onNavigateTab={setTab} startRequest={helpRequests.tutorial} />
          </main>
          <footer className="py-5 pb-24 sm:pb-5 border-t border-border">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
              <p className="text-[12px] text-muted-foreground font-medium">© 2026 OncoSync · Research prototype, not for clinical use</p>
              <p className="text-[12px] text-muted-foreground">
                <button type="button" onClick={() => setTab(METHODS_TAB)} className="underline underline-offset-2 hover:text-foreground min-h-[24px]">Methods &amp; Sources</button>
                {' · '}
                <Link to="/about" className="underline underline-offset-2 hover:text-foreground">About the project</Link>
              </p>
            </div>
          </footer>
          <MobileTabBar tab={tab} setTab={setTab} />
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Index;
