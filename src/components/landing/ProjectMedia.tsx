import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Maximize2, Pause, Play } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const DIR = `${import.meta.env.BASE_URL}science-fair/`;

/** Silent clip of the real build. It plays only while on screen, and waits for a tap if motion is turned down. */
export function Clip({ file, width, height, label, caption, beside }: { file: string; width: number; height: number; label: string; caption: string; /** Put the caption beside a tall clip on phones. */ beside?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const stopped = useRef(false);
  const [playing, setPlaying] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = video.current;
    if (!el || reduce || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) el.pause();
      else if (!stopped.current) el.play().catch(() => { /* the browser wants a tap first */ });
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [reduce]);

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    stopped.current = !el.paused;
    if (el.paused) el.play().catch(() => { /* stays on the still frame */ });
    else el.pause();
  };

  return (
    <figure className={`rd-solid min-w-0 overflow-hidden p-3 ${beside ? 'flex items-center gap-4 md:block' : ''}`}>
      <div className={`relative overflow-hidden rounded-[20px] bg-[#1E1C1B] ${beside ? 'w-[56%] shrink-0 md:w-auto' : ''}`}>
        <video ref={video} src={`${DIR}${file}.mp4`} poster={`${DIR}${file}.webp`} width={width} height={height} aria-label={label}
          muted loop playsInline preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} className="block h-auto w-full" />
        <button type="button" onClick={toggle} aria-label={`${playing ? 'Pause' : 'Play'} video: ${label}`}
          className="absolute bottom-2 right-2 grid h-11 w-11 place-items-center rounded-full bg-[#1E1C1B]/85 text-white transition-colors hover:bg-[#1E1C1B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rd-lime)]">
          {playing ? <Pause size={16} fill="currentColor" aria-hidden="true" /> : <Play size={16} fill="currentColor" aria-hidden="true" />}
        </button>
      </div>
      <figcaption className="px-1 pt-3 text-[13px] leading-relaxed text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

/** Poster thumbnail that opens full size. */
export function PosterCard({ file, height, smHeight, title, alt }: { file: string; height: number; smHeight: number; title: string; alt: string }) {
  return (
    <figure className="rd-solid min-w-0 overflow-hidden p-3">
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" aria-label={`Open the ${title} poster`}
            className="group relative block w-full overflow-hidden rounded-[20px] bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <img src={`${DIR}${file}-sm.webp`} alt="" width={720} height={smHeight} loading="lazy" decoding="async"
              className="block h-auto w-full transition-transform duration-300 group-hover:scale-[1.015] motion-reduce:transition-none" />
            <span className="absolute bottom-2 right-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#1E1C1B]/90 px-4 text-[13px] font-medium text-white">
              <Maximize2 size={14} aria-hidden="true" /> Poster
            </span>
          </button>
        </DialogTrigger>
        <DialogContent className="max-h-[94vh] max-w-[min(96vw,1400px)] overflow-auto p-3 sm:p-4">
          <DialogTitle className="pr-10 text-[15px]">{title}</DialogTitle>
          <DialogDescription className="sr-only">{alt}</DialogDescription>
          <img src={`${DIR}${file}.webp`} alt={alt} width={1600} height={height} className="mx-auto h-auto w-full rounded-xl sm:max-h-[84vh] sm:w-auto sm:max-w-full" />
        </DialogContent>
      </Dialog>
      <figcaption className="px-1 pt-3 text-[13px] text-muted-foreground">{title}. The poster we presented.</figcaption>
    </figure>
  );
}
