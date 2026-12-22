import { geoSummary as geo } from '@/data/gse62452';
import { ArrowUpRight, ChartSpline, BookOpen, Sparkles, Database, type LucideIcon } from 'lucide-react';
import { VlpClay, CountUp } from '@/components/rd/Clay';
import { GlassOrb } from '@/components/rd/Glass';
import { useDefaultKM } from '@/components/landing/LandingKMText';
import { SectionHead, RevealGrid, RevealItem } from '@/components/rd/Section';

interface OverviewProps { setTab: (tab: number) => void }

const KMSpark = ({ chart }: { chart: { t: number; high: number; low: number }[] }) => {
  if (!chart.length) return null;
  const W = 320, H = 96, tMax = chart[chart.length - 1].t || 1;
  const path = (k: 'high' | 'low') => chart.map((d, i) => {
    const x = (d.t / tMax) * W, y = 4 + (1 - d[k]) * (H - 8);
    return `${i ? 'H' : 'M'}${x.toFixed(1)}${i ? ` V${y.toFixed(1)}` : ` ${y.toFixed(1)}`}`;
  }).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="rd-draw w-full h-[96px]" aria-hidden="true">
      {[0.25, 0.5, 0.75].map(f => <line key={f} x1="0" x2={W} y1={4 + f * (H - 8)} y2={4 + f * (H - 8)} stroke="rgba(30,28,27,.12)" strokeDasharray="1 5" strokeLinecap="round" />)}
      <path d={path('low')} fill="none" stroke="rgba(30,28,27,.35)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      <path d={path('high')} fill="none" stroke="var(--rd-s1)" strokeWidth="2.25" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};

const days = (d: number | null) => (d == null ? 'not reached' : `${Math.round(d / 30.44)} mo`);

/** Secondary to the question: the p-value sits on a neutral chip and is smaller than the cohort size. */
const ResultCard = ({ onOpen }: { onOpen: () => void }) => {
  const r = useDefaultKM();
  const ns = r ? r.logRank.p >= 0.05 : true;
  return (
    <article aria-labelledby="ov-result" className="rd-solid rd-lift flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="ov-result" className="rd-dot-label text-[22px] leading-[1.05]">Result<br />so far</h2>
          <p className="text-[12.5px] text-muted-foreground mt-2">High vs low APOC1 · median split</p>
        </div>
        <button type="button" onClick={onOpen} aria-label="Open the survival analysis" className="rd-round-btn"><ArrowUpRight size={17} aria-hidden="true" /></button>
      </div>
      {r && <div className="mt-4"><KMSpark chart={r.chart} /></div>}
      {r && (
        <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-3 bg-[var(--rd-s1)]" />High (n {r.highN}) · median {days(r.medianHigh)}</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-3 bg-foreground/35" />Low (n {r.lowN}) · median {days(r.medianLow)}</span>
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="rd-pchip">p = {r ? r.logRank.p.toFixed(3) : '…'}{ns ? ' · not significant' : ''}</span>
        {r && <span className="rd-pchip">HR {r.hrGroup.toFixed(2)} · 95% CI {r.hrGroupCI[0].toFixed(2)}–{r.hrGroupCI[1].toFixed(2)}</span>}
      </div>
      <p className="mt-auto pt-4 text-[12.5px] leading-relaxed text-muted-foreground">
        {ns ? 'No clear survival difference in this cohort. ' : ''}One exploratory cutpoint, no covariate adjustment. Not vaccine, safety or trial evidence.
      </p>
    </article>
  );
};

const Note = ({ title, items, tone }: { title: string; items: string[]; tone: 'glass' | 'ink' }) => (
  <article className={`${tone === 'ink' ? 'rd-ink' : 'rd-glass'} rd-lift h-full p-5 sm:p-6`}>
    <h2 className="rd-dot-label text-[20px]">{title}</h2>
    <ol className="mt-4 space-y-3">
      {items.map((t, i) => (
        <li key={i} className="flex gap-3 text-[14px] leading-relaxed">
          <span className={`mt-0.5 grid h-6 min-w-6 place-items-center rounded-full text-[11px] font-semibold ${tone === 'ink' ? 'bg-white/15' : 'bg-[var(--rd-lime)] text-[#1E1C1B]'}`}>{i + 1}</span>
          <span className={tone === 'ink' ? 'text-white/85' : ''}>{t}</span>
        </li>
      ))}
    </ol>
  </article>
);

const ScreenRow = ({ icon: Icon, title, desc, onClick }: { icon: LucideIcon; title: string; desc: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="group rd-glass !rounded-full flex w-full items-center gap-3 p-2 pr-2.5 text-left min-h-[64px] transition-shadow hover:!shadow-[var(--rd-shadow-lg)]">
    <span className="grid place-items-center h-12 w-12 shrink-0 rounded-full bg-white/80"><Icon size={18} strokeWidth={1.75} aria-hidden="true" /></span>
    <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{title}</span><span className="block truncate text-[12.5px] text-muted-foreground">{desc}</span></span>
    <span className="rd-round-btn"><ArrowUpRight size={17} aria-hidden="true" /></span>
  </button>
);

const Overview = ({ setTab }: OverviewProps) => {
  const r = useDefaultKM();
  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 01: the question and the one result, side by side. */}
      <SectionHead num="01" title="The question" sub="and what the data says" />
      <RevealGrid className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        <RevealItem className="lg:col-span-8">
          <section aria-labelledby="ov-question" className="rd-blob rd-blob-aurora h-full p-6 sm:p-9 flex flex-col min-h-[360px]">
            <div className="flex items-start justify-between gap-4">
              <p className="rd-chip !bg-white/20 !border-white/30 !text-white"><span className="rd-chip-dot">?</span>The study question</p>
              <GlassOrb size={92} className="hidden sm:block -mt-2 -mr-1 rd-orb-float" />
            </div>
            <h2 id="ov-question" className="rd-display mt-6 text-[30px] sm:text-[42px] max-w-[18ch]">
              Do pancreatic tumours with more APOC1 <span className="text-white/75">mean shorter survival?</span>
            </h2>
            <div className="mt-auto pt-8 grid grid-cols-3 gap-3 sm:gap-6 max-w-[560px]">
              {[[geo.eligible, 'tumours with follow-up'], [geo.events, 'deaths observed'], [geo.censored, 'still alive at last check']].map(([v, l]) => (
                <div key={l as string}>
                  <p className="rd-dot text-[44px] sm:text-[64px]"><CountUp value={v as number} /></p>
                  <p className="mt-2 text-[12px] sm:text-[13px] text-white/85 leading-snug">{l}</p>
                </div>
              ))}
            </div>
          </section>
        </RevealItem>
        <RevealItem className="lg:col-span-4"><ResultCard onOpen={() => setTab(3)} /></RevealItem>
      </RevealGrid>

      {/* 02: context, findings and next steps as four equal cards. */}
      <SectionHead num="02" title="What we know" sub="data, findings, next steps" />
      <RevealGrid className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <RevealItem>
          <article className="rd-ink rd-lift h-full p-5 sm:p-6 relative overflow-hidden">
            <p className="rd-eyebrow flex items-center gap-2"><Database size={14} aria-hidden="true" />Dataset</p>
            <p className="rd-dot-label text-[26px] mt-3">GSE62452</p>
            <p className="text-[13px] text-white/75 mt-2 leading-relaxed">Pancreatic tumour and adjacent tissue arrays from NCBI GEO. Public, de-identified, real.</p>
            <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
              {[[geo.tumors, 'tumours'], [geo.adjacent, 'adjacent'], [geo.genes, 'genes']].map(([v, l]) => (
                <div key={l as string} className="rounded-2xl bg-white/10 py-3"><dd className="rd-dot text-[24px]">{v}</dd><dt className="text-[11px] text-white/70 mt-1">{l}</dt></div>
              ))}
            </dl>
          </article>
        </RevealItem>
        <RevealItem><Note tone="glass" title="What I found" items={[
          r && r.logRank.p >= 0.05 ? `At the median split the curves do not separate clearly (log-rank p ${r.logRank.p.toFixed(2)}).` : 'See the survival screen for the current split.',
          r ? `High APOC1 had a hazard ratio of ${r.hrGroup.toFixed(2)}, but the 95% interval runs from ${r.hrGroupCI[0].toFixed(2)} to ${r.hrGroupCI[1].toFixed(2)}, so it could be no effect.` : 'Hazard ratio loading.',
          `${geo.eligible} patients is a small cohort. One dataset cannot settle this either way.`,
        ]} /></RevealItem>
        <RevealItem>
          <section aria-labelledby="ov-concept" className="rd-blob rd-blob-dusk rd-lift h-full p-5 sm:p-6 relative min-h-[240px]">
            <p className="rd-chip !bg-white/15 !border-white/25 !text-white"><span className="rd-chip-dot">!</span>Concept only</p>
            <h2 id="ov-concept" className="mt-4 text-[20px] font-medium leading-snug max-w-[16ch]">Why APOC1: a vaccine idea</h2>
            <p className="mt-2 text-[13px] text-white/80 leading-relaxed max-w-[30ch]">A Qβ virus-like particle that trains the immune system against APOC1. Never built or tested. Nothing here measures a vaccine effect.</p>
            <VlpClay size={110} className="absolute -right-3 -bottom-2 opacity-95 rd-orb-float" />
          </section>
        </RevealItem>
        <RevealItem><Note tone="glass" title="What's next" items={[
          'Repeat the test in a second, independent cohort.',
          'Fix the cutpoint before looking, not after.',
          'Adjust for stage and age where the data have them.',
        ]} /></RevealItem>
      </RevealGrid>

      {/* 03: where to go from here. */}
      <SectionHead num="03" title="Go deeper" sub="pick a screen" />
      <RevealGrid className="grid gap-3 sm:grid-cols-3">
        <RevealItem><ScreenRow icon={ChartSpline} title="Survival analysis" desc="Curves, log-rank, Cox, cutoffs" onClick={() => setTab(3)} /></RevealItem>
        <RevealItem><ScreenRow icon={BookOpen} title="Methods & sources" desc="Data, statistics, limitations" onClick={() => setTab(10)} /></RevealItem>
        <RevealItem><ScreenRow icon={Sparkles} title="Start here" desc="Practice tasks with made-up records" onClick={() => setTab(11)} /></RevealItem>
      </RevealGrid>
    </div>
  );
};

export default Overview;
