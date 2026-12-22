import { geoSummary as geo } from '@/data/gse62452';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowDown, ArrowRight, ArrowUpRight, BarChart3, BookOpenText, ClipboardList, Lock, TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { LandingKMResult, LandingDownloads, SecondGroupResult } from '@/components/landing/LandingKMText';
import { DEFAULT_KM_CONFIG, kmToParams } from '@/lib/figureConfig';
import { DATASETS } from '@/data/provenance';
import { LogoMark, Wordmark, HelixOrb } from '@/components/rd/Logo';
import { usePointerFX, ScrollProgress } from '@/components/rd/Interact';
import { Storyline } from '@/components/landing/Storyline';
import { PATIENTS_CHECKED } from '@/components/landing/groups';
import { tcgaSummary as tcga } from '@/data/tcga';

const exampleHref = `/app?${new URLSearchParams({ tab: '3', ...kmToParams(DEFAULT_KM_CONFIG) }).toString()}`;

const limitations = [
  `Source: ${DATASETS.gse62452.name}. Of ${geo.tumors} tumours, ${geo.eligible} have complete follow-up (${geo.events} events and ${geo.censored} censored).`,
  `Second source: ${DATASETS.tcga.name}, ${tcga.eligible} confirmed ductal tumours (${tcga.events} events and ${tcga.censored} censored). The two groups are never pooled because APOC1 was measured on different scales.`,
  'Adjacent tissue does not contribute to survival estimates. These observational cohorts cannot measure vaccine efficacy.',
  'The median split is one exploratory cutpoint. Other cutpoints change the result and p-values are not adjusted for cutpoint selection.',
  'The Qβ VLP vaccine is a concept that has never been built or tested. Nothing here measures a vaccine effect.',
];

const methods = [
  ['Kaplan-Meier', 'Greenwood variance, log-log 95% CI, KM median, censor marks, number at risk'],
  ['Log-rank test', 'Mantel-Cox, hypergeometric variance, χ² on 1 df'],
  ['Cox regression', 'Newton-Raphson, Breslow ties, Wald CI; non-estimable fits reported, not clamped'],
];

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] as const },
};

const SectionHead = ({ n, title, sub, id }: { n: string; title: string; sub?: string; id: string }) => (
  <motion.div {...reveal} className="rd-section-head !mb-6">
    <span className="rd-num">{n}</span>
    <h2 id={id} className="!text-[30px] sm:!text-[40px] rd-display">{title} {sub && <span className="rd-section-sub">{sub}</span>}</h2>
    <span className="rd-rule hidden sm:block" />
  </motion.div>
);

const Step = ({ n, id, title, icon: Icon, children, wide = false }: { n: number; id: string; title: string; icon: LucideIcon; children: React.ReactNode; wide?: boolean }) => (
  <motion.section {...reveal} transition={{ ...reveal.transition, delay: n * 0.06 }} aria-labelledby={id} className={`rd-glass rd-lift rounded-[28px] p-6 sm:p-7 ${wide ? 'md:col-span-2' : ''}`}>
    <div className="flex items-center justify-between gap-3">
      <span className="rd-chip !pl-1.5"><span className="rd-chip-dot">{n}</span>Step {n}</span>
      <span className="grid h-10 w-10 place-items-center rounded-full bg-white/80" aria-hidden="true"><Icon size={17} strokeWidth={1.75} /></span>
    </div>
    <h3 id={id} className="mt-4 text-[24px] font-light tracking-[-0.02em]">{title}</h3>
    <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-muted-foreground">{children}</div>
  </motion.section>
);

const Landing = () => {
  usePointerFX();
  return (
  <div className="rd-stage min-h-screen text-foreground overflow-x-clip">
    <ScrollProgress />
    <a href="#main-content" className="sr-only-focusable fixed left-2 top-2 z-[200] rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background">
      Skip to content
    </a>

    <header className="sticky top-3 z-50 px-3 sm:px-5">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 h-16 pl-3 pr-2 rounded-full bg-white/90 backdrop-blur-xl border border-white/70 shadow-[var(--rd-shadow-md)]">
        <Link to="/" className="rd-brand flex items-center gap-2.5 min-h-[44px]" aria-label="OncoSync home">
          <LogoMark size={36} />
          <Wordmark />
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-1.5">
          <a href="#story" className="!hidden md:!inline-flex rd-row !px-3.5">The story</a>
          <a href="#study-brief" className="!hidden sm:!inline-flex rd-row !px-3.5">Study brief</a>
          <Link to="/methods" className="!hidden sm:!inline-flex rd-row !px-3.5">Methods</Link>
          <Link to="/app?tab=0" className="rd-pill-dark !min-h-[44px] !px-4 text-[14px]">Workspace <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </nav>
      </div>
    </header>

    <main id="main-content" className="px-3 sm:px-5">
      {/* Opening */}
      <section aria-labelledby="hero-title" className="max-w-6xl mx-auto pt-8 sm:pt-12">
        <motion.div {...reveal} className="rd-blob rd-blob-aurora relative flex min-h-[460px] flex-col p-6 sm:min-h-[540px] sm:p-12">
          <div className="flex items-start justify-between gap-4">
            <p className="rd-chip !pl-4 !bg-white/20 !border-white/30 !text-white">The story</p>
            <HelixOrb size={130} className="hidden sm:grid" />
          </div>
          <h1 id="hero-title" className="rd-display mt-auto pt-10 max-w-[14ch] text-[44px] sm:text-[72px] lg:text-[84px]">
            Four science fairs, from a solar panel to APOC1.
          </h1>
          <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <p className="max-w-[46ch] text-[16px] leading-relaxed text-white/90">
              I'm John. OncoSync started as my senior science fair project, but it took three other projects to get there.
              <span className="mt-3 block font-medium text-white">The short answer: I checked {PATIENTS_CHECKED} patients in two groups and didn't find a clear link between APOC1 and survival.</span>
            </p>
            <div className="flex shrink-0 flex-col gap-3">
              <a href="#grade-9" className="rd-pill-dark !bg-white !text-[var(--rd-ink)] min-h-[48px] justify-center px-6 text-[15px]">
                Start in 9th grade <ArrowDown size={16} aria-hidden="true" />
              </a>
              <a href="#now" className="rd-pill-light !border-white/40 !bg-white/15 !text-white min-h-[48px] justify-center px-6 text-[15px]">
                Skip to the result
              </a>
            </div>
          </div>
        </motion.div>
      </section>

      <Storyline exampleHref={exampleHref} />

      {/* Study brief: question, one result, limitations, methods */}
      <section id="study-brief" aria-labelledby="brief-title" className="scroll-mt-24 max-w-6xl mx-auto pt-24 sm:pt-36 pb-16">
        <SectionHead n="+" id="brief-title" title="Study" sub="brief" />
        <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
          <Step n={1} id="brief-question" title="Question" icon={ClipboardList}>
            <p>
              In two public pancreatic ductal adenocarcinoma cohorts (NCBI GEO GSE62452 and TCGA-PAAD), does higher APOC1 go with shorter overall survival? This is a
              first screen before considering APOC1 as a vaccine target. The vaccine itself (APOC1 epitopes on Qβ virus-like particles) has not been
              made or tested.
            </p>
          </Step>

          <Step n={2} id="brief-result" title="The result" icon={BarChart3}>
            <LandingKMResult />
            <SecondGroupResult />
            <p className="text-[14px]">
              Both use the same documented default settings. This is exploratory, not evidence for or against
              APOC1 as a vaccine target.{' '}
              <Link to={exampleHref} className="font-medium text-foreground underline underline-offset-2">Open the first group in the workspace</Link> to change the cutoff and see the Cox model.
            </p>
          </Step>

          <Step n={3} id="brief-limits" title="Limitations" icon={TriangleAlert}>
            <ul className="list-disc space-y-2 pl-5">
              {limitations.map(l => <li key={l}>{l}</li>)}
            </ul>
          </Step>

          <Step n={4} id="brief-methods" title="Methods and downloads" icon={BookOpenText}>
            <dl className="grid gap-2">
              {methods.map(([name, detail]) => (
                <div key={name} className="rounded-2xl bg-white/70 p-3">
                  <dt className="font-medium text-[14px] text-foreground">{name}</dt>
                  <dd className="mt-1 text-[13px] leading-relaxed">{detail}</dd>
                </div>
              ))}
            </dl>
            <p className="text-[14px]">
              Statistics are unit-tested against reference results, including R’s survival package on the classic AML dataset.
            </p>
            <LandingDownloads />
            <Link to="/methods" className="inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-medium text-foreground hover:underline underline-offset-2">
              Full methods, sources and data change log <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Step>
        </div>
      </section>
    </main>

    <footer className="px-3 sm:px-5 pb-8">
      <div className="max-w-6xl mx-auto rd-glass !rounded-[28px] px-5 py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-[13px] text-muted-foreground">
        <div className="flex items-center gap-2.5">
          <LogoMark size={28} />
          <span>© 2026 OncoSync · Built by John Vu · Not for clinical use</span>
        </div>
        <p className="max-w-xl md:text-right leading-relaxed flex items-center gap-1.5 md:justify-end">
          <Lock size={13} aria-hidden="true" className="shrink-0" />
          <span>Data:{' '}
            <a className="underline underline-offset-2" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE62452" target="_blank" rel="noreferrer">NCBI GEO GSE62452</a>;
            Yang S, et al. Cancer Res. 2016;76(13):3838–50. And{' '}
            <a className="underline underline-offset-2" href={DATASETS.tcga.source} target="_blank" rel="noreferrer">TCGA-PAAD via cBioPortal</a>.</span>
        </p>
      </div>
    </footer>
  </div>
);
};

export default Landing;
