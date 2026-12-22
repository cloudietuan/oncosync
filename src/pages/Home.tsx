import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, LayoutGrid, ChartSpline, BookOpen, Sparkles, Trophy, type LucideIcon } from 'lucide-react';
import { LogoMark, Wordmark, Helix } from '@/components/rd/Logo';
import { usePointerFX, ScrollProgress } from '@/components/rd/Interact';
import { CohortPlayer } from '@/components/landing/CohortPlayer';
import { GroupSwitch, TwoGroups } from '@/components/landing/TwoGroups';
import { PATIENTS_CHECKED, useGroup, type GroupKey } from '@/components/landing/groups';
import { geoSummary as geo } from '@/data/gse62452';
import { tcgaSummary as tcga } from '@/data/tcga';

const HERO_HELIX = { turns: 2.2, amp: 10, rungs: 16, width: 3.2, pad: 6 };

const rise = (d = 0) => ({ initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.25 }, transition: { duration: 0.6, delay: d, ease: [0.2, 0.8, 0.2, 1] as const } });

const Screen = ({ to, num, icon: Icon, title, desc, tone }: { to: string; num: string; icon: LucideIcon; title: string; desc: string; tone: string }) => (
  <Link to={to} className={`group ${tone} rd-tilt flex h-full min-h-[140px] sm:min-h-[190px] flex-col p-5 sm:p-6`}>
    <div className="flex items-start justify-between">
      <span className="rd-dot text-[30px] opacity-80">{num}</span>
      <span className={`rd-round-btn ${tone.includes('rd-ink') ? '!bg-[var(--rd-lime)] !text-[#1E1C1B]' : ''}`}><ArrowUpRight size={17} aria-hidden="true" /></span>
    </div>
    <p className="mt-auto flex items-center gap-2 pt-4 sm:pt-6 text-[22px] font-light tracking-tight"><Icon size={18} strokeWidth={1.75} aria-hidden="true" />{title}</p>
    <p className="mt-1 text-[13px] opacity-75">{desc}</p>
  </Link>
);

/** Front door: introduces the question, the data and the four screens before dropping people into the workspace. */
const Home = () => {
  usePointerFX();
  const reduce = useReducedMotion();
  const [group, setGroup] = useState<GroupKey>('gse62452');
  const first = useGroup('gse62452'), second = useGroup('tcga');
  const r = group === 'tcga' ? second : first;
  const ticker = [
    `${PATIENTS_CHECKED} patients in two groups`, `${geo.events + tcga.events} deaths observed`, `${geo.censored + tcga.censored} still alive at last check`,
    ...[first, second].flatMap((g, i) => (g ? [`Group ${i + 1} log-rank p = ${g.logRank.p.toFixed(3)}${g.logRank.p >= 0.05 ? ' · not significant' : ''}`] : [])),
    'NCBI GEO GSE62452', 'TCGA-PAAD', 'Started as a science fair project', 'Runs fully in your browser',
  ];

  return (
    <div className="rd-stage min-h-screen overflow-x-clip text-foreground">
      <ScrollProgress />
      <a href="#main-content" className="sr-only-focusable fixed left-2 top-2 z-[200] rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background">Skip to content</a>

      <header className="sticky top-3 z-50 px-3 sm:px-5">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 rounded-full border border-white/70 bg-white/90 pl-3 pr-2 shadow-[var(--rd-shadow-md)] backdrop-blur-xl">
          <Link to="/" className="rd-brand flex min-h-[44px] items-center gap-2.5" aria-label="OncoSync home"><LogoMark size={36} /><Wordmark /></Link>
          <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-1.5">
            <a href="#how" className="rd-row !hidden !px-3.5 md:!inline-flex">Try it</a>
            <Link to="/about" className="rd-row !hidden !px-3.5 sm:!inline-flex">The story</Link>
            <Link to="/app?tab=0" className="rd-pill-dark !min-h-[44px] !px-4 text-[14px]">Open app <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </nav>
        </div>
      </header>

      <main id="main-content">
        {/* Hero: a big spinning helix and the question in one line. */}
        <section aria-labelledby="home-title" className="relative mx-auto grid max-w-6xl items-center gap-6 px-4 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[1.1fr_.9fr]">
          <motion.div {...rise()}>
            <p className="rd-chip"><span className="rd-chip-dot">↳</span>A student project by John Vu</p>
            <h1 id="home-title" className="rd-display mt-6 text-[42px] sm:text-[60px] lg:text-[70px]">
              Does APOC1 matter in pancreatic cancer? <span className="text-foreground/50">I checked {PATIENTS_CHECKED} patients.</span>
            </h1>
            <p className="mt-6 max-w-[48ch] text-[16px] leading-relaxed text-muted-foreground">
              APOC1 was the target in my senior science fair project, a vaccine idea for pancreatic cancer. So I took two public datasets and looked at whether patients with more of it had shorter survival. I didn't find a clear link in either one.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/app?tab=0" className="vax-btn-primary justify-center min-h-[52px] px-7 text-[15px]">Open the dashboard <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link to="/about" className="rd-pill-light justify-center !border-white/80 !bg-white/60 min-h-[52px] px-7 text-[15px]">Read the story</Link>
            </div>
          </motion.div>
          <motion.div {...rise(0.15)} className="relative mx-auto grid aspect-square w-full max-w-[300px] sm:max-w-[460px] place-items-center">
            <span aria-hidden="true" className="rd-home-halo absolute inset-[8%] rounded-full" />
            <span aria-hidden="true" className="absolute inset-0 rounded-full border border-white/60" />
            <span aria-hidden="true" className="absolute inset-[14%] rounded-full border border-dashed border-foreground/10" />
            <div className="relative grid h-[78%] w-[78%] place-items-center rounded-full bg-[#1E1C1B] shadow-[0_40px_80px_-30px_rgba(30,28,27,.7)]">
              <Helix size={300} interactive idle={0.8} opts={HERO_HELIX} label="DNA helix. Drag it sideways to spin it." className="!h-auto !w-[88%]" />
            </div>
            <span className="rd-chip absolute bottom-[6%] left-1/2 -translate-x-1/2 whitespace-nowrap !text-[12px]">Drag the helix to spin it</span>
          </motion.div>
        </section>

        {/* Ticker of the real numbers. */}
        <div className="rd-ticker mt-14 sm:mt-20" aria-label="Key numbers">
          <div className="rd-ticker-track">
            {[0, 1].map(k => (
              <ul key={k} className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={k === 1 ? 'true' : undefined}>
                {ticker.map(t => <li key={t} className="flex items-center gap-10 whitespace-nowrap text-[15px]"><span>{t}</span><span className="h-2 w-2 rounded-full bg-[var(--rd-lime)]" aria-hidden="true" /></li>)}
              </ul>
            ))}
          </div>
        </div>

        {/* The analysis itself, playable. */}
        <section id="how" aria-labelledby="how-title" className="mx-auto max-w-6xl scroll-mt-24 px-3 pt-20 sm:px-6 sm:pt-28">
          <motion.div {...rise()} className="px-1">
            <h2 id="how-title" className="rd-display max-w-[16ch] text-[38px] sm:text-[60px]">Watch it happen, then try to break it.</h2>
            <p className="mt-4 max-w-[56ch] text-[16px] leading-relaxed text-muted-foreground">
              These are real people from two public studies, GSE62452 and TCGA. Press play to follow them through the study. Then drag the cutoff between high and low APOC1 and see if you can make the difference look real.
            </p>
          </motion.div>
          <div className="mt-8"><GroupSwitch value={group} onChange={setGroup} /></div>
          <div className="mt-4">{r && <CohortPlayer key={group} r={r} />}</div>
          <motion.div {...rise()} className="mt-5"><TwoGroups /></motion.div>
        </section>

        {/* The four screens. */}
        <section aria-labelledby="screens-title" className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 sm:pt-28">
          <motion.div {...rise()} className="rd-section-head"><span className="rd-num" aria-hidden="true">+</span><h2 id="screens-title">Inside the app <span className="rd-section-sub">four screens</span></h2><span className="rd-rule" aria-hidden="true" /></motion.div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {[
              { to: '/app?tab=0', num: '01', icon: LayoutGrid, title: 'Dashboard', desc: 'The question and the answer on one screen.', tone: 'rd-glass' },
              { to: '/app?tab=3', num: '02', icon: ChartSpline, title: 'Survival', desc: 'Change the cutoff, run Cox models, export data.', tone: 'rd-ink' },
              { to: '/app?tab=10', num: '03', icon: BookOpen, title: 'Methods', desc: 'Sources, statistics and limitations.', tone: 'rd-glass' },
              { to: '/app?tab=11', num: '04', icon: Sparkles, title: 'Practice', desc: 'A sandbox with made-up records.', tone: 'rd-blob rd-blob-dusk' },
            ].map((s, i) => <motion.div key={s.to} {...rise(i * 0.06)}><Screen {...s} /></motion.div>)}
          </div>
        </section>

        {/* Science fair callout and final CTA. */}
        <section aria-labelledby="story-title" className="mx-auto max-w-6xl px-4 pb-16 pt-20 sm:px-6 sm:pt-28">
          <motion.div {...rise()} className="rd-blob rd-blob-ember relative grid gap-6 overflow-hidden p-7 sm:p-12 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="rd-chip !border-white/30 !bg-white/20 !text-white"><Trophy size={13} aria-hidden="true" />Where it started</p>
              <h2 id="story-title" className="rd-display mt-5 max-w-[20ch] text-[34px] sm:text-[52px]">This started at my high school science fair.</h2>
              <p className="mt-4 max-w-[52ch] text-[15px] text-white/85">My senior project was a vaccine idea that was never built or tested. This site is me going back to check if the target even makes sense.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Link to="/about" className="rd-pill-dark justify-center !bg-white !text-[var(--rd-ink)] min-h-[52px] px-7 text-[15px]">Read the full story <ArrowRight size={16} aria-hidden="true" /></Link>
              <Link to="/app?tab=0" className="rd-pill-light justify-center !border-white/40 !bg-white/15 !text-white min-h-[52px] px-7 text-[15px]">Open the app</Link>
            </div>
            {!reduce && <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 opacity-40"><Helix size={220} idle={0.5} opts={HERO_HELIX} /></span>}
          </motion.div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 border-t border-foreground/10 px-4 py-6 text-[12.5px] text-muted-foreground sm:flex-row sm:px-6">
        <p>© 2026 OncoSync · Built by John Vu · Not for clinical use</p>
        <p className="flex gap-3"><Link to="/methods" className="inline-flex min-h-[44px] items-center underline underline-offset-2">Methods</Link><Link to="/access" className="inline-flex min-h-[44px] items-center underline underline-offset-2">Production access</Link></p>
      </footer>
    </div>
  );
};

export default Home;
