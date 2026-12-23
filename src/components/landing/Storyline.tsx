import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, Trophy } from 'lucide-react';
import { PosterPaper, SeniorGlance } from './PosterPaper';
import { KeyboardScene } from './StoryScenes';
import { CarScene } from './CarScene';
import { CarParts } from './CarParts';
import { DnaRail } from './DnaRail';
import { Rise } from './ScrollFx';
import { SolarScene } from './SolarScene';
import { KeyboardChart } from './KeyboardChart';
import { Clip, GlanceCard, PosterCard } from './ProjectMedia';
import { GroupSwitch, PatientGroups } from './PatientGroups';
import { DEATHS, GROUPS, PATIENTS_CHECKED, type GroupKey } from './groups';
import { YearShelf, type ShelfYear } from './YearShelf';

const Capsid = lazy(() => import('./Capsid').then(m => ({ default: m.Capsid })));
const LandingKMFigure = lazy(() => import('./LandingKM'));

const CHAPTERS: readonly (ShelfYear & { nav: string })[] = [
  { id: 'grade-9', nav: '9th', num: '09', year: '2022–23', label: 'Freshman year', short: 'Solar tracker', poster: 'poster-solar-tracker', won: '1st at AZSEF', tone: 'shelf-9' },
  { id: 'grade-10', nav: '10th', num: '10', year: '2023–24', label: 'Sophomore year', short: 'Self-driving car', poster: 'poster-solar-car', won: '3rd at AZSEF', tone: 'shelf-10' },
  { id: 'grade-11', nav: '11th', num: '11', year: '2024–25', label: 'Junior year', short: 'Power keyboard', poster: 'poster-piezo-keyboard', won: '2nd at AZSEF', tone: 'shelf-11' },
  { id: 'grade-12', nav: '12th', num: '12', year: '2025–26', label: 'Senior year', short: 'OncoSync', poster: 'poster', tone: 'shelf-12' },
  { id: 'now', nav: 'Now', num: '→', year: '2026', label: 'After the fair', short: 'Real patients', tone: 'shelf-now' },
];
const fromHash = () => CHAPTERS.findIndex(c => `#${c.id}` === window.location.hash);

/** What leads from each year into the next. */
const THEN = ['We kept the solar panel and put it on wheels.', 'Then we tried making power without the sun.', 'Three projects in, one year left.', 'We kept the app, but we had skipped a question.'];

const reveal = {
  initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 },
  viewport: { once: true }, transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] as const },
};

const Result = ({ children }: { children: React.ReactNode }) => (
  <p className="rd-chip mt-5 !pl-3"><Trophy size={14} aria-hidden="true" />{children}</p>
);

function Chapter({ i, title, hook, told, aside, children }: { i: number; title: string; hook: string; told: React.ReactNode; /** Sits to the right of the opening words on a laptop. */ aside: React.ReactNode; children: React.ReactNode }) {
  const c = CHAPTERS[i];
  return (
    <div className="relative pl-9 sm:pl-16 lg:grid lg:grid-cols-[170px_minmax(0,1fr)] lg:gap-8 lg:pl-20">
      <DnaRail />
      <div className="mb-5 flex items-baseline gap-3 lg:sticky lg:top-44 lg:mb-0 lg:block lg:self-start">
        <p aria-hidden="true" className="rd-dot text-[44px] lg:text-[92px]">{c.num}</p>
        <p className="text-[14px] lg:mt-3"><span className="font-medium">{c.label}</span><span className="ml-2 text-muted-foreground lg:ml-0 lg:block">{c.year}</span></p>
      </div>
      <div className="min-w-0">
        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
          <div>
            <h2 className="rd-display max-w-[18ch] text-[34px] sm:text-[50px]">{title}</h2>
            <motion.p {...reveal} className="mt-4 max-w-[52ch] text-[17px] leading-relaxed text-foreground">{hook}</motion.p>
            <div className="mt-3 max-w-[58ch] space-y-3 text-[16px] leading-relaxed text-muted-foreground">{told}</div>
          </div>
          {aside}
        </div>
        {children}
      </div>
    </div>
  );
}

/** Every year is laid out in the same order: the story, see it work, the details, the poster. */
const Part = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section aria-label={title} className="mt-10 sm:mt-14">
    <h3 className="mb-4 text-[24px] font-light tracking-tight sm:mb-5 sm:text-[30px]">{title}</h3>
    {children}
  </section>
);

/** What we checked after the fair, in numbers. */
const Numbers = () => (
  <dl className="rd-ink grid grid-cols-3 gap-3 rounded-[28px] p-5 sm:p-7 lg:grid-cols-1 lg:gap-6">
    {([[PATIENTS_CHECKED, 'real patients'], [DEATHS, 'deaths observed'], [GROUPS.length, 'separate groups, never mixed']] as const).map(([n, l]) => (
      <div key={l} className="flex flex-col-reverse justify-end gap-2"><dt className="text-[13px] leading-snug text-white/75 sm:text-[14px]">{l}</dt><dd className="rd-dot text-[38px] sm:text-[60px]">{n}</dd></div>
    ))}
  </dl>
);

/** The project history, one year at a time. Pick a door, or keep going with the button at the end of each year. */
export function Storyline({ exampleHref }: { exampleHref: string }) {
  const [at, setAt] = useState(() => Math.max(0, fromHash()));
  const [from, setFrom] = useState(0);
  const [stuck, setStuck] = useState(false);
  const [group, setGroup] = useState<GroupKey>('gse62452');
  const shelf = useRef<HTMLDivElement>(null), story = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const scroll = useCallback((el: HTMLElement | null) => el?.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }), [reduce]);

  const pick = useCallback((i: number) => {
    setAt(was => { setFrom(Math.sign(i - was)); return i; });
    window.history.replaceState(window.history.state, '', `#${CHAPTERS[i].id}`);
  }, []);
  /** From the end of one year to the next: straight to the top of the new one. It waits for the new year to be on the page, because a slow
   * scroll set off while the page is changing height gets dropped and leaves you at the bottom. */
  const toTop = useRef(false);
  const turn = (i: number) => { toTop.current = true; pick(i); };
  useLayoutEffect(() => {
    if (!toTop.current) return;
    toTop.current = false;
    story.current?.scrollIntoView?.({ behavior: 'instant' as ScrollBehavior, block: 'start' });
    story.current?.focus({ preventScroll: true });
  }, [at]);

  // Links to a year, like /about#grade-11
  useEffect(() => {
    const go = () => { const i = fromHash(); if (i >= 0) { pick(i); scroll(shelf.current); } };
    go();
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, [pick, scroll]);
  // The small year bar shows only once the doors have scrolled away.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !shelf.current) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: '-140px 0px 0px' });
    io.observe(shelf.current);
    return () => io.disconnect();
  }, []);

  const next = CHAPTERS[at + 1];
  return (
    <section id="story" aria-labelledby="story-title" className="mx-auto max-w-6xl scroll-mt-24 pt-16 [overflow-anchor:none] sm:pt-24">
      <div ref={shelf} className="scroll-mt-24">
        <h2 id="story-title" className="rd-display px-1 text-[34px] sm:text-[50px]">Pick a year</h2>
        <p className="mb-4 mt-1 px-1 text-[16px] text-muted-foreground sm:mb-6">Every project we did, with its poster. Open a door and the full story is right below.</p>
        <YearShelf years={CHAPTERS} value={at} onPick={pick} onRead={() => scroll(story.current)} />
      </div>

      <nav aria-label="Story chapters" className={`sticky top-[84px] z-[49] mx-auto mt-3 flex w-fit gap-1 rounded-full border border-white/70 bg-white p-1 shadow-[var(--rd-shadow-md)] transition-opacity duration-200 ${stuck ? '' : 'invisible opacity-0'}`}>
        <span aria-hidden="true" className="pointer-events-none absolute left-1/2 -top-5 -bottom-7 -z-10 w-screen -translate-x-1/2 bg-[linear-gradient(var(--rd-stage)_72%,transparent)]" />
        {CHAPTERS.map((c, i) => (
          <button key={c.id} type="button" aria-current={at === i ? 'step' : undefined} onClick={() => (i === at ? scroll(story.current) : turn(i))}
            className={`relative inline-flex min-h-[44px] min-w-[52px] items-center justify-center rounded-full px-3 text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-w-[72px] ${at === i ? 'text-white' : 'hover:bg-black/5'}`}>
            {at === i && <motion.span layoutId="story-pill" aria-hidden="true" className="absolute inset-0 rounded-full bg-[#1E1C1B]" transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }} />}
            <span className="relative">{c.nav}</span>
          </button>
        ))}
      </nav>

      <div ref={story} id="year-story" role="tabpanel" tabIndex={-1} aria-labelledby={`tab-${CHAPTERS[at].id}`} className="scroll-mt-36 pt-6 outline-none sm:pt-10">
        <motion.div key={at} initial={reduce || !from ? false : { opacity: 0, x: from * 70 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}>
          {at === 0 && <Chapter i={0} title="A solar panel that follows the sun" hook="Solar panels sit still, but the sun doesn't. So freshman year, the three of us built one that turns." told={<>
              <p>It's made of wood, and there is no computer in it. Small panels on each side run the motors until both sides get the same light.</p>
              <p>It charged a phone about 21% more than a fixed panel. It won state, and the three of us got to take it to ISEF in Dallas as freshmen.</p>
              <Result>1st at AZSEF · advanced to ISEF</Result>
            </>} aside={<GlanceCard glance={[
                ['We asked', 'Can a solar panel follow the sun without a computer?'],
                ['We built', 'A wooden tracker that turns itself, using small panels on each side.'],
                ['We found', 'It charged a phone about 21% more than a fixed panel.'],
                ['At the fair', '1st at AZSEF, then on to ISEF in Dallas.'],
              ]} />}>
            <Part title="See it work"><div className="grid gap-4 sm:gap-5 md:grid-cols-2">
              <Rise tilt={-2.5}><Clip file="solar-timelapse" width={960} height={540} label="Solar tracker time-lapse" caption="Our real tracker following the sun, sped up." steps={[
                'Four mini panels sit around the big one: left, right, top and bottom.',
                'When one side gets more light, it runs the motor that turns the panel.',
                'Once both sides match, the motor stops. The panel is facing the sun.',
              ]} /></Rise>
              <Rise tilt={2.5}><SolarScene /></Rise>
            </div></Part>
            <Part title="The poster">
              <PosterCard file="poster-solar-tracker" height={1467} title="Dual Axis Solar Tracker" alt="Dual Axis Solar Tracker poster with the build steps, phone charging results and a labelled photo of the tracker." />
            </Part>
          </Chapter>}

          {at === 1 && <Chapter i={1} title="A model car that drives itself" hook="Same three people, same solar panel. This time we wanted it to go somewhere." told={<>
              <p>It's a small car running on an Arduino. Two sensors under the front keep it on the black lane, and one on the front makes it stop when something is in the way.</p>
              <Result>3rd at AZSEF</Result>
            </>} aside={<GlanceCard glance={[
                ['We asked', 'Can a small car keep to its lane and stop by itself?'],
                ['We built', 'An Arduino car with three sensors, a solar panel and a supercapacitor.'],
                ['We found', 'It followed the black lane and stopped when something was in the way.'],
                ['At the fair', '3rd at AZSEF.'],
              ]} />}>
            <Part title="See it work"><div className="grid gap-4 sm:gap-5 md:grid-cols-2">
              <Rise tilt={-2}><Clip beside file="car-lap" width={576} height={800} label="Car driving a lap" caption="One lap with nobody steering." /></Rise>
              <Rise tilt={2}><CarScene /></Rise>
            </div></Part>
            <Part title="What's inside">
              <div className="grid gap-4 sm:gap-5 md:grid-cols-[minmax(0,.7fr)_minmax(0,1fr)]">
                <Clip beside file="car-stop" width={576} height={800} label="Car stopping for a cup" caption="It senses the cup and stops." />
                <CarParts />
              </div>
            </Part>
            <Part title="The poster">
              <PosterCard file="poster-solar-car" height={1467} title="Autonomous Eco-Drive" alt="Autonomous Eco-Drive poster with the car's parts, sensor tests, stopping distance and solar panel results." />
            </Part>
          </Chapter>}

          {at === 2 && <Chapter i={2} title="A keyboard that makes electricity" hook="The first two projects got power from the sun. This one gets it from typing." told={<>
              <p>The idea came from how lighters spark. Each key taps a small disc that makes a bit of voltage when you press it. Springs keep the discs from cracking, and a supercapacitor stores the power, same as in the car.</p>
              <Result>2nd at AZSEF</Result>
            </>} aside={<GlanceCard glance={[
                ['We asked', 'Can typing make electricity?'],
                ['We built', 'A keyboard where every key taps a small disc that makes voltage.'],
                ['We found', 'Pressing harder made more. In the speed test, 20 to 40 words a minute worked best.'],
                ['At the fair', '2nd at AZSEF.'],
              ]} />}>
            <Part title="See it work"><div className="grid gap-4 sm:gap-5 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <Rise tilt={-2}><Clip file="keyboard-demo" width={960} height={540} label="Typing on the keyboard" caption="Typing on the real one, with a voltmeter hooked up." steps={[
                'Pressing a key taps a small piezo disc.',
                'The disc makes a bit of voltage, more if you press harder.',
                'A spring softens the hit and a supercapacitor stores the power.',
              ]} /></Rise>
              <Rise tilt={2.5}><KeyboardScene /></Rise>
            </div></Part>
            <Part title="The typing test"><KeyboardChart /></Part>
            <Part title="The poster">
              <PosterCard file="poster-piezo-keyboard" height={1200} title="Sustainable EnerKey" alt="Sustainable EnerKey poster with the keyboard's parts, typing speed results and force results." />
            </Part>
          </Chapter>}

          {at === 3 && <Chapter i={3} title="One last project for all three of us" hook="By senior year we were heading in different directions. We still wanted to do one more together." told={<>
              <p>Anthony and Joshua wanted to do pre-med, and John wanted to keep going in business and tech. So we picked something that fit all of that, a vaccine idea for pancreatic cancer and an app to track the study.</p>
              <p>The idea was to put pieces of a protein called APOC1 on virus-like particles so the immune system learns to go after it. The app was the first OncoSync.</p>
              <p>We made both halves in a lab at Northern Arizona University. Gels showed the particles came out right, at about 1.5 mg/mL, and a mass test showed the APOC1 piece had the weight we expected. Joining the two and testing it in mice were the next steps, so the finished vaccine is still untested.</p>
            </>} aside={<SeniorGlance />}>
            <Part title="See the idea"><Suspense fallback={<div className="h-[520px] rounded-[28px] bg-[#1E1C1B]" role="status" aria-label="Loading 3D model" />}><Capsid /></Suspense></Part>
            <Part title="The poster"><PosterPaper /></Part>
          </Chapter>}

          {at === 4 && <Chapter i={4} title="Was the idea even right?" hook="The first app leaned on simulated patients. After the fair, John rebuilt it on real ones to check the protein we picked." told={<>
              <p>We ran the same test on {PATIENTS_CHECKED} patients in six separate groups. None of them shows a clear link between APOC1 and how long people lived. That doesn't rule it out, but we can't say the target makes sense yet.</p>
            </>} aside={<Numbers />}>
            <Part title="What we found"><Rise><PatientGroups /></Rise></Part>
            <Part title="The survival curves">
              <GroupSwitch value={group} onChange={setGroup} />
              <div className="rd-solid mt-4 min-w-0 p-3 sm:p-5">
                <Suspense fallback={<div className="h-[520px] animate-pulse rounded-2xl bg-muted" aria-label="Loading figure" role="status" />}>
                  <LandingKMFigure group={group} />
                </Suspense>
              </div>
            </Part>
            <div className="mt-5"><Link to={exampleHref} className="rd-pill-dark min-h-[48px] justify-center px-6 text-[15px]">Try it in the app <ArrowRight size={16} aria-hidden="true" /></Link></div>
          </Chapter>}
        </motion.div>
        <div className="mt-12 flex gap-3 sm:mt-16">
          {at > 0 && <button type="button" aria-label={`Back to ${CHAPTERS[at - 1].label}`} onClick={() => turn(at - 1)} className="grid w-16 shrink-0 place-items-center rounded-[28px] bg-white/70 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-24"><ArrowLeft size={22} aria-hidden="true" /></button>}
          {next && (
            <button type="button" onClick={() => turn(at + 1)} className="group flex min-h-[96px] min-w-0 flex-1 items-center justify-between gap-4 rounded-[28px] bg-[#1E1C1B] px-6 py-5 text-left text-white transition-colors hover:bg-[var(--rd-lime)] hover:text-[#1E1C1B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:px-8">
              <span><span className="block text-[14px] opacity-75">{THEN[at]}</span><span className="text-[22px] font-light tracking-tight sm:text-[30px]">Next, {next.label.toLowerCase()}</span></span>
              <ArrowRight size={26} strokeWidth={1.5} aria-hidden="true" className="shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
            </button>
          )}
          {!next && (
            <a href="#study-brief" className="group flex min-h-[96px] min-w-0 flex-1 items-center justify-between gap-4 rounded-[28px] bg-[#1E1C1B] px-6 py-5 text-white transition-colors hover:bg-[var(--rd-lime)] hover:text-[#1E1C1B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:px-8">
              <span><span className="block text-[14px] opacity-75">That's how we got here.</span><span className="text-[22px] font-light tracking-tight sm:text-[30px]">Now the study itself</span></span>
              <ArrowDown size={26} strokeWidth={1.5} aria-hidden="true" className="shrink-0 transition-transform group-hover:translate-y-1 motion-reduce:transition-none" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
