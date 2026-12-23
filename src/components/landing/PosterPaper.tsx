import { FileText } from 'lucide-react';
import { PosterCard } from './ProjectMedia';

const DATA_BOOK = `${import.meta.env.BASE_URL}science-fair/oncosync-data-book.pdf`;

/** The senior year poster, with the full data book beside it. */
export function PosterPaper() {
  return (
    <PosterCard file="poster" width={2400} height={1800} title="A Novel Vaccine Against Pancreatic Cancer"
      alt="Science fair poster: A Novel Vaccine Against Pancreatic Cancer and the OncoSync tracking platform, project TMED550."
      glance={[
        ['We asked', 'Could a vaccine teach the immune system to go after APOC1?'],
        ['We made', 'A vaccine design on paper, and the first OncoSync app.'],
        ['Where it stands', 'The vaccine has never been built or tested.'],
      ]}>
      <a href={DATA_BOOK} target="_blank" rel="noreferrer" className="rd-pill-dark mt-6 min-h-[48px] justify-center px-5 text-[14px]">
        <FileText size={16} aria-hidden="true" /> Read the data book
      </a>
      <p className="mt-2 text-[13px] text-muted-foreground">77 pages, PDF, about 6 MB.</p>
    </PosterCard>
  );
}
