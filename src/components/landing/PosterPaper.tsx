import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FileText, Maximize2, ArrowUpRight } from 'lucide-react';

const BASE = import.meta.env.BASE_URL;
const POSTER_FULL = `${BASE}science-fair/poster.webp`;
const POSTER_SM = `${BASE}science-fair/poster-sm.webp`;
const DATA_BOOK = `${BASE}science-fair/oncosync-data-book.pdf`;
const POSTER_ALT =
  'Science fair poster: A Novel Vaccine Against Pancreatic Cancer and the OncoSync tracking platform, project TMED550.';

/** Team photo. Set to null to hide it. */
export const TEAM_PHOTO: { src: string; alt: string; caption: string } | null = {
  src: `${BASE}science-fair/team-isef-2023.webp`,
  alt: 'Anthony, Joshua and John at their ISEF 2023 booth in Dallas holding their project sign, EGSD053T.',
  caption: 'Our team at ISEF 2023 in Dallas, project EGSD053T.',
};

export function PosterPaper() {
  return (
    <div className="mt-4 sm:mt-5 grid gap-4 sm:gap-5 lg:grid-cols-[1.6fr_1fr]">
      <figure className="rd-glass !rounded-[28px] p-3 sm:p-4 flex flex-col justify-center">
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              aria-label="Open the science fair poster full size"
              className="group relative block w-full overflow-hidden rounded-[20px] bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <img
                src={POSTER_SM}
                alt={POSTER_ALT}
                width={900}
                height={675}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full transition-transform duration-300 motion-reduce:transition-none group-hover:scale-[1.015]"
              />
              <span className="absolute right-3 bottom-3">
                <span className="rd-pill-dark inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[13px]">
                  <Maximize2 size={14} aria-hidden="true" /> View full size
                </span>
              </span>
            </button>
          </DialogTrigger>
          <DialogContent className="max-w-[min(96vw,1400px)] max-h-[94vh] overflow-auto p-3 sm:p-4">
            <DialogTitle className="text-[15px]">Science fair poster (TMED550)</DialogTitle>
            <DialogDescription className="sr-only">{POSTER_ALT}</DialogDescription>
            <img src={POSTER_FULL} alt={POSTER_ALT} width={2400} height={1800} className="mx-auto h-auto max-h-[82vh] w-auto max-w-full rounded-xl object-contain" />
          </DialogContent>
        </Dialog>
        <figcaption className="mt-3 px-1 text-[13px] text-muted-foreground">
          The poster we presented. Printed at 96 × 72 in.
        </figcaption>
      </figure>

      <div className="flex flex-col gap-4 sm:gap-5">
        <div className="rd-solid p-5 sm:p-6 flex flex-1 flex-col gap-3">
          <p className="rd-dot-label text-[18px]">Poster and paper</p>
          <p className="text-[13.5px] text-muted-foreground">
            The full data book covers the background, vaccine design, methods and results for the fair. 77 pages, PDF, about 6 MB.
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href={DATA_BOOK}
              target="_blank"
              rel="noreferrer"
              className="rd-pill-dark rd-lift inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[14px] font-medium"
            >
              <FileText size={16} aria-hidden="true" /> Read the data book
            </a>
            <a
              href={POSTER_FULL}
              target="_blank"
              rel="noreferrer"
              className="rd-pill-light rd-lift inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-5 text-[14px] font-medium"
            >
              Poster image <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
          <dl className="mt-auto grid grid-cols-3 gap-2 pt-3">
            {[['Project', 'TMED550'], ['Poster', '96 × 72 in'], ['Data book', '77 pages']].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-white/70 p-3">
                <dt className="text-[11.5px] text-muted-foreground">{k}</dt>
                <dd className="mt-0.5 text-[14px] font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        {TEAM_PHOTO && (
          <figure className="rd-glass !rounded-[28px] p-3">
            <img src={TEAM_PHOTO.src} alt={TEAM_PHOTO.alt} width={1400} height={1050} loading="lazy" decoding="async" className="block h-auto w-full rounded-[20px]" />
            <figcaption className="mt-2 px-1 text-[13px] text-muted-foreground">{TEAM_PHOTO.caption}</figcaption>
          </figure>
        )}
      </div>
    </div>
  );
}
