import { useMemo } from 'react';
import {
  BarChart3, FlaskConical, Shield, Syringe, ArrowRight, TestTubes, Microscope, FileDown, Dna,
  CheckCircle2, BookOpenText, Target, type LucideIcon,
} from 'lucide-react';
import AlertBox from './AlertBox';
import DataBadge, { type DataKind } from './DataBadge';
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

const Metric = ({ label, value, sub }: { label: string; value: string | number; sub?: string }) => (
  <div className="rounded-lg bg-background/70 px-3 py-3">
    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</dt>
    <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground">{value}</dd>
    {sub && <dd className="text-[12px] text-muted-foreground">{sub}</dd>}
  </div>
);

interface ModuleLink { tab: number; icon: LucideIcon; title: string; desc: string; data: DataKind }

const primaryModules: ModuleLink[] = [
  { tab: 3, icon: BarChart3, title: 'Expression Analysis', desc: 'Interactive Kaplan-Meier with adjustable cutoff, log-rank, Cox models, correlations', data: 'geo' },
  { tab: 4, icon: FlaskConical, title: 'VLP Simulation', desc: 'Bootstrap what-if model with adjustable hazard ratio and response rates', data: 'hypothetical' },
  { tab: 5, icon: Syringe, title: 'Immune Tracking', desc: 'Antibody curves, decay half-life, symptom correlation', data: 'simulated' },
  { tab: 6, icon: Shield, title: 'Safety Monitoring', desc: 'Adverse-event log with CTCAE-style grading', data: 'simulated' },
];

const secondaryModules: { tab: number; icon: LucideIcon; title: string; desc: string }[] = [
  { tab: 1, icon: TestTubes, title: 'Lab Records', desc: 'Batch production and QC' },
  { tab: 2, icon: Microscope, title: 'Tissue Analysis', desc: 'IHC colour deconvolution' },
  { tab: 8, icon: Dna, title: 'T-Cell Proxy', desc: 'Heuristic activation score' },
  { tab: 9, icon: CheckCircle2, title: 'Validation', desc: 'ROC and calibration checks' },
  { tab: 7, icon: FileDown, title: 'Export', desc: 'PDF, CSV and JSON' },
  { tab: 10, icon: BookOpenText, title: 'Methods & Sources', desc: 'Provenance and statistics' },
];

const Overview = ({ expr, clin, batches, logs, immuneData, setTab }: OverviewProps) => {
  const avgIgg = useMemo(() => {
    const byPatient: Record<string, ImmuneMarkerEntry> = {};
    immuneData.forEach(e => {
      if (!byPatient[e.profile_id] || e.date > byPatient[e.profile_id].date) byPatient[e.profile_id] = e;
    });
    const vals = Object.values(byPatient).map(e => e.igg);
    return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '—';
  }, [immuneData]);

  const immunePatients = new Set(immuneData.map(e => e.profile_id)).size;
  const withSurvival = clin?.filter(c => c.time_to_event_days != null).length ?? 0;

  const immuneAlerts = useMemo(() => {
    const profiles = ['SIM-001', 'SIM-002', 'SIM-003'];
    const results: { variant: 'warning' | 'error'; title: string; description: string }[] = [];
    profiles.forEach(pid => {
      const entries = immuneData.filter(e => e.profile_id === pid).sort((a, b) => a.date.localeCompare(b.date));
      if (entries.length < 2) return;
      const latest = entries[entries.length - 1];
      const prev = entries[entries.length - 2];
      const name = pid === 'SIM-001' ? 'Patient A' : pid === 'SIM-002' ? 'Patient B' : 'Patient C';
      if (latest.ca19_9 > 37 && prev.ca19_9 <= 37) results.push({ variant: 'error', title: `CA 19-9 alert (simulated), ${name}`, description: `CA 19-9 rose above the 37 U/mL reference limit (${latest.ca19_9} U/mL).` });
      if (latest.igg < 20 && prev.igg >= 20) results.push({ variant: 'warning', title: `IgG alert (simulated), ${name}`, description: `IgG fell below the illustrative 20 AU/mL threshold (${latest.igg} AU/mL).` });
    });
    return results;
  }, [immuneData]);

  return (
    <div className="space-y-8">
      {/* Research question */}
      <FadeSection>
        <section aria-labelledby="ov-question" className="vax-card relative overflow-hidden">
          <div className="absolute inset-y-0 left-0 w-1 bg-primary" aria-hidden="true" />
          <div className="flex flex-col lg:flex-row lg:items-start gap-5 pl-2">
            <div className="flex-1 min-w-0">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-primary">
                <Target size={13} aria-hidden="true" /> Research question
              </p>
              <h2 id="ov-question" className="mt-2 text-lg sm:text-xl font-semibold leading-snug tracking-tight">
                Could a Qβ bacteriophage virus-like particle vaccine targeting APOC1 benefit patients with pancreatic ductal adenocarcinoma?
              </h2>
              <p className="mt-3 text-[14px] text-muted-foreground leading-relaxed max-w-prose">
                This workspace explores the idea computationally: whether APOC1 expression stratifies survival in tumour expression data, and what a vaccine effect of a given size might look like.
                The vaccine itself is at concept stage. No immunogenicity, efficacy or safety data exist for it here.
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-[13px] lg:w-64 shrink-0">
              <div><dt className="text-muted-foreground">Target</dt><dd className="font-medium">APOC1</dd></div>
              <div><dt className="text-muted-foreground">Platform</dt><dd className="font-medium">Qβ VLP</dd></div>
              <div><dt className="text-muted-foreground">Indication</dt><dd className="font-medium">PDAC</dd></div>
              <div><dt className="text-muted-foreground">Stage</dt><dd className="font-medium">Concept</dd></div>
            </dl>
          </div>
        </section>
      </FadeSection>

      {immuneAlerts.length > 0 && (
        <div className="space-y-3">
          {immuneAlerts.map((a, i) => (
            <AlertBox key={`immune-${i}`} variant={a.variant} title={a.title} description={a.description} />
          ))}
        </div>
      )}

      {/* Data at a glance, grouped by provenance */}
      <section aria-labelledby="ov-data" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="ov-data" className="text-base font-semibold tracking-tight">Data at a glance</h2>
          <button type="button" onClick={() => setTab(10)} className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-medium text-primary hover:underline underline-offset-2">
            What is real vs simulated? <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="vax-card-compact">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-[13px] font-semibold">Expression and survival</h3>
              <DataBadge kind="geo" />
            </div>
            <dl className="grid grid-cols-3 gap-2">
              <Metric label="Genes" value={expr?.genes?.length || 0} sub="Immune / lipid panel" />
              <Metric label="Samples" value={expr?.samples?.length || 0} sub="With expression" />
              <Metric label="Follow-up" value={withSurvival} sub="With survival time" />
            </dl>
          </div>
          <div className="vax-card-compact">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-[13px] font-semibold">Vaccine development records</h3>
              <DataBadge kind="simulated" />
            </div>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Metric label="Batches" value={batches.length} sub={`${batches.filter(b => b.status === 'completed').length} completed`} />
              <Metric label="AEs" value={logs.length} sub="Logged" />
              <Metric label="Immune" value={immuneData.length} sub={`${immunePatients} profiles`} />
              <Metric label="IgG" value={avgIgg} sub="AU/mL, latest" />
            </dl>
          </div>
        </div>
      </section>

      {/* Modules */}
      <section aria-labelledby="ov-modules" className="space-y-3">
        <h2 id="ov-modules" className="text-base font-semibold tracking-tight">Analysis modules</h2>
        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {primaryModules.map(({ tab: t, icon: Icon, title, desc, data }) => (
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
                      <ArrowRight size={14} aria-hidden="true" className="text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </div>
                    <p className="text-[13px] text-muted-foreground mt-0.5 leading-relaxed">{desc}</p>
                    <DataBadge kind={data} className="mt-2" />
                  </div>
                </div>
              </button>
            </StaggerItem>
          ))}
        </StaggerGrid>
        <StaggerGrid className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {secondaryModules.map(({ tab: t, icon: Icon, title, desc }) => (
            <StaggerItem key={t}>
              <button
                type="button"
                onClick={() => setTab(t)}
                className="vax-card-compact text-left group w-full h-full min-h-[44px] hover:ring-1 hover:ring-primary/30"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-background flex items-center justify-center shrink-0">
                    <Icon size={15} aria-hidden="true" className="text-muted-foreground group-hover:text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-[13px] leading-tight">{title}</h3>
                    <p className="text-[12px] text-muted-foreground leading-snug hidden sm:block">{desc}</p>
                  </div>
                </div>
              </button>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      <FadeSection delay={0.15}>
        <section aria-labelledby="ov-sources" className="vax-card">
          <h2 id="ov-sources" className="text-base font-semibold tracking-tight mb-3">Data sources</h2>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Data sources table, scrollable">
            <table>
              <thead>
                <tr><th scope="col">Dataset</th><th scope="col">Description</th><th scope="col">Status</th></tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium whitespace-nowrap">GSE62452 subset</td>
                  <td>PDAC tumour expression with overall survival. Bundled 30-sample table; derivation from the public GEO series is undocumented.</td>
                  <td><DataBadge kind="geo" /></td>
                </tr>
                <tr>
                  <td className="font-medium whitespace-nowrap">VLP production</td>
                  <td>Example Qβ batch records</td>
                  <td><DataBadge kind="simulated" /></td>
                </tr>
                <tr>
                  <td className="font-medium whitespace-nowrap">Safety and immune</td>
                  <td>Example adverse events and marker time courses for three invented profiles</td>
                  <td><DataBadge kind="simulated" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </FadeSection>
    </div>
  );
};

export default Overview;
