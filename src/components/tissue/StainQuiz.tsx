import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Microscope, RotateCcw, X } from 'lucide-react';
import { stainedShare } from '@/lib/stain';
import { QUIZ } from '@/data/tissue';
import { TissueLens, ZoomButtons, useLensSize } from './TissueLens';
import { useSlide } from './useStain';

const photo = (i: number) => `/tissue/quiz/${QUIZ[i].id}.webp`;
const cheer = (n: number) => (n === QUIZ.length ? 'You got every one.' : n >= 4 ? 'Pretty good eye.' : 'The brown is easy to see. Knowing which cells it belongs to is the hard part.');

/** Six real samples. Look through the magnifier, make the call, then see what the pathologist said. */
export function StainQuiz() {
  const [round, setRound] = useState(-1), [calls, setCalls] = useState<boolean[]>([]), [zoom, setZoom] = useState(2);
  const lens = useLensSize(0.2);
  const next = useRef<HTMLButtonElement>(null), title = useRef<HTMLHeadingElement>(null);
  const playing = round >= 0 && round < QUIZ.length, done = round === QUIZ.length;
  const q = playing ? QUIZ[round] : null, answered = playing && calls.length > round, right = !!q && answered && calls[round] === q.found;
  const { slide, loading, error } = useSlide(playing ? photo(round) : null);
  const share = slide && !loading ? stainedShare(slide.map) : null, score = calls.filter((c, i) => c === QUIZ[i].found).length;

  useEffect(() => { if (playing && round + 1 < QUIZ.length) new Image().src = photo(round + 1); }, [playing, round]);
  useEffect(() => { if (answered) next.current?.focus({ preventScroll: true }); }, [answered]);
  const go = (r: number) => { if (r === 0) setCalls([]); setRound(r); setZoom(2); title.current?.focus({ preventScroll: true }); };
  const big = 'rd-pill-light inline-flex min-h-[52px] items-center justify-center gap-2 px-6 text-[15px]';

  return (
    <section aria-labelledby="quiz-title" className="overflow-hidden rounded-[28px] bg-[#12111A] p-5 text-white sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id="quiz-title" ref={title} tabIndex={-1} className="text-[24px] font-light tracking-tight outline-none">Can you read it like a pathologist?</h2>
          <p className="mt-1.5 max-w-[60ch] text-[14px] text-white/70">Six real tumour samples. Look for brown inside the tumour cells, then make the call.</p>
        </div>
        {round >= 0 && (
          <ol aria-label="Your answers so far" className="flex gap-1.5 pt-2">
            {QUIZ.map((s, i) => {
              const c = calls[i], hit = c === s.found;
              return <li key={s.id} aria-label={`Sample ${i + 1}: ${c === undefined ? 'not answered' : hit ? 'right' : 'wrong'}`} className={`grid h-6 w-6 place-items-center rounded-full text-[#12111A] ${c === undefined ? (i === round ? 'ring-2 ring-white' : 'bg-white/15') : hit ? 'bg-[var(--rd-lime)]' : 'bg-[#FF8A5C]'}`}>{c !== undefined && (hit ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />)}</li>;
            })}
          </ol>
        )}
      </div>

      {round < 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-5">
          <button type="button" onClick={() => go(0)} className={`${big} !bg-[var(--rd-lime)] !text-[#1E1C1B]`}><Microscope size={17} aria-hidden="true" />Start</button>
          <span aria-hidden="true" className="grid min-w-[240px] flex-1 grid-cols-6 gap-2 sm:gap-4">
            {QUIZ.map((s, i) => <img key={s.id} src={photo(i)} alt="" loading="lazy" className="aspect-square w-full rounded-full object-cover ring-1 ring-white/20" />)}
          </span>
        </div>
      )}

      {q && (
        <div className="mt-6 grid items-center gap-6 md:grid-cols-[minmax(0,460px)_minmax(0,1fr)] md:gap-10">
          <div className="rounded-full bg-[#08080B]">
            <TissueLens slide={loading ? null : slide} stain={answered} lens={lens} zoom={zoom} onZoom={setZoom} label={`Tumour sample ${round + 1} of ${QUIZ.length}, stained for APOC1.`}>
              {(loading || error) && <p role="status" className="absolute inset-0 grid place-items-center p-12 text-center text-[14px] text-white/75">{error ? 'This photo didn\'t load. You can still skip to the next one.' : 'Getting the sample…'}</p>}
            </TissueLens>
          </div>
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-3"><p className="text-[13.5px] text-white/70">Sample {round + 1} of {QUIZ.length}</p><ZoomButtons zoom={zoom} onZoom={setZoom} /></div>
            {!answered ? (
              <>
                <p className="mt-4 text-[22px] font-light leading-snug">Did the pathologist find APOC1 in the tumour cells?</p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button type="button" disabled={loading} onClick={() => setCalls([...calls, true])} className={`${big} !bg-white !text-[#1E1C1B] disabled:opacity-50`}>Yes</button>
                  <button type="button" disabled={loading} onClick={() => setCalls([...calls, false])} className={`${big} !border-white/30 !bg-white/10 !text-white disabled:opacity-50`}>No</button>
                </div>
              </>
            ) : (
              <>
                <div role="status">
                  <p className={`mt-4 text-[26px] font-light ${right ? 'text-[var(--rd-lime)]' : 'text-[#FFA581]'}`}>{right ? 'Same as the pathologist.' : 'The pathologist disagreed.'}</p>
                  <p className="mt-2 text-[15px]">{q.name} · {q.person}. Read as <b className="font-medium">{q.reading.toLowerCase()}</b>.</p>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-white/75">{q.why}{share !== null && ` ${Math.round(share * 100)}% of the tissue in this photo measured brown.`}</p>
                </div>
                <p className="mt-3 text-[13px] text-white/60">The magnifier now shows only the stain.</p>
                <button ref={next} type="button" onClick={() => go(round + 1)} className={`${big} mt-5 w-full !bg-[var(--rd-lime)] !text-[#1E1C1B] sm:w-auto`}>{round + 1 === QUIZ.length ? 'See my score' : 'Next sample'}<ArrowRight size={16} aria-hidden="true" /></button>
              </>
            )}
          </div>
        </div>
      )}

      {done && (
        <div role="status" className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-4">
          <p className="rd-dot text-[84px] text-[var(--rd-lime)]">{score}/{QUIZ.length}</p>
          <p className="max-w-[40ch] pb-2 text-[16px] leading-snug">{cheer(score)}</p>
          <button type="button" onClick={() => go(0)} className={`${big} !border-white/30 !bg-white/10 !text-white`}><RotateCcw size={16} aria-hidden="true" />Play again</button>
        </div>
      )}
      {round >= 0 && <p className="mt-6 text-[12.5px] text-white/60">Photos and readings from the Human Protein Atlas, CC BY 4.0. A reading covers all of that patient's photos, not just this one.</p>}
    </section>
  );
}
