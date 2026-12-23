import { useEffect, useRef, useState } from 'react';
import { Flame, ImageUp, Layers, MapPin, RotateCcw, SearchCheck, SquareSplitHorizontal, X } from 'lucide-react';
import { DEFAULT_CUTOFF, brownestSpot, stainedShare } from '@/lib/stain';
import { HPA_URL, TISSUE_PATIENTS, TISSUE_SAMPLES, rankAgreement, typicalShare } from '@/data/tissue';
import { LightField } from '@/components/rd/LightField';
import { PatientPlot } from './PatientPlot';
import { StainQuiz } from './StainQuiz';
import { StainSplit } from './StainSplit';
import { REACH, TissueLens, ZoomButtons, useLensSize, type LensHandle } from './TissueLens';
import { lensCircle, useDetail, useSlide } from './useStain';

const pct = (v: number | null) => (v === null ? '--' : `${Math.round(v * 100)}%`);
const WARN = {
  grey: 'This looks black and white, like a CT, MRI or X-ray. There is no APOC1 stain in it, so the brown number means nothing.',
  pink: 'This looks like a pink and purple H&E slide. That stain does not show APOC1, so the brown number means nothing.',
  empty: 'I can barely find any tissue in this photo.',
};

type View = 'lens' | 'split' | 'whole';
const VIEWS: [string, View, typeof Layers][] = [['Lens', 'lens', SearchCheck], ['Split', 'split', SquareSplitHorizontal], ['Whole', 'whole', Layers]];
const SIZES: [string, string, number][] = [['S', 'Small', 0.13], ['M', 'Medium', 0.18], ['L', 'Large', 0.24]];
const MAX_PINS = 6;
interface Pin { n: number; x: number; y: number; zoom: number; size: number; pick: number; image: string }

const seg = (on: boolean) => `min-h-[44px] rounded-full px-3.5 text-[13.5px] font-medium ${on ? 'bg-white text-[#1E1C1B]' : 'text-white/80 hover:text-white'}`;
const group = 'flex shrink-0 rounded-full bg-white/10 ring-1 ring-white/15';

const TissueScreen = () => {
  const [picked, setPicked] = useState(0), [file, setFile] = useState<{ url: string; name: string } | null>(null), [problem, setProblem] = useState('');
  const [cutoff, setCutoff] = useState(DEFAULT_CUTOFF), [view, setView] = useState<View>('lens'), [under, setUnder] = useState<number | null>(null), [over, setOver] = useState(false);
  const [zoom, setZoom] = useState(2), [pick, setPick] = useState(0.18), size = useLensSize(pick), [stain, setStain] = useState(true), [pins, setPins] = useState<Pin[]>([]), [note, setNote] = useState('');
  useEffect(() => setNote(''), [picked, file, cutoff]);
  const input = useRef<HTMLInputElement>(null), lens = useRef<LensHandle>(null), viewer = useRef<HTMLDivElement>(null);
  const sample = file ? null : TISSUE_SAMPLES[picked];
  const { slide, error, loading } = useSlide(file ? file.url : `/tissue/${sample!.id}.webp`);
  const detail = useDetail(sample && slide && !loading ? `/tissue/hi/${sample.id}.webp` : null);
  const total = slide ? stainedShare(slide.map, cutoff) : null;
  const standard = Math.abs(cutoff - DEFAULT_CUTOFF) < 0.001;
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);

  const take = (f?: File) => {
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) return setProblem('That needs to be a PNG, JPG or WebP photo.');
    if (f.size > 40e6) return setProblem('That photo is over 40 MB. Try a smaller export.');
    setProblem(''); setPins([]); setFile({ url: URL.createObjectURL(f), name: f.name });
  };

  const label = file ? `Your photo, ${file.name}` : `${sample!.name}, stained for APOC1. Pathologist reading: ${sample!.reading}.`;
  const ready = !!slide && !loading;
  const pin = () => {
    const at = lens.current?.snapshot();
    if (at) setPins(p => [...p, { ...at, n: (p[p.length - 1]?.n ?? 0) + 1, zoom, size, pick }]);
  };
  const back = (p: Pin) => {
    setZoom(p.zoom); setPick(p.pick); lens.current?.goTo(p.x, p.y);
    viewer.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const hunt = () => {
    if (!slide) return;
    const side = Math.max(slide.w, slide.h), spot = brownestSpot(slide.map, cutoff, lensCircle(slide, 0, 0, size, zoom).r, side * REACH);
    if (!spot) return setNote('No brown past the cutoff in this one.');
    setNote(''); lens.current?.goTo((spot.x + (side - slide.w) / 2) / side, (spot.y + (side - slide.h) / 2) / side);
  };
  const cover = (loading || error) && <p role="status" className="pointer-events-none absolute inset-0 z-[3] grid place-items-center p-12 text-center text-[14px] text-white/75">{error ? 'I couldn\'t open that photo. Try another one.' : 'Reading the stain…'}</p>;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
        <section aria-label="Tissue viewer" onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}
          className={`relative isolate overflow-hidden rounded-[28px] bg-[#0A0A0E] p-4 text-white sm:p-6 ${over ? 'ring-4 ring-[var(--rd-lime)]' : ''}`}>
          <LightField look="eclipse" className="-z-[1] opacity-70" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="View" className={group}>
              {VIEWS.map(([l, v, Icon]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`flex items-center gap-2 ${seg(view === v)}`}><Icon size={15} aria-hidden="true" className="max-[374px]:hidden" />{l}</button>)}
            </div>
            <p className="ml-auto flex items-center gap-2 text-right text-[12.5px] leading-tight text-white/70">{view === 'split' ? 'whole sample' : 'under the lens'}<span className="rd-dot text-[26px] text-[var(--rd-lime)]">{pct(view === 'split' ? total : under)}</span></p>
          </div>
          <div ref={viewer} className="mx-auto mt-3 max-w-[600px] scroll-mt-24">
            <div className="rounded-full bg-[#08080B]">
              {view === 'split' ? <StainSplit slide={slide} cutoff={cutoff} label={label}>{cover}</StainSplit> : (
                <TissueLens ref={lens} slide={slide} detail={detail} cutoff={cutoff} whole={view === 'whole'} stain={stain} lens={size} zoom={zoom} onZoom={setZoom} onRead={setUnder} label={label}>
                  {pins.map(p => <span key={p.n} aria-hidden="true" className="pointer-events-none absolute grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[var(--rd-lime)] text-[12px] font-semibold text-[#1E1C1B] shadow-[0_0_0_2px_#0A0A0E]" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}>{p.n}</span>)}
                  {cover}
                </TissueLens>
              )}
            </div>
          </div>
          {view === 'split' ? <p className="mt-4 text-center text-[13px] text-white/70">Photo on the left, stain on the right. Drag the line.</p> : (
            <>
              <p className="mt-4 text-center text-[13px] text-white/70"><span className="hidden [@media(hover:hover)]:inline">Move your cursor to look around. Click to hold the magnifier still, click again to let go.</span><span className="[@media(hover:hover)]:hidden">Drag the magnifier, or tap a spot to send it there. Pinch to zoom.</span></p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <ZoomButtons zoom={zoom} onZoom={setZoom} />
                <div role="group" aria-label="Magnifier size" className={group}>{SIZES.map(([l, name, v]) => <button key={l} type="button" aria-label={name} aria-pressed={pick === v} onClick={() => setPick(v)} className={`min-w-[44px] ${seg(pick === v)}`}>{l}</button>)}</div>
                <div role="group" aria-label="What the magnifier shows" className={group}>{([['Stain only', true], ['Real colour', false]] as const).map(([l, v]) => <button key={l} type="button" aria-pressed={stain === v} onClick={() => setStain(v)} className={seg(stain === v)}>{l}</button>)}</div>
                <button type="button" disabled={!ready} onClick={hunt} className={`${group} items-center gap-2 disabled:opacity-40 ${seg(false)}`}><Flame size={15} aria-hidden="true" />Find the brownest spot</button>
                <button type="button" disabled={!ready || pins.length >= MAX_PINS} onClick={pin} className={`${group} items-center gap-2 disabled:opacity-40 ${seg(false)}`}><MapPin size={15} aria-hidden="true" />{pins.length >= MAX_PINS ? 'Six pins is the max' : 'Pin this spot'}</button>
              </div>
              {note && <p role="status" className="mt-2 text-center text-[13px] text-white">{note}</p>}
              {pins.length > 0 && slide && (
                <ul aria-label="Pinned spots" className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
                  {pins.map(p => {
                    const share = pct(stainedShare(slide.map, cutoff, lensCircle(slide, p.x, p.y, p.size, p.zoom)));
                    return (
                      <li key={p.n} className="relative">
                        <button type="button" aria-label={`Go to pin ${p.n}, ${share} brown`} onClick={() => back(p)} className="block w-full rounded-2xl p-1 text-center hover:bg-white/10">
                          <img src={p.image} alt="" className="mx-auto aspect-square w-full max-w-[84px] rounded-full ring-2 ring-white/40" />
                          <span className="mt-1.5 block text-[12.5px] tabular-nums"><b className="font-medium text-[var(--rd-lime)]">{p.n}</b> · {share}</span>
                        </button>
                        <button type="button" aria-label={`Remove pin ${p.n}`} onClick={() => setPins(list => list.filter(o => o.n !== p.n))} className="absolute -right-2 -top-2 grid h-11 w-11 place-items-center"><span className="grid h-6 w-6 place-items-center rounded-full bg-white text-[#1E1C1B]"><X size={13} aria-hidden="true" /></span></button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
          <label className="mt-4 block text-[13px]">
            <span className="flex items-center justify-between"><span>How brown counts as stained</span><span className="flex items-center gap-2 tabular-nums"><b className="font-medium">{cutoff.toFixed(2)}</b></span></span>
            <input type="range" min={0.08} max={0.6} step={0.01} value={cutoff} onChange={e => setCutoff(+e.target.value)} className="mt-1 h-11 w-full accent-[#DDF247]" />
          </label>
          <div className="flex min-h-[44px] items-center justify-between gap-3 text-[12.5px] text-white/65"><span>Left counts faint brown. Right only counts dark brown.</span>{!standard && <button type="button" onClick={() => setCutoff(DEFAULT_CUTOFF)} className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap pl-3 text-white"><RotateCcw size={14} aria-hidden="true" />Reset</button>}</div>
        </section>

        <div className="flex flex-col gap-5">
          <section aria-labelledby="pick-title" className="rd-glass p-5 sm:p-6">
            <h2 id="pick-title" className="text-[20px] font-light tracking-tight">Pick a sample</h2>
            <ul className="mt-4 grid grid-cols-4 gap-2 sm:gap-3">
              {TISSUE_SAMPLES.map((t, i) => {
                const on = !file && picked === i;
                return (
                  <li key={t.id}>
                    <button type="button" aria-pressed={on} onClick={() => { setPicked(i); setFile(null); setPins([]); setProblem(''); }} className="group w-full text-center">
                      <span className={`block overflow-hidden rounded-full bg-white p-1 transition-shadow ${on ? 'shadow-[0_0_0_3px_#1E1C1B]' : 'shadow-[0_0_0_1px_rgba(30,28,27,.12)] group-hover:shadow-[0_0_0_2px_rgba(30,28,27,.4)]'}`}><img src={`/tissue/${t.id}.webp`} alt="" loading="lazy" className="aspect-square w-full rounded-full object-cover" /></span>
                      <span className={`mt-2 block text-[12px] leading-tight ${on ? 'font-medium' : 'text-muted-foreground'}`}>{t.short}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" onClick={() => input.current?.click()} className="rd-pill-light mt-5 flex w-full items-center justify-center gap-2 px-5 text-[14px]"><ImageUp size={16} aria-hidden="true" />{file ? 'Try another photo' : 'Use your own slide photo'}</button>
            <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-label="Slide photo" onChange={e => { take(e.target.files?.[0]); e.target.value = ''; }} />
            <p className="mt-2 text-[12.5px] text-muted-foreground">It stays in this browser. Nothing gets uploaded.</p>
            {problem && <p role="alert" className="mt-2 text-[13px] font-medium text-[#A32A12]">{problem}</p>}
          </section>

          <section aria-labelledby="read-title" className="rd-glass flex flex-1 flex-col p-5 sm:p-6">
            <h2 id="read-title" className="text-[13px] text-muted-foreground">{sample ? `${sample.name} · ${sample.person}` : file!.name}</h2>
            <p className="mt-2 flex items-end gap-3"><span className="rd-dot text-[68px] sm:text-[84px]">{pct(total)}</span><span className="pb-2 text-[14px] leading-tight">of the tissue<br />is brown</span></p>
            {slide?.warning && file && <p role="alert" className="mt-3 rounded-2xl bg-[#FBE3D8] p-3 text-[13.5px] text-[#7A230F]">{WARN[slide.warning]}</p>}
            {sample ? (
              <>
                <p className="mt-4 text-[15px]">Pathologist said <b className="font-medium">{sample.reading.toLowerCase()}</b>.</p>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{sample.note}</p>
              </>
            ) : <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">Look at where the brown is. Brown inside the tumour cells is what counts. Brown in blood or empty gaps does not.</p>}
            <div className="mt-auto pt-6">
              <h3 className="border-t border-foreground/10 pt-5 text-[14px] font-medium">How brown is a typical tumour?</h3>
              <dl className="mt-3 space-y-3">
                {typicalShare.map(t => (
                  <div key={t.reading} className="grid grid-cols-[112px_minmax(0,1fr)_40px] items-center gap-3 text-[13px]">
                    <dt className="leading-tight">{t.reading}<span className="block text-[12px] text-muted-foreground">{t.n} {t.n === 1 ? 'patient' : 'patients'}</span></dt>
                    <dd aria-hidden="true" className="relative h-3 rounded-full bg-black/[.06]"><span className="absolute inset-y-0 left-0 rounded-full bg-[#8A5A3C]" style={{ width: `${t.share * 100}%` }} />{standard && total !== null && <span className="absolute -inset-y-1.5 w-0.5 bg-[#3F51C8] transition-[left] duration-300 motion-reduce:transition-none" style={{ left: `${total * 100}%` }} />}</dd>
                    <dd className="text-right tabular-nums">{pct(t.share)}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">{standard ? 'Grouped by what the pathologist said. The blue line is this photo.' : 'Measured at the 0.20 cutoff. Reset it to compare this photo.'}</p>
            </div>
          </section>
        </div>
      </div>

      <StainQuiz />

      <div className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
        <section aria-labelledby="plot-title" className="rd-glass p-5 sm:p-7">
          <h2 id="plot-title" className="text-[24px] font-light tracking-tight">Where it lands next to {TISSUE_PATIENTS.length} real patients</h2>
          <p className="mb-5 mt-1.5 text-[14px] text-muted-foreground">{standard ? 'Each dot is one person. The rows are what a pathologist said.' : 'The dots were measured at 0.20. Reset the cutoff to compare this photo.'}</p>
          <PatientPlot share={standard ? total : null} />
        </section>
        <section aria-labelledby="limit-title" className="rd-ink flex flex-col p-5 sm:p-7">
          <h2 id="limit-title" className="text-[24px] font-light tracking-tight">What this can't do</h2>
          <ul className="mt-4 flex grow flex-col justify-between gap-3.5 text-[14.5px] leading-relaxed text-white/80">
            <li><b className="font-medium text-white">It only reads APOC1 stains.</b> The slide has to be stained with an APOC1 antibody that turns brown. A CT, an MRI or a normal pink H&amp;E slide won't show APOC1.</li>
            <li><b className="font-medium text-white">It finds brown, not tumour.</b> Blood plasma has APOC1 in it too. Pick the tricky pancreas sample to see how that can fool it.</li>
            <li><b className="font-medium text-white">It won't say yes or no.</b> A tumour the pathologist called stained came out browner than one they didn't {Math.round(rankAgreement() * 100)} times out of 100. That's decent, but it isn't a diagnosis.</li>
            <li><b className="font-medium text-white">This is one antibody.</b> Not detected here doesn't prove there's zero APOC1 in the tumour.</li>
          </ul>
          <p className="mt-5 text-[12.5px] text-white/65">Photos and readings: <a className="underline underline-offset-2" href={HPA_URL} target="_blank" rel="noreferrer">Human Protein Atlas</a>, CC BY 4.0, shrunk for the web. Not for clinical use.</p>
        </section>
      </div>
    </div>
  );
};

export default TissueScreen;
