import { geoSummary as geo, isGeo } from '@/data/gse62452';
import {
  BarChart3, FlaskConical, Shield, Syringe, ArrowUpRight, TestTubes, Microscope, Dna,
  CheckCircle2, BookOpenText, Target, Layers, Users, Sparkles, Database, type LucideIcon,
} from 'lucide-react';
import DataBadge, { type DataKind } from './DataBadge';
import ProvenanceLabel from './ProvenanceLabel';
import { StaggerGrid, StaggerItem, FadeSection } from './MotionWrappers';
import type { ExpressionData, ClinicalRecord, Batch, SafetyLog } from '@/data/gse62452';
import type { ImmuneMarkerEntry } from '@/data/immuneData';
import { CountUp, HelixClay, Object3D, VlpClay } from '@/components/rd/Clay';
import { useDefaultKM } from '@/components/landing/LandingKMText';

interface OverviewProps {
  expr: ExpressionData | null;
  clin: ClinicalRecord[] | null;
  batches: Batch[];
  logs: SafetyLog[];
  immuneData: ImmuneMarkerEntry[];
  setTab: (tab: number) => void;
}

const studyViews: { tab: number; icon: LucideIcon; title: string; desc: string; data: DataKind }[] = [
  { tab: 3, icon: BarChart3, title: 'Expression Analysis', desc: 'Kaplan-Meier by APOC1 with adjustable cutoff, log-rank test, Cox models and a reproducible default figure.', data: 'geo' },
  { tab: 4, icon: FlaskConical, title: 'VLP Simulation', desc: 'What-if bootstrap: how an assumed effect size would vary across cohorts of this size.', data: 'hypothetical' },
  { tab: 10, icon: BookOpenText, title: 'Methods & Sources', desc: 'Data provenance and change log, statistical methods, limitations, references.', data: 'geo' },
];

const moreTools: { tab: number; icon: LucideIcon; title: string; desc: string }[] = [
  { tab: 1, icon: TestTubes, title: 'Lab Records', desc: 'Example VLP batch log' },
  { tab: 2, icon: Microscope, title: 'Tissue Analysis', desc: 'IHC colour deconvolution of your images' },
  { tab: 5, icon: Syringe, title: 'Immune Tracking', desc: 'Example antibody kinetics' },
  { tab: 6, icon: Shield, title: 'Safety Monitoring', desc: 'Example adverse-event log' },
  { tab: 8, icon: Dna, title: 'T-Cell Proxy', desc: 'Heuristic score calculator' },
  { tab: 9, icon: CheckCircle2, title: 'Validation', desc: 'ROC / calibration on example data' },
];

const KMSpark = ({ chart }: { chart: { t: number; high: number; low: number }[] }) => {
  if (!chart.length) return null;
  const W = 320, H = 72, tMax = chart[chart.length - 1].t || 1;
  const path = (k: 'high' | 'low') => chart.map((d, i) => {
    const x = (d.t / tMax) * W, y = (1 - d[k]) * H;
    return `${i ? 'H' : 'M'}${x.toFixed(1)}${i ? ` V${y.toFixed(1)}` : ` ${y.toFixed(1)}`}`;
  }).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full h-[72px]" aria-hidden="true">
      <line x1="0" y1={H - 0.5} x2={W} y2={H - 0.5} stroke="hsl(var(--border))" />
      <path d={path('low')} fill="none" stroke="hsl(var(--muted-foreground))" strokeOpacity=".55" strokeWidth="1.75" vectorEffect="non-scaling-stroke" />
      <path d={path('high')} fill="none" stroke="var(--rd-s1)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};

/** Headline result. No decorative art in this card: the number needs its own space. */
const ResultCard = ({ onOpen }: { onOpen: () => void }) => {
  const r = useDefaultKM();
  const ns = r ? r.logRank.p >= 0.05 : true;
  return (
    <article aria-labelledby="ov-result" className="rd-panel flex h-full flex-col">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="ov-result" className="text-[15px] font-semibold">APOC1 high vs low</h2>
          <p className="text-[12px] text-muted-foreground">Overall survival · median split · GSE62452</p>
        </div>
        <button type="button" onClick={onOpen} aria-label="Open Expression Analysis" className="rd-round-btn"><ArrowUpRight size={16} aria-hidden="true" /></button>
      </div>
      <p className="mt-5 flex items-baseline gap-2">
        <span className="text-[18px] text-muted-foreground">p</span>
        <span className="text-[56px] sm:text-[64px] font-bold leading-none tracking-[-0.04em] tabular-nums">{r ? r.logRank.p.toFixed(3) : '…'}</span>
      </p>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
        <span className="rd-pchip">{ns ? 'Log-rank · not significant' : 'Log-rank'}</span>
        {r && <span>HR {r.hrGroup.toFixed(2)} (95% CI {r.hrGroupCI[0].toFixed(2)}–{r.hrGroupCI[1].toFixed(2)})</span>}
      </p>
      {r && <div className="mt-5"><KMSpark chart={r.chart} /></div>}
      {r && (
        <p className="mt-2 flex gap-4 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-3 bg-[var(--rd-s1)]" />High APOC1 (n {r.highN})</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-3 bg-muted-foreground/60" />Low APOC1 (n {r.lowN})</span>
        </p>
      )}
      <p className="mt-auto pt-4 text-[12px] leading-relaxed text-muted-foreground">
        This cohort does not show that APOC1 expression predicts survival. One exploratory cutpoint, no covariate adjustment. Not vaccine, safety or trial evidence.
      </p>
    </article>
  );
};

const Stat = ({ icon: Icon, label, value, note, children }: { icon: LucideIcon; label: string; value: number | string; note: string; children?: React.ReactNode }) => (
  <article className="rd-panel flex min-h-[164px] flex-col">
    <p className="flex items-center gap-2.5 text-[13px] font-semibold">
      <span className="rd-icon-dot"><Icon size={15} strokeWidth={1.75} aria-hidden="true" /></span>{label}
    </p>
    <div className="mt-auto flex items-end justify-between gap-3 pt-4">
      <div>
        <p className={`${typeof value === 'number' ? 'text-[36px] sm:text-[40px]' : 'text-[22px] sm:text-[30px]'} font-bold leading-none tracking-[-0.03em] tabular-nums`}>{typeof value === 'number' ? <CountUp value={value} /> : value}</p>
        <p className="mt-2 text-[12px] text-muted-foreground">{note}</p>
      </div>
      {children}
    </div>
  </article>
);

const viewArt: Record<number, { bg: string; art: React.ReactNode }> = {
  3: { bg: 'linear-gradient(160deg,var(--rd-tint-sky),hsl(var(--card)) 75%)', art: <HelixClay width={150} /> },
  4: { bg: 'linear-gradient(160deg,var(--rd-tint-lilac),hsl(var(--card)) 75%)', art: <Object3D name="microscope" tint="transparent" size={110} /> },
  10: { bg: 'linear-gradient(160deg,var(--rd-tint-peach),hsl(var(--card)) 75%)', art: <Object3D name="clipboard" tint="transparent" size={110} /> },
};

const Overview = ({ expr, clin, batches, logs, immuneData, setTab }: OverviewProps) => {
  const withSurvival = clin?.filter(c => c.time_to_event_days != null).length ?? 0;
  const profiles = new Set(immuneData.map(e => e.profile_id)).size;
  const geoLoaded = isGeo(expr, clin);

  return (
    <div className="space-y-10">
      {/* Row 1: question (wide) + headline result (narrow), equal height */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <FadeSection className="lg:col-span-7">
          <section aria-labelledby="ov-question" className="rd-hero relative flex h-full flex-col overflow-hidden !p-6 sm:!p-9">
            <div className="flex flex-wrap gap-2">
              <span className="rd-tag bg-card"><Target size={12} aria-hidden="true" /> Research question</span>
              <span className="rd-tag bg-[#FFF3E0] text-[#6B4500] dark:bg-amber-950/40 dark:text-amber-200">Exploratory stage</span>
            </div>
            <div className="mt-6 flex items-start gap-4">
              <h2 id="ov-question" className="min-w-0 flex-1 text-[22px] sm:text-[30px] font-bold leading-[1.18] tracking-[-0.025em]">
                Is APOC1 expression in pancreatic ductal adenocarcinoma associated with survival, and is it worth exploring as a target for a Qβ virus-like particle vaccine?
              </h2>
              <VlpClay size={170} className="hidden xl:block shrink-0 -mt-4 -mr-2" />
            </div>
            <p className="mt-5 max-w-prose text-[14px] leading-relaxed text-muted-foreground">
              This observational analysis cannot establish a vaccine effect. Simulation results are hypothetical.
            </p>
            <div className="mt-auto flex flex-wrap gap-3 pt-8">
              <button type="button" onClick={() => setTab(3)} className="rd-pill-dark">Open survival analysis <ArrowUpRight size={15} aria-hidden="true" /></button>
              <button type="button" onClick={() => setTab(10)} className="rd-pill-light">Read the methods</button>
            </div>
          </section>
        </FadeSection>
        <FadeSection className="lg:col-span-5" delay={0.05}>
          {geoLoaded ? <ResultCard onOpen={() => setTab(3)} /> : (
            <article className="rd-panel h-full text-[13px] text-muted-foreground">Load GSE62452 to see the default survival result.</article>
          )}
        </FadeSection>
      </div>

      {/* Row 2: observed facts as a 4-up card grid */}
      {geoLoaded && (
        <section aria-label="GSE62452 at a glance" className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          <Stat icon={Layers} label="Tumour arrays" value={geo.tumors} note={`plus ${geo.adjacent} adjacent tissues`} />
          <Stat icon={Users} label="Survival records" value={geo.eligible} note={`${geo.events} events · ${geo.censored} censored`} />
          <Stat icon={Sparkles} label="Genes loaded" value={expr?.genes.length ?? 0} note="HuGene 1.0 ST array" />
          <Stat icon={Database} label="Source" value="GSE62452" note="NCBI GEO · public, observed" />
        </section>
      )}

      {/* Row 3: study views as large tiles */}
      <section aria-labelledby="ov-views" className="space-y-4">
        <h2 id="ov-views" className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em]">Study views</h2>
        <StaggerGrid className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {studyViews.map(({ tab: t, title, desc, data }) => (
            <StaggerItem key={t}>
              <button
                type="button"
                onClick={() => setTab(t)}
                style={{ background: viewArt[t].bg }}
                className="rd-panel rd-lift group relative flex h-full min-h-[240px] w-full flex-col text-left active:scale-[.98]"
              >
                <div className="flex w-full items-start justify-between gap-2">
                  {t !== 10 ? <DataBadge kind={data} /> : <span className="rd-tag bg-card">Reference</span>}
                  <span className="rd-round-btn" aria-hidden="true"><ArrowUpRight size={16} /></span>
                </div>
                <div className="pointer-events-none absolute right-5 top-16" aria-hidden="true">{viewArt[t].art}</div>
                <div className="relative mt-auto pt-24">
                  <h3 className="text-[20px] font-bold tracking-[-0.01em]">{title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{desc}</p>
                </div>
              </button>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* Row 4: provenance list (wide) + more tools (narrow), both always visible */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section aria-labelledby="ov-data" className="rd-panel lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="ov-data" className="text-[20px] font-bold tracking-[-0.01em]">What the data are</h2>
            <button type="button" onClick={() => setTab(10)} className="rd-pill-light !min-h-[40px] text-[13px]">
              Provenance and change log <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </div>
          <dl className="mt-4 divide-y divide-border">
            <div className="grid gap-2 py-5 sm:grid-cols-[220px_1fr] sm:gap-6">
              <dt className="space-y-2"><span className="block text-[14px] font-semibold">Expression dataset</span><DataBadge kind={geoLoaded ? 'geo' : 'user'} /></dt>
              <dd className="space-y-2">
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  {expr?.genes.length} genes across {expr?.samples.length} arrays. {withSurvival} survival records.
                  {geoLoaded && <> {geo.tumors} tumours and {geo.adjacent} adjacent tissues. <a className="underline" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE62452">NCBI GEO GSE62452</a></>}
                </p>
                <ProvenanceLabel dataset={geoLoaded ? 'gse62452' : 'user'} />
              </dd>
            </div>
            <div className="grid gap-2 py-5 sm:grid-cols-[220px_1fr] sm:gap-6">
              <dt className="space-y-2"><span className="block text-[14px] font-semibold">Simulated demo records</span><DataBadge kind="simulated" /></dt>
              <dd className="space-y-2">
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  Invented examples that show how the lab, immune and safety tools work ({batches.length} batch records, {logs.length} adverse-event entries,
                  {' '}{immuneData.length} immune-marker entries across {profiles} simulated profiles). They are not measurements.
                </p>
                <ProvenanceLabel dataset="simulated" />
              </dd>
            </div>
            <div className="grid gap-2 pt-5 sm:grid-cols-[220px_1fr] sm:gap-6">
              <dt className="space-y-2"><span className="block text-[14px] font-semibold">Hypothetical effects</span><DataBadge kind="hypothetical" /></dt>
              <dd className="space-y-2">
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  Any vaccine benefit appears only in VLP Simulation and comes entirely from the hazard ratio and response rates you set there.
                </p>
                <ProvenanceLabel dataset="hypothetical" />
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="ov-tools" className="rd-panel lg:col-span-4" style={{ background: 'linear-gradient(170deg,var(--rd-tint-mint),hsl(var(--card)) 80%)' }}>
          <h2 id="ov-tools" className="text-[20px] font-bold tracking-[-0.01em]">More tools</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">Demonstrations on simulated or your own data</p>
          <ul className="mt-5 grid grid-cols-2 gap-2.5">
            {moreTools.map(({ tab: t, icon: Icon, title, desc }) => (
              <li key={t}>
                <button type="button" onClick={() => setTab(t)} title={desc} className="flex w-full min-h-[48px] items-center gap-2 rounded-2xl bg-card px-3.5 py-2 text-left text-[12.5px] leading-tight font-semibold shadow-[var(--rd-shadow-sm)] hover:shadow-[var(--rd-shadow-md)]">
                  <Icon size={14} aria-hidden="true" className="shrink-0 text-muted-foreground" />
                  <span className="min-w-0">{title}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};

export default Overview;
