import { geoSummary as geo } from '@/data/gse62452';
import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BarChart3, ArrowRight, ArrowUpRight, BookOpenText, ClipboardList, TriangleAlert, Sun, Car, Keyboard, FlaskConical, Users, Lock,
  type LucideIcon,
} from 'lucide-react';
import { LandingKMResult, LandingDownloads } from '@/components/landing/LandingKMText';
import { DEFAULT_KM_CONFIG, kmToParams } from '@/lib/figureConfig';
import { DATASETS } from '@/data/provenance';
import { LogoMark, Wordmark, HelixOrb } from '@/components/rd/Logo';
import { usePointerFX, ScrollProgress } from '@/components/rd/Interact';
import { VlpClay } from '@/components/rd/Clay';

const LandingKMFigure = lazy(() => import('@/components/landing/LandingKM'));

const exampleHref = `/app?${new URLSearchParams({ tab: '3', ...kmToParams(DEFAULT_KM_CONFIG) }).toString()}`;

const limitations = [
  `Source: ${DATASETS.gse62452.name}. Of ${geo.tumors} tumours, ${geo.eligible} have complete follow-up (${geo.events} events and ${geo.censored} censored).`,
  'Adjacent tissue does not contribute to survival estimates. This observational cohort cannot measure vaccine efficacy.',
  'The median split is one exploratory cutpoint. Other cutpoints change the result and p-values are not adjusted for cutpoint selection.',
  'The Qβ VLP vaccine is a concept that has never been built or tested. Nothing here measures a vaccine effect.',
];

const methods = [
  ['Kaplan-Meier', 'Greenwood variance, log-log 95% CI, KM median, censor marks, number at risk'],
  ['Log-rank test', 'Mantel-Cox, hypergeometric variance, χ² on 1 df'],
  ['Cox regression', 'Newton-Raphson, Breslow ties, Wald CI; non-estimable fits reported, not clamped'],
];

/** John's science fair run. Placings are Arizona Science & Engineering Fair (AZSEF). */
const fairs: { grade: string; icon: LucideIcon; title: string; result: string; highlight?: boolean }[] = [
  { grade: '09', icon: Sun, title: 'Solar panel tracking system', result: '1st at AZSEF · advanced to ISEF' },
  { grade: '10', icon: Car, title: 'Autonomous car model', result: '3rd at AZSEF' },
  { grade: '11', icon: Keyboard, title: 'Piezoelectric keyboard', result: '2nd at AZSEF' },
  { grade: '12', icon: FlaskConical, title: 'APOC1 vaccine study + tracking app', result: 'Became OncoSync', highlight: true },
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
  <div className="rd-stage min-h-screen text-foreground overflow-x-hidden">
    <ScrollProgress />
    <a href="#main-content" className="sr-only-focusable fixed left-2 top-2 z-[200] rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background">
      Skip to content
    </a>

    <header className="sticky top-3 z-50 px-3 sm:px-5">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 h-16 pl-3 pr-2 rounded-full bg-white/55 backdrop-blur-xl border border-white/70 shadow-[var(--rd-shadow-md)]">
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
      {/* Hero: the question on a gradient card, the figure beside it */}
      <section aria-labelledby="hero-title" className="max-w-6xl mx-auto pt-8 sm:pt-12 grid lg:grid-cols-[1fr_1.05fr] gap-4 sm:gap-5 items-stretch">
        <motion.div {...reveal} className="rd-blob rd-blob-aurora p-6 sm:p-9 flex flex-col min-h-[440px]">
          <div className="flex items-start justify-between gap-4">
            <p className="rd-chip !bg-white/20 !border-white/30 !text-white"><span className="rd-chip-dot">?</span>Research question</p>
            <HelixOrb size={100} className="hidden sm:grid -mt-2" />
          </div>
          <h1 id="hero-title" className="rd-display mt-6 text-[30px] sm:text-[40px] lg:text-[44px] max-w-[20ch]">
            Is APOC1 in pancreatic cancer linked to survival, <span className="text-white/75">and is it worth exploring as a target for a Qβ virus-like particle vaccine?</span>
          </h1>
          <p className="mt-5 text-[14.5px] text-white/85 max-w-[46ch]">
            Started as my senior science fair project. Now an exploratory analysis of real, public tumour data.
          </p>
          <div className="mt-auto pt-8 flex flex-col sm:flex-row gap-3">
            <a href="#study-brief" className="rd-pill-dark !bg-white !text-[var(--rd-ink)] min-h-[48px] px-6 text-[15px]">
              <ClipboardList size={16} aria-hidden="true" /> Study brief
            </a>
            <Link to={exampleHref} className="rd-pill-light !bg-white/20 !border-white/40 !text-white min-h-[48px] px-6 text-[15px]">
              Explore example <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </motion.div>

        <motion.div {...reveal} transition={{ ...reveal.transition, delay: 0.1 }} className="rd-solid min-w-0 p-3 sm:p-5">
          <Suspense fallback={<div className="h-[520px] animate-pulse rounded-2xl bg-muted" aria-label="Loading figure" role="status" />}>
            <LandingKMFigure />
          </Suspense>
        </motion.div>
      </section>

      {/* Where this started: the science fair run */}
      <section id="story" aria-labelledby="story-title" className="scroll-mt-24 max-w-6xl mx-auto pt-16 sm:pt-24">
        <SectionHead n="01" id="story-title" title="Where this" sub="started" />
        <div className="grid lg:grid-cols-[1.1fr_1fr] gap-4 sm:gap-5">
          <motion.article {...reveal} className="rd-ink relative overflow-hidden p-6 sm:p-8 flex flex-col">
            <p className="rd-eyebrow flex items-center gap-2"><FlaskConical size={14} aria-hidden="true" />Senior science fair project · 2025–26</p>
            <h3 className="rd-display mt-4 text-[28px] sm:text-[34px] text-white max-w-[18ch]">
              A vaccine idea, <span className="text-white/60">and an app to track the study.</span>
            </h3>
            <div className="mt-5 space-y-3 text-[15px] leading-relaxed text-white/80 max-w-[52ch]">
              <p>
                For my last science fair at Gilbert Classical Academy, I teamed up with Joshua John and Anthony Zhu on a pancreatic cancer
                project. The idea: display APOC1 on Qβ virus-like particles so the immune system learns to target it. Alongside it I built a
                tracking app for a study like that. That app is OncoSync.
              </p>
              <p>
                The first version ran on made-up numbers. After the fair I rebuilt it on a real public dataset, {DATASETS.gse62452.name}, so the
                analysis means something. The honest result: at the median split, APOC1 does not clearly separate survival in this cohort.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="rd-pchip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px]"><Users size={13} aria-hidden="true" />Team of 3</span>
              <span className="rd-pchip inline-flex items-center rounded-full px-3 py-1.5 text-[12.5px]">Concept never built or tested</span>
            </div>
            <VlpClay size={130} className="absolute -right-6 -bottom-6 opacity-90 hidden sm:block" />
          </motion.article>

          <div className="flex flex-col gap-3">
            <motion.div {...reveal} className="rd-solid p-5 sm:p-6">
              <p className="rd-dot-label text-[18px]">Four years<br />of science fair</p>
              <p className="mt-2 text-[13.5px] text-muted-foreground">Placed at the Arizona Science &amp; Engineering Fair every year I entered.</p>
            </motion.div>
            <ol className="flex flex-col gap-3" aria-label="Science fair projects by grade">
              {fairs.map((f, i) => (
                <motion.li key={f.grade} {...reveal} transition={{ ...reveal.transition, delay: 0.08 * i }}
                  className={`${f.highlight ? 'rd-blob rd-blob-dusk' : 'rd-glass'} rd-lift !rounded-[24px] flex items-center gap-4 p-3 pr-5`}>
                  <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-[18px] ${f.highlight ? 'bg-white/15' : 'bg-white/80'}`}>
                    <span className="rd-dot text-[22px]">{f.grade}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium leading-snug">{f.title}</span>
                    <span className={`block text-[12.5px] mt-0.5 ${f.highlight ? 'text-white/80' : 'text-muted-foreground'}`}>{f.result}</span>
                  </span>
                  <f.icon size={18} strokeWidth={1.75} aria-hidden="true" className={f.highlight ? 'text-white/80' : 'text-foreground/45'} />
                </motion.li>
              ))}
            </ol>
            <motion.p {...reveal} className="rd-tag self-start text-[12.5px]">
              I also started my school's Science Fair Club to help younger students get their first project going.
            </motion.p>
          </div>
        </div>
      </section>

      {/* Study brief: question, one result, limitations, methods */}
      <section id="study-brief" aria-labelledby="brief-title" className="scroll-mt-24 max-w-6xl mx-auto pt-16 sm:pt-24 pb-16">
        <SectionHead n="02" id="brief-title" title="Study" sub="brief" />
        <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
          <Step n={1} id="brief-question" title="Question" icon={ClipboardList}>
            <p>
              In a public pancreatic ductal adenocarcinoma cohort (NCBI GEO GSE62452), does higher APOC1 go with shorter overall survival? This is a
              first screen before considering APOC1 as a vaccine target. The vaccine itself (APOC1 epitopes on Qβ virus-like particles) has not been
              made or tested.
            </p>
          </Step>

          <Step n={2} id="brief-result" title="One result" icon={BarChart3}>
            <LandingKMResult />
            <p className="text-[14px]">
              This is the figure above, made with the documented default settings. It is one exploratory analysis, not evidence for or against
              APOC1 as a vaccine target.{' '}
              <Link to={exampleHref} className="font-medium text-foreground underline underline-offset-2">Open it in the workspace</Link> to change the cutoff and see the Cox model.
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
            Yang S, et al. Cancer Res. 2016;76(13):3838–50.</span>
        </p>
      </div>
    </footer>
  </div>
);
};

export default Landing;
