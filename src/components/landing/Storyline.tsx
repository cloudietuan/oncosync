import { lazy, Suspense, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ClipboardList, Trophy } from 'lucide-react';
import { DATASETS } from '@/data/provenance';
import { PosterPaper } from './PosterPaper';
import { TeamPhoto } from './TeamPhoto';
import { CarScene, KeyboardScene, SolarScene } from './StoryScenes';

const Capsid = lazy(() => import('./Capsid').then(m => ({ default: m.Capsid })));
const LandingKMFigure = lazy(() => import('./LandingKM'));

const CHAPTERS = [
  { id: 'grade-9', nav: '9th', num: '09', year: '2022–23', label: 'Freshman year' },
  { id: 'grade-10', nav: '10th', num: '10', year: '2023–24', label: 'Sophomore year' },
  { id: 'grade-11', nav: '11th', num: '11', year: '2024–25', label: 'Junior year' },
  { id: 'grade-12', nav: '12th', num: '12', year: '2025–26', label: 'Senior year' },
  { id: 'now', nav: 'Now', num: '→', year: '2026', label: 'After the fair' },
] as const;

const reveal = {
  initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' }, transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] as const },
};

const Result = ({ children }: { children: React.ReactNode }) => (
  <p className="rd-chip mt-5 !pl-3"><Trophy size={14} aria-hidden="true" />{children}</p>
);

function Chapter({ i, active, title, text, children }: { i: number; active: boolean; title: string; text: React.ReactNode; children: React.ReactNode }) {
  const c = CHAPTERS[i];
  return (
    <li id={c.id} data-chapter={i} aria-labelledby={`${c.id}-title`} className="relative scroll-mt-40 pb-24 pl-9 last:pb-0 sm:pl-16 sm:pb-36 lg:grid lg:grid-cols-[170px_minmax(0,1fr)] lg:gap-8 lg:pl-20">
      <span aria-hidden="true" className={`absolute left-[3px] top-2 h-[18px] w-[18px] rounded-full border-[3px] border-[#1E1C1B] transition-[background-color,transform] duration-300 sm:left-[11px] ${active ? 'scale-125 bg-[var(--rd-lime)]' : 'bg-white'}`} />
      <div className="mb-5 flex items-baseline gap-3 lg:sticky lg:top-44 lg:mb-0 lg:block lg:self-start">
        <p aria-hidden="true" className={`rd-dot text-[44px] transition-opacity duration-300 lg:text-[92px] ${active ? '' : 'lg:opacity-30'}`}>{c.num}</p>
        <p className="text-[14px] lg:mt-3"><span className="font-medium">{c.label}</span><span className="ml-2 text-muted-foreground lg:ml-0 lg:block">{c.year}</span></p>
      </div>
      <div className="min-w-0">
        <motion.div {...reveal}>
          <h2 id={`${c.id}-title`} className="rd-display max-w-[18ch] text-[34px] sm:text-[52px]">{title}</h2>
          <div className="mt-4 max-w-[58ch] space-y-3 text-[16px] leading-relaxed text-muted-foreground">{text}</div>
        </motion.div>
        <motion.div {...reveal} className="mt-7">{children}</motion.div>
      </div>
    </li>
  );
}

/** The project history as one scroll. A DNA strand fills in down the side as you read. */
export function Storyline({ exampleHref }: { exampleHref: string }) {
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: list, offset: ['start 55%', 'end 55%'] });
  const clipPath = useTransform(scrollYProgress, v => `inset(0 0 ${(1 - v) * 100}% 0)`);
  useMotionValueEvent(scrollYProgress, 'change', () => {
    const line = window.innerHeight * 0.55;
    let on = 0;
    list.current?.querySelectorAll('[data-chapter]').forEach((el, i) => { if (el.getBoundingClientRect().top <= line) on = i; });
    setActive(on);
  });

  return (
    <section id="story" aria-label="The story" className="mx-auto max-w-6xl scroll-mt-24 pt-16 sm:pt-24">
      <nav aria-label="Story chapters" className="sticky top-[84px] z-40 mx-auto mb-14 flex w-fit gap-1 rounded-full border border-white/70 bg-white/75 p-1 shadow-[var(--rd-shadow-md)] backdrop-blur-xl sm:mb-20">
        {CHAPTERS.map((c, i) => (
          <a key={c.id} href={`#${c.id}`} aria-current={active === i ? 'step' : undefined}
            className={`inline-flex min-h-[44px] min-w-[52px] items-center justify-center rounded-full px-3 text-[13.5px] font-medium transition-colors sm:min-w-[72px] ${active === i ? 'bg-[#1E1C1B] text-white' : 'hover:bg-white'}`}>
            {c.nav}
          </a>
        ))}
      </nav>

      <div className="relative">
        <span aria-hidden="true" className="rd-strand rd-strand-off" />
        <motion.span aria-hidden="true" className="rd-strand rd-strand-on" style={{ clipPath }} />
        <ol ref={list} aria-label="Science fair projects by grade">
          <Chapter i={0} active={active === 0} title="A solar panel that follows the sun"
            text={<><p>Anthony, Joshua and I built a tracking system that keeps a solar panel pointed at the sun. It won state, and we got to take it to ISEF in Dallas as freshmen.</p><Result>1st at AZSEF · advanced to ISEF</Result></>}>
            <div className="grid items-start gap-4 sm:gap-5 md:grid-cols-2"><TeamPhoto /><SolarScene /></div>
          </Chapter>

          <Chapter i={1} active={active === 1} title="A model car that drives itself"
            text={<><p>Sophomore year I went from panels to cars and built an autonomous car model.</p><Result>3rd at AZSEF</Result></>}>
            <CarScene />
          </Chapter>

          <Chapter i={2} active={active === 2} title="A keyboard that makes electricity"
            text={<><p>Junior year was a piezoelectric keyboard. You type, and the pressure from your fingers turns into a bit of power.</p><Result>2nd at AZSEF</Result></>}>
            <KeyboardScene />
          </Chapter>

          <Chapter i={3} active={active === 3} title="A vaccine idea for pancreatic cancer"
            text={<>
              <p>For my last science fair at Gilbert Classical Academy I teamed up with Joshua and Anthony again. The idea was to put pieces of APOC1 on Qβ virus-like particles so the immune system learns to go after it. We only designed it on paper. It has never been built or tested.</p>
              <p>I also built an app to track a study like that. That app was the first OncoSync.</p>
            </>}>
            <Suspense fallback={<div className="h-[520px] rounded-[28px] bg-[#1E1C1B]" role="status" aria-label="Loading 3D model" />}><Capsid /></Suspense>
            <PosterPaper />
          </Chapter>

          <Chapter i={4} active={active === 4} title="Then I checked it on real data"
            text={<>
              <p>The first version of the app ran on made-up numbers. After the fair I rebuilt it on {DATASETS.gse62452.name}, a public dataset of real tumours, to see if APOC1 is even linked to survival.</p>
              <p className="text-foreground">In this group of patients, splitting them by APOC1 did not show a clear difference in survival.</p>
            </>}>
            <div className="rd-solid min-w-0 p-3 sm:p-5">
              <Suspense fallback={<div className="h-[520px] animate-pulse rounded-2xl bg-muted" aria-label="Loading figure" role="status" />}>
                <LandingKMFigure />
              </Suspense>
            </div>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Link to={exampleHref} className="rd-pill-dark min-h-[48px] justify-center px-6 text-[15px]">Explore example <ArrowRight size={16} aria-hidden="true" /></Link>
              <a href="#study-brief" className="rd-pill-light min-h-[48px] justify-center px-6 text-[15px]"><ClipboardList size={16} aria-hidden="true" /> Study brief</a>
            </div>
          </Chapter>
        </ol>
      </div>
    </section>
  );
}
