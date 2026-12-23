import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, LayoutGrid, ChartSpline, Microscope, BookOpen, Sparkles, Trophy, type LucideIcon } from 'lucide-react';
import { LogoMark, Wordmark, Helix } from '@/components/rd/Logo';
import { PhoneMenu } from '@/components/rd/PhoneMenu';
import { Backdrop, LightField } from '@/components/rd/LightField';
import { TissueDial } from '@/components/tissue/TissueDial';
import { usePointerFX, ScrollProgress, TopFade } from '@/components/rd/Interact';
import { CohortPlayer } from '@/components/landing/CohortPlayer';
import { GroupSwitch, PatientGroups } from '@/components/landing/PatientGroups';
import { DEATHS, GROUPS, PATIENTS_CHECKED, useGroup, type GroupKey } from '@/components/landing/groups';

const HERO_HELIX = { turns: 2.2, amp: 10, rungs: 16, width: 3.2, pad: 6 };

const rise = (d = 0) => ({ initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.05 }, transition: { duration: 0.6, delay: d, ease: [0.2, 0.8, 0.2, 1] as const } });

const Screen = ({ to, num, icon: Icon, title, desc, tone, photo }: { to: string; num: string; icon: LucideIcon; title: string; desc: string; tone: string; photo?: string }) => (
  <Link to={to} className={`group ${tone} rd-tilt relative isolate flex h-full overflow-hidden min-h-[140px] sm:min-h-[190px] flex-col p-5 sm:p-6`}>
    {photo && <img src={photo} alt="" loading="lazy" className="absolute -right-12 -top-14 -z-[1] w-[150px] sm:-right-10 sm:-top-14 sm:w-[190px] transition-transform duration-700 [mask-image:radial-gradient(closest-side,#000_80%,transparent)] group-hover:rotate-12 group-hover:scale-110" />}
    <div className="flex items-start justify-between">
      <span className="rd-dot text-[30px] opacity-80">{num}</span>
      <span className={`rd-round-btn ${tone.includes('rd-ink') ? '!bg-[var(--rd-lime)] !text-[#1E1C1B]' : ''}`}><ArrowUpRight size={17} aria-hidden="true" /></span>
    </div>
    <p className="mt-auto flex items-center gap-2 pt-4 sm:pt-6 text-[22px] font-light tracking-tight"><Icon size={18} strokeWidth={1.75} aria-hidden="true" />{title}</p>
    <p className="mt-1 text-[13px] opacity-75">{desc}</p>
  </Link>
);

/** Front door: introduces the question, the data and the five screens before dropping people into the workspace. */
const Home = () => {
  usePointerFX();
  const reduce = useReducedMotion(), disc = useRef<HTMLDivElement>(null);
  const [group, setGroup] = useState<GroupKey>('gse62452');
  const r = useGroup(group), player = useRef<HTMLDivElement>(null);
  const pick = (k: GroupKey) => { setGroup(k); player.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); };
  const ticker = [
    `${PATIENTS_CHECKED} patients in ${GROUPS.length} groups`, `${DEATHS} deaths observed`, `${PATIENTS_CHECKED - DEATHS} still alive at last check`,
    'No clear link in any group', ...GROUPS.map(g => g.source), 'Started as a science fair project', 'Runs fully in your browser',
  ];

  return (
    <div className="rd-stage min-h-screen overflow-x-clip text-foreground">
      <Backdrop />
      <ScrollProgress />
      <TopFade />
      <a href="#main-content" className="sr-only-focusable fixed left-2 top-2 z-[200] rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background">Skip to content</a>

      <header className="sticky top-3 z-50 px-3 sm:px-5">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 rounded-full border border-white/70 bg-white/90 pl-3 pr-2 shadow-[var(--rd-shadow-md)] backdrop-blur-xl">
          <Link to="/" className="rd-brand flex min-h-[44px] items-center gap-2.5" aria-label="OncoSync home"><LogoMark size={36} /><Wordmark /></Link>
          <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-1.5">
            <a href="#how" className="rd-row !hidden !px-3.5 md:!inline-flex">Try it</a>
            <Link to="/about" className="rd-row !hidden !px-3.5 sm:!inline-flex">The story</Link>
            <Link to="/app?tab=0" className="rd-pill-dark !min-h-[44px] !px-4 text-[14px]">Open app <ArrowUpRight size={15} aria-hidden="true" /></Link>
            <PhoneMenu />
          </nav>
        </div>
      </header>

      <main id="main-content">
        {/* Hero: a real tumour sample you can look through. */}
        <section aria-labelledby="home-title" className="relative isolate -mt-[76px] overflow-hidden rounded-b-[36px] bg-[#09090C] text-white sm:rounded-b-[56px]">
          <LightField look="eclipse" behind={disc} className="-z-[2]" />
          <span aria-hidden="true" className="absolute inset-0 -z-[1] bg-[linear-gradient(90deg,rgba(9,9,12,.72),transparent_55%)] max-lg:bg-[linear-gradient(rgba(9,9,12,.7),transparent_55%)]" />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-14 pt-[124px] sm:px-6 sm:pb-20 sm:pt-[150px] lg:min-h-[820px] lg:grid-cols-[1.05fr_.95fr] lg:gap-8">
            <motion.div {...rise()}>
              <p className="rd-chip !border-white/20 !bg-white/10 !pl-4 !text-white max-sm:!whitespace-nowrap max-sm:!px-3 max-sm:!text-[11.5px]">A student project by John Vu, Joshua John and Anthony Zhu</p>
              <h1 id="home-title" className="rd-display mt-6 text-[42px] sm:text-[60px] lg:text-[68px]">
                Does APOC1 matter in pancreatic cancer? <span className="text-white/60">We checked {PATIENTS_CHECKED} patients.</span>
              </h1>
              <p className="mt-6 max-w-[48ch] text-[16px] leading-relaxed text-white/75">
                APOC1 was the target in our last science fair project, a vaccine idea for pancreatic cancer. So we took six public datasets and looked at whether patients with more of it had shorter survival. We didn't find a clear link in any of them.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/app?tab=0" className="rd-pill-light inline-flex min-h-[52px] items-center justify-center gap-2 !bg-white px-7 text-[15px] !text-[var(--rd-ink)]">Open the dashboard <ArrowRight size={17} aria-hidden="true" /></Link>
                <Link to="/about" className="rd-pill-light inline-flex min-h-[52px] items-center justify-center !border-white/25 !bg-white/10 px-7 text-[15px] !text-white">Read the story</Link>
              </div>
            </motion.div>
            <motion.div {...rise(0.15)}><TissueDial disc={disc} /></motion.div>
          </div>
        </section>

        {/* Ticker of the real numbers. */}
        <div className="rd-ticker mt-8 sm:mt-10" aria-label="Key numbers">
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
          <motion.div {...rise()} className="grid gap-x-12 gap-y-4 px-1 lg:grid-cols-[1.25fr_1fr] lg:items-end">
            <h2 id="how-title" className="rd-display max-w-[16ch] text-[38px] sm:text-[60px]">Watch it happen, then try to break it.</h2>
            <p className="max-w-[56ch] text-[16px] leading-relaxed text-muted-foreground lg:pb-2">
              These are real people from six public studies. Pick a group and press play to follow them through the study. Then drag the cutoff between high and low APOC1 and see if you can make the difference look real.
            </p>
          </motion.div>
          <div ref={player} className="mt-8 scroll-mt-24"><GroupSwitch value={group} onChange={setGroup} /></div>
          <div className="mt-4">{r && <CohortPlayer key={group} r={r} />}</div>
          <motion.div {...rise()} className="mt-5"><PatientGroups active={group} onPick={pick} /></motion.div>
        </section>

        {/* The five screens. */}
        <section aria-labelledby="screens-title" className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 sm:pt-28">
          <motion.div {...rise()} className="rd-section-head"><span className="rd-num" aria-hidden="true">+</span><h2 id="screens-title">Inside the app <span className="rd-section-sub">five screens</span></h2><span className="rd-rule" aria-hidden="true" /></motion.div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-6">
            {[
              { to: '/app?tab=0', num: '01', icon: LayoutGrid, title: 'Dashboard', desc: 'The question and the answer on one screen.', tone: 'rd-glass' },
              { to: '/app?tab=3', num: '02', icon: ChartSpline, title: 'Survival', desc: 'Change the cutoff, run Cox models, export data.', tone: 'rd-ink' },
              { to: '/app?tab=2', num: '03', icon: Microscope, title: 'Tissue', desc: 'Look for APOC1 on real tumour photos, or use your own slide.', tone: 'rd-glass', photo: '/tissue/124366_B_8_5.webp' },
              { to: '/app?tab=10', num: '04', icon: BookOpen, title: 'Methods', desc: 'Sources, statistics and limitations.', tone: 'rd-glass' },
              { to: '/app?tab=11', num: '05', icon: Sparkles, title: 'Practice', desc: 'A sandbox with made-up records.', tone: 'rd-blob rd-blob-dusk' },
            ].map((s, i) => <motion.div key={s.to} {...rise(i * 0.06)} className={i < 3 ? 'lg:col-span-2' : `lg:col-span-3 ${i === 4 ? 'sm:max-lg:col-span-2' : ''}`}><Screen {...s} /></motion.div>)}
          </div>
        </section>

        {/* Science fair callout and final CTA. */}
        <section aria-labelledby="story-title" className="mx-auto max-w-6xl px-4 pb-16 pt-20 sm:px-6 sm:pt-28">
          <motion.div {...rise()} className="relative isolate grid gap-6 overflow-hidden rounded-[32px] bg-[#120E10] text-white shadow-[var(--rd-shadow-lg)] p-7 sm:p-12 lg:grid-cols-[1fr_auto] lg:items-end">
            <LightField look="horizon" className="-z-[2]" />
            <span aria-hidden="true" className="absolute inset-0 -z-[1] bg-[linear-gradient(90deg,rgba(18,14,16,.86),rgba(18,14,16,.55)_60%,rgba(18,14,16,.2))]" />
            <div>
              <p className="rd-chip !border-white/30 !bg-white/20 !text-white"><Trophy size={13} aria-hidden="true" />Where it started</p>
              <h2 id="story-title" className="rd-display mt-5 max-w-[20ch] text-[34px] sm:text-[52px]">This started at our high school science fair.</h2>
              <p className="mt-4 max-w-[52ch] text-[15px] text-white/85">Three of us did four science fairs together. For the last one we made the two parts of a pancreatic cancer vaccine in the lab. This site goes back to check if the target even makes sense.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Link to="/about" className="rd-pill-light justify-center !bg-white !text-[var(--rd-ink)] min-h-[52px] px-7 text-[15px]">Read the full story <ArrowRight size={16} aria-hidden="true" /></Link>
              <Link to="/app?tab=0" className="rd-pill-light justify-center !border-white/40 !bg-white/15 !text-white min-h-[52px] px-7 text-[15px]">Open the app</Link>
            </div>
            {!reduce && <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 hidden opacity-40 lg:block"><Helix size={220} idle={0.5} opts={HERO_HELIX} /></span>}
          </motion.div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 border-t border-foreground/10 px-4 py-6 text-[12.5px] text-muted-foreground sm:flex-row sm:px-6">
        <p>© 2026 OncoSync · Built by John Vu, Joshua John and Anthony Zhu · Not for clinical use</p>
        <p className="flex gap-3"><Link to="/methods" className="inline-flex min-h-[44px] items-center underline underline-offset-2">Methods</Link><Link to="/access" className="inline-flex min-h-[44px] items-center underline underline-offset-2">Production access</Link></p>
      </footer>
    </div>
  );
};

export default Home;
