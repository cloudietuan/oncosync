import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  FlaskConical, BarChart3, ShieldCheck, Microscope, Dna, ArrowRight, Activity, FileText,
  BookOpenText, ShieldAlert, Lock, ChevronDown, ClipboardList, TriangleAlert, PenLine, CheckCircle2, TestTubes,
} from 'lucide-react';
import DataBadge, { type DataKind } from '@/components/vax/DataBadge';
import { LandingKMResult, LandingDownloads } from '@/components/landing/LandingKMText';
import { DEFAULT_KM_CONFIG, kmToParams } from '@/lib/figureConfig';
import { DATASETS } from '@/data/provenance';

const LandingKMFigure = lazy(() => import('@/components/landing/LandingKM'));

const serif = { fontFamily: "'IBM Plex Serif', Georgia, serif" };

const exampleHref = `/?${new URLSearchParams({ tab: '3', ...kmToParams(DEFAULT_KM_CONFIG) }).toString()}`;

const limitations = [
  `The survival table (${DATASETS.gse62452.release}) is illustrative. It is labelled GSE62452 but its derivation from the public GEO series is not documented.`,
  'Its APOC1 values were replaced on 2026-03-24 without a recorded source. The earlier values showed no survival association, so this result cannot be treated as a finding until the table is regenerated from GEO.',
  'Only 28 patients have a survival time and every one of them is an observed death, so there is no censoring and very little statistical power.',
  'The median split is one exploratory cutpoint. Other cutpoints change the result and p-values are not adjusted for cutpoint selection.',
  'The Qβ VLP vaccine is a concept. Nothing here measures a vaccine effect; the simulation only shows the consequences of assumptions you set.',
];

const methods = [
  ['Kaplan-Meier', 'Greenwood variance, log-log 95% CI, KM median, censor marks, number at risk'],
  ['Log-rank test', 'Mantel-Cox, hypergeometric variance, χ² on 1 df'],
  ['Cox regression', 'Newton-Raphson, Breslow ties, Wald CI; non-estimable fits reported, not clamped'],
  ['Bootstrap', 'Seeded resampling, percentile intervals, reproducible runs'],
];

const otherTools: { tab: number; icon: typeof Dna; title: string; desc: string; data: DataKind }[] = [
  { tab: 4, icon: FlaskConical, title: 'VLP what-if model', desc: 'Bootstrap of the cohort under a hazard ratio and response rates you set.', data: 'hypothetical' },
  { tab: 5, icon: Activity, title: 'Immune tracking', desc: 'Antibody kinetics on invented example profiles.', data: 'simulated' },
  { tab: 6, icon: ShieldCheck, title: 'Safety monitoring', desc: 'Adverse-event log with CTCAE-style grades, on simulated entries.', data: 'simulated' },
  { tab: 1, icon: TestTubes, title: 'Lab records', desc: 'Example VLP batch log.', data: 'simulated' },
  { tab: 2, icon: Microscope, title: 'Tissue analysis', desc: 'IHC colour deconvolution of your own images, in the browser.', data: 'user' },
  { tab: 9, icon: CheckCircle2, title: 'Validation', desc: 'ROC and calibration on example data.', data: 'simulated' },
  { tab: 7, icon: FileText, title: 'Reports & exports', desc: 'PDF, CSV and JSON exports with provenance labels.', data: 'user' },
];

const Step = ({ n, id, title, icon: Icon, children }: { n: number; id: string; title: string; icon: typeof Dna; children: React.ReactNode }) => (
  <section aria-labelledby={id} className="relative grid gap-3 sm:grid-cols-[3rem_1fr]">
    <div className="flex items-center gap-3 sm:block">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary" aria-hidden="true">
        <Icon size={18} />
      </span>
    </div>
    <div className="min-w-0">
      <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">Step {n}</p>
      <h3 id={id} className="mt-1 text-xl font-semibold tracking-tight" style={serif}>{title}</h3>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-muted-foreground">{children}</div>
    </div>
  </section>
);

const Landing = () => (
  <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
    <a href="#main-content" className="sr-only-focusable fixed left-2 top-2 z-[200] rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
      Skip to content
    </a>

    <header className="sticky top-0 z-50 border-b border-foreground/5 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 h-16 px-4 sm:px-6">
        <Link to="/about" className="flex items-center gap-2.5 min-h-[44px]" aria-label="OncoSync home">
          <span className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center" aria-hidden="true">
            <Dna size={18} className="text-primary-foreground" />
          </span>
          <span className="font-bold text-base tracking-tight" style={serif}>OncoSync</span>
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
          <a href="#study-brief" className="hidden sm:inline-flex items-center min-h-[44px] px-3 rounded-lg text-[14px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted">
            Study brief
          </a>
          <Link to="/methods" className="inline-flex items-center min-h-[44px] px-3 rounded-lg text-[14px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted">
            Methods
          </Link>
          <Link to="/" className="vax-btn-secondary min-h-[44px] px-4 text-[14px]">
            Workspace
          </Link>
        </nav>
      </div>
    </header>

    <main id="main-content">
      {/* Hero: question, stage, one figure, two CTAs */}
      <section aria-labelledby="hero-title" className="px-4 sm:px-6 pt-10 sm:pt-16 pb-12 sm:pb-16">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-12 items-start">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">Research question</p>
            <h1 id="hero-title" className="mt-3 text-[1.85rem] leading-[1.2] sm:text-[2.6rem] sm:leading-[1.15] font-semibold tracking-tight" style={serif}>
              Is APOC1 expression in pancreatic cancer associated with survival, and is it worth exploring as a target for a Qβ virus-like particle vaccine?
            </h1>
            <p className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[14px] text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <strong>Current stage:</strong> research prototype, exploratory analysis on illustrative data.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <a href="#study-brief" className="vax-btn-primary min-h-[48px] px-6 text-[15px]">
                <ClipboardList size={16} aria-hidden="true" /> Study brief
              </a>
              <Link to={exampleHref} className="vax-btn-secondary min-h-[48px] px-6 text-[15px]">
                Explore example <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div role="note" className="mt-7 flex gap-3 rounded-xl border border-amber-600/30 bg-amber-50/60 p-4 max-w-xl dark:bg-amber-950/30">
              <ShieldAlert size={20} aria-hidden="true" className="shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
              <p className="text-[14px] leading-relaxed">
                <strong>Not for clinical use.</strong>{' '}
                <span className="text-muted-foreground">An educational, hypothesis-generating project. It is not a medical device and must not inform decisions about any patient.</span>
              </p>
            </div>
          </div>

          <div className="vax-card min-w-0 p-3 sm:p-5">
            <Suspense fallback={<div className="h-[520px] animate-pulse rounded-lg bg-muted" aria-label="Loading figure" role="status" />}>
              <LandingKMFigure />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Study brief: question -> one result -> limitations -> methods/download */}
      <section id="study-brief" aria-labelledby="brief-title" className="scroll-mt-20 border-t border-foreground/5 bg-muted/40 px-4 sm:px-6 py-14 sm:py-20">
        <div className="max-w-3xl mx-auto">
          <h2 id="brief-title" className="text-2xl sm:text-3xl font-semibold tracking-tight" style={serif}>Study brief</h2>
          <div className="mt-10 space-y-12">
            <Step n={1} id="brief-question" title="Question" icon={ClipboardList}>
              <p>
                This project asks whether, in a pancreatic ductal adenocarcinoma expression table, higher APOC1 goes with shorter overall survival, as a first screen before considering it as a vaccine target. The vaccine itself
                (APOC1 epitopes displayed on Qβ virus-like particles) has not been made or tested.
              </p>
            </Step>

            <Step n={2} id="brief-result" title="One result" icon={BarChart3}>
              <LandingKMResult />
              <p className="text-[14px]">
                This is the figure above, produced with the documented default settings. Because of the limitations below, treat it as a demonstration of the
                analysis, not as evidence about APOC1.{' '}
                <Link to={exampleHref} className="font-medium text-primary underline underline-offset-2">Open it in the workspace</Link> to change the cutoff and see the Cox model.
              </p>
            </Step>

            <Step n={3} id="brief-limits" title="Limitations" icon={TriangleAlert}>
              <ul className="list-disc space-y-2 pl-5">
                {limitations.map(l => <li key={l}>{l}</li>)}
              </ul>
            </Step>

            <Step n={4} id="brief-methods" title="Methods and downloads" icon={BookOpenText}>
              <dl className="grid sm:grid-cols-2 gap-3">
                {methods.map(([name, detail]) => (
                  <div key={name} className="rounded-lg bg-background/80 p-3">
                    <dt className="font-semibold text-[14px] text-foreground">{name}</dt>
                    <dd className="mt-1 text-[13px] leading-relaxed">{detail}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-[14px]">
                Statistics are unit-tested against reference results, including R’s survival package on the classic AML dataset. Downloads carry the dataset release label.
              </p>
              <LandingDownloads />
              <Link to="/methods" className="inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-primary hover:underline underline-offset-2">
                Full methods, sources and data change log <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </Step>

            <section
              aria-labelledby="brief-contribution"
              data-testid="contribution-placeholder"
              className="rounded-xl border-2 border-dashed border-amber-600/50 bg-background p-5"
            >
              <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                <PenLine size={14} aria-hidden="true" /> Placeholder, to be written by John
              </p>
              <h3 id="brief-contribution" className="mt-2 text-xl font-semibold tracking-tight" style={serif}>John’s contribution</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
                [To be completed by John Vu: what he designed, built, analysed and decided himself, and what came from mentors, tools or prior work.]
              </p>
            </section>
          </div>
        </div>
      </section>

      {/* Secondary modules behind an explicit disclosure */}
      <section aria-labelledby="tools-title" className="px-4 sm:px-6 py-12 sm:py-16">
        <div className="max-w-3xl mx-auto">
          <details className="vax-card group">
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3">
              <span>
                <span id="tools-title" className="block text-[16px] font-semibold">Other tools in the workspace</span>
                <span className="block text-[13px] text-muted-foreground">Demonstrations on simulated, hypothetical or your own data</span>
              </span>
              <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {otherTools.map(t => (
                <li key={t.tab}>
                  <Link to={`/?tab=${t.tab}`} className="flex min-h-[44px] items-start gap-3 rounded-lg bg-background/70 p-3 hover:bg-muted">
                    <t.icon size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
                    <span className="min-w-0">
                      <span className="block text-[14px] font-semibold">{t.title}</span>
                      <span className="block text-[13px] text-muted-foreground">{t.desc}</span>
                      <DataBadge kind={t.data} className="mt-1.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </section>
    </main>

    <footer className="border-t border-foreground/5 px-4 sm:px-6 py-8">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-start md:justify-between gap-4 text-[13px] text-muted-foreground">
        <div className="flex items-center gap-2">
          <Lock size={14} aria-hidden="true" />
          <span>© 2026 OncoSync · Research prototype · Not for clinical use</span>
        </div>
        <p className="max-w-xl md:text-right leading-relaxed">
          Expression data reference:{' '}
          <a className="underline underline-offset-2" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE62452" target="_blank" rel="noreferrer">NCBI GEO GSE62452</a>;
          Yang S, et al. Cancer Res. 2016;76(13):3838–50.
        </p>
      </div>
    </footer>
  </div>
);

export default Landing;
