import { useState } from 'react';
import { Move } from 'lucide-react';
import { TISSUE_SAMPLES } from '@/data/tissue';
import { TissueLens, ZoomButtons, useLensSize } from './TissueLens';
import { useDetail, useSlide } from './useStain';

const TICKS = 90;
const PICKS = [
  { s: TISSUE_SAMPLES.find(t => t.short === 'Liver')!, say: 'The pathologist read this one as high.' },
  { s: TISSUE_SAMPLES.find(t => t.short === 'Pancreas')!, say: 'The pathologist found no APOC1 in the tumour cells.' },
];

/** The home page centrepiece: a real tumour sample inside a dial. The dial fills with how much of the lens is brown. */
export function TissueDial({ disc }: { disc: React.RefObject<HTMLDivElement> }) {
  const [on, setOn] = useState(0), [share, setShare] = useState<number | null>(null), [zoom, setZoom] = useState(2), [near, setNear] = useState(false);
  const { s, say } = PICKS[on], lens = useLensSize(0.2);
  const { slide, error } = useSlide(`/tissue/${s.id}.webp`);
  const detail = useDetail(near ? `/tissue/hi/${s.id}.webp` : null); // the big copy only loads once someone reaches for it
  const lit = Math.round((share ?? 0) * TICKS);
  return (
    <div className="mx-auto w-full max-w-[350px] sm:max-w-[470px]">
      <div className="relative grid aspect-square place-items-center">
        <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden="true">
          {Array.from({ length: TICKS }, (_, i) => (
            <line key={i} x1="100" x2="100" y1={i % 9 ? 4.5 : 2} y2="9" transform={`rotate(${(i / TICKS) * 360} 100 100)`} strokeWidth={i < lit ? 1.5 : 0.8} strokeLinecap="round" stroke={i < lit ? '#DDF247' : 'rgba(255,255,255,.28)'} />
          ))}
        </svg>
        <div ref={disc} className="absolute inset-[10%] rounded-full bg-[#08080B] shadow-[inset_0_0_60px_rgba(80,120,255,.12)]" />
        <div className="relative w-[80%] [&_canvas]:rounded-full" onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)}>
          <TissueLens slide={slide} detail={detail} zoom={zoom} onZoom={setZoom} lens={lens} drift onRead={setShare} label={`${s.name} stained for APOC1. Brown means the antibody stuck. ${say}`} />
          {error && <p className="absolute inset-0 grid place-items-center p-10 text-center text-[14px] text-white/80">The tissue photo didn't load. Refresh to try again.</p>}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <p className="flex items-end gap-2.5"><span className="rd-dot text-[44px] text-[var(--rd-lime)] sm:text-[54px]">{share === null ? '--' : Math.round(share * 100)}%</span><span className="pb-1 whitespace-nowrap text-[12.5px] leading-tight text-white/75">stained brown<br />under the lens</span></p>
        <div role="group" aria-label="Tissue" className="flex rounded-full bg-white/10 p-1 ring-1 ring-white/15">
          {PICKS.map((p, i) => (
            <button key={p.s.id} type="button" aria-pressed={on === i} onClick={() => setOn(i)} className={`min-h-[44px] rounded-full px-4 text-[14px] font-medium transition-colors ${on === i ? 'bg-white text-[#1E1C1B]' : 'text-white/80 hover:text-white'}`}>{p.s.short}</button>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="flex items-start gap-2 text-[13px] leading-snug text-white/70"><Move size={14} aria-hidden="true" className="mt-0.5 shrink-0" /><span>Real {s.name.toLowerCase()}. <span className="hidden [@media(hover:hover)]:inline">Move your cursor over it to look around.</span><span className="[@media(hover:hover)]:hidden">Drag the magnifier, or tap a spot to send it there.</span> It shows only the APOC1 stain. {say}</span></p>
        <ZoomButtons zoom={zoom} onZoom={z => { setNear(true); setZoom(z); }} />
      </div>
    </div>
  );
}
