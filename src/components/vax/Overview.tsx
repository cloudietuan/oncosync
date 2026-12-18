import { geoSummary as geo, isGeo } from '@/data/gse62452';
import {
  BarChart3, FlaskConical, Shield, Syringe, ArrowRight, TestTubes, Microscope, Dna,
  CheckCircle2, BookOpenText, Target, ChevronDown, type LucideIcon,
} from 'lucide-react';
import DataBadge, { type DataKind } from './DataBadge';
import ProvenanceLabel from './ProvenanceLabel';
import { StaggerGrid, StaggerItem, FadeSection } from './MotionWrappers';
import type { ExpressionData, ClinicalRecord, Batch, SafetyLog } from '@/data/gse62452';
import type { ImmuneMarkerEntry } from '@/data/immuneData';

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

const Overview = ({ expr, clin, batches, logs, immuneData, setTab }: OverviewProps) => {
  const withSurvival = clin?.filter(c => c.time_to_event_days != null).length ?? 0;
  const profiles = new Set(immuneData.map(e => e.profile_id)).size;

  return (
    <div className="space-y-8">
      {/* Research question and stage */}
      <FadeSection>
        <section aria-labelledby="ov-question" className="vax-card relative overflow-hidden">
          <div className="absolute inset-y-0 left-0 w-1 bg-primary" aria-hidden="true" />
          <div className="pl-2">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-primary">
              <Target size={13} aria-hidden="true" /> Research question
            </p>
            <h2 id="ov-question" className="mt-2 text-lg sm:text-xl font-semibold leading-snug tracking-tight max-w-3xl">
              Is APOC1 expression in pancreatic ductal adenocarcinoma associated with survival, and is it worth exploring as a target for a Qβ virus-like particle vaccine?
            </h2>
            <p className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-3 py-1.5 text-[13px] text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <strong>Current stage:</strong> research prototype, exploratory analysis of expression and survival.
            </p>
            <p className="mt-3 text-[14px] text-muted-foreground leading-relaxed max-w-prose">
              This observational analysis cannot establish a vaccine effect. Simulation results are hypothetical.
            </p>
          </div>
        </section>
      </FadeSection>

      {/* Data, grouped by provenance (no headline counts) */}
      <section aria-labelledby="ov-data" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="ov-data" className="text-base font-semibold tracking-tight">What the data are</h2>
          <button type="button" onClick={() => setTab(10)} className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-medium text-primary hover:underline underline-offset-2">
            Full provenance and change log <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <article className="vax-card-compact space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold">Expression dataset</h3>
              <DataBadge kind={isGeo(expr,clin) ? 'geo' : 'user'} />
            </div>
            <p className="text-[13px] text-muted-foreground leading-relaxed">
              {expr?.genes.length} genes across {expr?.samples.length} arrays. {withSurvival} survival records.
              {isGeo(expr,clin) && <> {geo.tumors} tumours and {geo.adjacent} adjacent tissues. <a className="underline" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE62452">NCBI GEO GSE62452</a></>}
            </p>
            <ProvenanceLabel dataset={isGeo(expr,clin) ? 'gse62452' : 'user'} />
          </article>
          <article className="vax-card-compact space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold">Simulated demo records</h3>
              <DataBadge kind="simulated" />
            </div>
            <p className="text-[13px] text-muted-foreground leading-relaxed">
              Invented examples that show how the lab, immune and safety tools work ({batches.length} batch records, {logs.length} adverse-event entries,
              {' '}{immuneData.length} immune-marker entries across {profiles} simulated profiles). They are not measurements.
            </p>
            <ProvenanceLabel dataset="simulated" />
          </article>
          <article className="vax-card-compact space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold">Hypothetical effects</h3>
              <DataBadge kind="hypothetical" />
            </div>
            <p className="text-[13px] text-muted-foreground leading-relaxed">
              Any vaccine benefit appears only in VLP Simulation and comes entirely from the hazard ratio and response rates you set there.
            </p>
            <ProvenanceLabel dataset="hypothetical" />
          </article>
        </div>
      </section>

      {/* Primary study views */}
      <section aria-labelledby="ov-views" className="space-y-3">
        <h2 id="ov-views" className="text-base font-semibold tracking-tight">Study views</h2>
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {studyViews.map(({ tab: t, icon: Icon, title, desc, data }) => (
            <StaggerItem key={t}>
              <button
                type="button"
                onClick={() => setTab(t)}
                className="vax-card-compact text-left group w-full h-full min-h-[44px] hover:ring-1 hover:ring-primary/30"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon size={18} aria-hidden="true" className="text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-[14px]">{title}</h3>
                      <ArrowRight size={14} aria-hidden="true" className="text-muted-foreground group-hover:text-primary shrink-0" />
                    </div>
                    <p className="text-[13px] text-muted-foreground mt-0.5 leading-relaxed">{desc}</p>
                    {t !== 10 && <DataBadge kind={data} className="mt-2" />}
                  </div>
                </div>
              </button>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* Secondary tools behind an explicit disclosure */}
      <details className="vax-card-compact group">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2">
          <span>
            <span className="text-[14px] font-semibold">More tools</span>
            <span className="ml-2 text-[12px] text-muted-foreground">demonstrations on simulated or your own data</span>
          </span>
          <ChevronDown size={16} aria-hidden="true" className="text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {moreTools.map(({ tab: t, icon: Icon, title, desc }) => (
            <li key={t}>
              <button type="button" onClick={() => setTab(t)} className="flex w-full min-h-[44px] items-center gap-3 rounded-lg bg-background/70 px-3 py-2 text-left hover:bg-background">
                <Icon size={15} aria-hidden="true" className="text-muted-foreground shrink-0" />
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold">{title}</span>
                  <span className="block text-[12px] text-muted-foreground">{desc}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
};

export default Overview;
