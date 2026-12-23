import { useEffect, useMemo, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { fit, useBoxPixels } from './TissueLens';
import { paintStain, type Slide } from './useStain';

/** The plain photo on the left, only the stain on the right. Slide anywhere on it to move the line between them. */
export function StainSplit({ slide, label, cutoff, children }: { slide: Slide | null; label: string; cutoff: number; children?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), photo = useRef<HTMLCanvasElement>(null), stain = useRef<HTMLCanvasElement>(null);
  const [at, setAt] = useState(50);
  const px = useBoxPixels(box);
  const painted = useMemo(() => (slide ? paintStain(slide, cutoff) : null), [slide, cutoff]);
  useEffect(() => { if (slide && photo.current) fit(photo.current, slide, slide.photo, px); }, [slide, px]);
  useEffect(() => { if (slide && painted && stain.current) fit(stain.current, slide, painted, px); }, [slide, painted, px]);
  const drag = (e: React.PointerEvent) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture?.(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) return;
    const b = e.currentTarget.getBoundingClientRect(); setAt(Math.round(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)) * 100));
  };
  const show = slide ? 'opacity-100' : 'opacity-0';
  return (
    <div ref={box} className="relative aspect-square w-full cursor-ew-resize select-none" style={{ touchAction: 'pan-y' }} onPointerDown={drag} onPointerMove={drag}>
      <canvas ref={photo} role="img" aria-label={label} className={`absolute inset-0 h-full w-full ${show}`} style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }} />
      <canvas ref={stain} aria-hidden="true" className={`absolute inset-0 h-full w-full ${show}`} style={{ clipPath: `inset(0 0 0 ${at}%)` }} />
      <input type="range" min={0} max={100} value={at} onChange={e => setAt(+e.target.value)} aria-label="Slide between the photo and the stain" aria-valuetext={`${at}% photo, ${100 - at}% stain`} className="tl-split peer" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-white peer-focus-visible:bg-[var(--rd-lime)]" style={{ left: `${at}%` }}>
        <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#1E1C1B] shadow-[0_10px_30px_rgba(0,0,0,.5)]"><MoveHorizontal size={20} /></span>
      </span>
      {children}
    </div>
  );
}
