import { FileText } from 'lucide-react';
import { GlanceCard, PosterCard } from './ProjectMedia';

const DATA_BOOK = `${import.meta.env.BASE_URL}science-fair/oncosync-data-book.pdf`;

/** The senior year poster. */
export const PosterPaper = () => (
  <PosterCard file="poster" width={2400} height={1800} title="A Novel Vaccine Against Pancreatic Cancer"
    alt="Science fair poster: A Novel Vaccine Against Pancreatic Cancer and the OncoSync tracking platform, project TMED550." />
);

/** Senior year in short, with the full data book. */
export const SeniorGlance = () => (
  <GlanceCard glance={[
    ['We asked', 'Could a vaccine teach the immune system to go after APOC1?'],
    ['We made', 'Qβ particles from 100 ml cultures, the APOC1 piece that goes on them (ALDKLKGGC-NH₂), and the first OncoSync app.'],
    ['We found', 'Gels showed the particles at about 1.5 mg/mL. A mass test matched the weight we expected for the APOC1 piece.'],
    ['Still to do', 'Join the two, then test it in mice.'],
  ]}>
    <a href={DATA_BOOK} target="_blank" rel="noreferrer" className="rd-pill-dark mt-6 min-h-[48px] justify-center px-5 text-[14px]">
      <FileText size={16} aria-hidden="true" /> Read the data book
    </a>
    <p className="mt-2 text-[13px] text-muted-foreground">Project TMED550. 77 pages, PDF, about 6 MB.</p>
  </GlanceCard>
);
