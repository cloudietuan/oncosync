import { useEffect, useRef, useState } from 'react';
import { geoSummary as geo } from '@/data/gse62452';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowDown, ArrowRight, ArrowUpRight, BarChart3, BookOpenText, ClipboardList, Lock, TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { LandingKMResult, LandingDownloads, OtherGroupsResult } from '@/components/landing/LandingKMText';
import { DEFAULT_KM_CONFIG, kmToParams } from '@/lib/figureConfig';
import { DATASETS } from '@/data/provenance';
import { LogoMark, Wordmark } from '@/components/rd/Logo';
import { PhoneMenu } from '@/components/rd/PhoneMenu';
import { Backdrop, LightField } from '@/components/rd/LightField';
import { GUEST_LINE, StoryOpening, useOpening } from '@/components/landing/StoryOpening';
import { usePointerFX, ScrollProgress, TopFade } from '@/components/rd/Interact';
import { Storyline } from '@/components/landing/Storyline';
import { TeamPhoto } from '@/components/landing/TeamPhoto';
import { GROUPS, PATIENTS_CHECKED, analyseGroup } from '@/components/landing/groups';

const exampleHref = `/app?${new URLSearchParams({ tab: '3', ...kmToParams(DEFAULT_KM_CONFIG) }).toString()}`;

const significant = GROUPS.filter(g => analyseGroup(g.key)!.logRank.p < 0.05).length;

const limitations = [
  `Source: ${DATASETS.gse62452.name}. Of ${geo.tumors} tumours, ${geo.eligible} have complete follow-up (${geo.events} events and ${geo.censored} censored).`,
  `Five more sources with ${PATIENTS_CHECKED - geo.eligible} patients: ${GROUPS.slice(1).map(g => g.source).join(', ')}. Patients are never pooled because APOC1 was measured on a different scale in each study.`,
  'Adjacent tissue does not contribute to survival estimates. These observational cohorts cannot measure vaccine efficacy.',
  'The median split is one exploratory cutpoint. Other cutpoints change the result and p-values are not adjusted for cutpoint selection.',
  'We made the Qβ particles and the APOC1 peptide in the lab, but had not joined them or tested the vaccine. Nothing here measures a vaccine effect.',
];

const methods = [
  ['Kaplan-Meier', 'Greenwood variance, log-log 95% CI, KM median, censor marks, number at risk'],
  ['Log-rank test', 'Mantel-Cox, hypergeometric variance, χ² on 1 df'],
  ['Cox regression', 'Newton-Raphson, Breslow ties, Wald CI; non-estimable fits reported, not clamped'],
];

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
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
  <motion.section {...reveal} transition={{ ...reveal.transition, delay: n * 0.06 }} aria-labelledby={id} className={`rd-glass rd-lift flex min-w-0 flex-col rounded-[28px] p-6 sm:p-7 ${wide ? 'md:col-span-2' : ''}`}>
    <div className="flex items-center justify-between gap-3">
      <span className="rd-chip !pl-1.5"><span className="rd-chip-dot">{n}</span>Step {n}</span>
      <span className="grid h-10 w-10 place-items-center rounded-full bg-white/80" aria-hidden="true"><Icon size={17} strokeWidth={1.75} /></span>
    </div>
    <h3 id={id} className="mt-4 text-[24px] font-light tracking-[-0.02em]">{title}</h3>
    <div className="mt-3 flex grow flex-col gap-3 text-[15px] leading-relaxed text-muted-foreground">{children}</div>
  </motion.section>
);

const Landing = () => {
  usePointerFX();
  const { showing, guest, enter, replay } = useOpening();
  const [run, setRun] = useState(0);
  const page = useRef<HTMLDivElement>(null);
  // Keep keyboards and screen readers inside the opening while it covers the page.
  useEffect(() => { page.current?.toggleAttribute('inert', showing); }, [showing]);
  return (
  <>
  {showing && <StoryOpening guest={guest} onEnter={enter} />}
  <div ref={page} className="rd-stage min-h-screen text-foreground overflow-x-clip">
    <Backdrop />
    <ScrollProgress />
      <TopFade />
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
          <PhoneMenu />
        </nav>
      </div>
    </header>

    <main id="main-content" className="px-3 sm:px-5">
      {/* The three of us */}
      <section aria-labelledby="hero-title" className="mx-auto grid max-w-6xl items-center gap-10 pt-12 sm:pt-16 lg:min-h-[calc(100svh-92px)] lg:grid-cols-[1.05fr_.95fr] lg:gap-14 lg:pt-6">
        <div className="px-1">
          {guest && <p id={GUEST_LINE} style={{ visibility: showing ? 'hidden' : undefined }} className="lux-hand mb-3 text-[44px] leading-none sm:text-[56px]">For {guest},</p>}
          <h1 id="hero-title" className="rd-display text-[46px] sm:text-[68px] lg:text-[76px]">Three of us.<br />Four science fairs.</h1>
          <p className="mt-6 max-w-[46ch] text-[17px] leading-relaxed text-muted-foreground">
            We're Anthony, Joshua and John. We built a solar tracker, a car that drives itself and a keyboard that makes electricity. Then we tried something in cancer research. This is how it went, year by year.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#grade-9" className="rd-pill-dark min-h-[52px] justify-center px-7 text-[15px]">Start in 9th grade <ArrowDown size={16} aria-hidden="true" /></a>
            <a href="#study-brief" className="rd-pill-light min-h-[52px] justify-center px-7 text-[15px]">Just the research</a>
          </div>
        </div>
        <TeamPhoto hold={showing} />
      </section>

      <Storyline key={run} exampleHref={exampleHref} />

      {/* Study brief: question, one result, limitations, methods */}
      <section id="study-brief" aria-labelledby="brief-title" className="scroll-mt-24 max-w-6xl mx-auto pt-24 sm:pt-36 pb-16">
        <SectionHead n="+" id="brief-title" title="Study" sub="brief" />
        <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
          <Step n={1} id="brief-question" title="Question" icon={ClipboardList} wide>
            <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
            <p>
              In six public pancreatic ductal adenocarcinoma cohorts, does higher APOC1 go with shorter overall survival? This is a
              first screen before considering APOC1 as a vaccine target. We made the two parts of the vaccine in the lab (Qβ virus-like particles and an APOC1 peptide), but
              had not joined or tested them.
            </p>
            <dl className="grid grid-cols-3 gap-3 text-foreground sm:gap-6">
              {([[PATIENTS_CHECKED, 'patients checked'], [GROUPS.length, 'separate groups'], [significant, 'with a clear link']] as const).map(([n, l]) => (
                <div key={l} className="flex flex-col-reverse justify-end gap-2"><dt className="text-[13px] leading-snug text-muted-foreground sm:text-[14px]">{l}</dt><dd className="rd-dot text-[42px] leading-none sm:text-[72px]">{n}</dd></div>
              ))}
            </dl>
            </div>
          </Step>

          <Step n={2} id="brief-result" title="The result" icon={BarChart3}>
            <LandingKMResult />
            <OtherGroupsResult />
            <p className="text-[14px]">
              All six use the same documented default settings. This is exploratory, not evidence for or against
              APOC1 as a vaccine target.{' '}
              <Link to={exampleHref} className="font-medium text-foreground underline underline-offset-2">Open the first group in the workspace</Link> to change the cutoff and see the Cox model.
            </p>
          </Step>

          <Step n={3} id="brief-limits" title="Limitations" icon={TriangleAlert}>
            <ul className="flex grow flex-col">
              {limitations.map(l => <li key={l} className="flex grow items-center border-t border-foreground/10 py-3">{l}</li>)}
            </ul>
          </Step>

          <Step n={4} id="brief-methods" title="Methods and downloads" icon={BookOpenText} wide>
            <dl className="grid gap-2 md:grid-cols-3">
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
            <Link to="/methods" className="inline-flex min-h-[44px] items-center gap-1.5 self-start text-[15px] font-medium text-foreground hover:underline underline-offset-2">
              Full methods, sources and data change log <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Step>
        </div>
      </section>
    </main>

    <section aria-labelledby="thanks-title" className="px-3 pb-6 sm:px-5">
      <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-[#120E10] px-6 py-14 text-center text-white sm:py-20">
        <LightField look="horizon" className="-z-[2]" />
        <span aria-hidden="true" className="absolute inset-0 -z-[1] bg-[radial-gradient(closest-side,rgba(18,14,16,.88),rgba(18,14,16,.5))]" />
        <h2 id="thanks-title" className="rd-display mx-auto max-w-[18ch] text-[28px] sm:text-[46px]">Thanks for reading{guest && `, ${guest.replace(/ /g, '\u00a0')}`}.</h2>
        <p className="lux-hand mt-5 text-[44px] leading-tight text-[var(--rd-lime)] sm:text-[62px]">Anthony, Joshua and John</p>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/app?tab=0" className="rd-pill-light inline-flex min-h-[52px] items-center justify-center gap-2 !bg-white px-7 text-[15px] !text-[var(--rd-ink)]">Open the app <ArrowRight size={16} aria-hidden="true" /></Link>
          <button type="button" onClick={() => { window.history.replaceState(window.history.state, '', window.location.pathname); setRun(n => n + 1); replay(); }} className="rd-pill-light inline-flex min-h-[52px] items-center justify-center !border-white/25 !bg-white/10 px-7 text-[15px] !text-white">Close the doors and start over</button>
        </div>
      </div>
    </section>

    <footer className="px-3 sm:px-5 pb-8">
      <div className="max-w-6xl mx-auto rd-glass !rounded-[28px] px-5 py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-[13px] text-muted-foreground">
        <div className="flex items-center gap-2.5">
          <LogoMark size={28} />
          <span>© 2026 OncoSync · Built by John Vu, Joshua John and Anthony Zhu · Not for clinical use</span>
        </div>
        <p className="max-w-xl md:text-right leading-relaxed flex items-center gap-1.5 md:justify-end">
          <Lock size={13} aria-hidden="true" className="shrink-0" />
          <span>Data:{' '}
            <a className="underline underline-offset-2" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE62452" target="_blank" rel="noreferrer">NCBI GEO GSE62452</a>;
            Yang S, et al. Cancer Res. 2016;76(13):3838–50.{' '}
            {GROUPS.slice(1).map(g => <a key={g.key} className="mr-1.5 underline underline-offset-2" href={DATASETS[g.key].source} target="_blank" rel="noreferrer">{g.source}</a>)}</span>
        </p>
      </div>
    </footer>
  </div>
  </>
);
};

export default Landing;
