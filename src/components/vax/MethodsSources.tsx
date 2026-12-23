import { geoSummary as geo } from '@/data/gse62452';
import { useId, type ReactNode } from 'react';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import DataBadge, { type DataKind } from './DataBadge';
import { DATASETS, GSE62452_CHANGELOG } from '@/data/provenance';
import { TISSUE_PATIENTS, pancreas, rankAgreement } from '@/data/tissue';
import { tcgaSummary as tcga } from '@/data/tcga';
import { DEATHS, GROUPS, PATIENTS_CHECKED, analyseGroup, type GroupKey } from '@/components/landing/groups';
import { DEFAULT_KM_CONFIG, buildShareUrl, kmToParams } from '@/lib/figureConfig';

interface SectionProps {
  id: string;
  n: string;
  title: string;
  lead?: string;
  children: ReactNode;
  className?: string;
}

const Section = ({ id, n, title, lead, children, className = '' }: SectionProps) => (
  <section aria-labelledby={id} className={`rd-glass rd-lift rounded-[28px] p-6 md:p-7 space-y-3 scroll-mt-24 min-w-0 ${className}`}>
    <div className="flex items-center gap-2">
      <span className="rd-dot-label text-[11px] text-muted-foreground">{n}</span>
      <span className="h-px flex-1 bg-black/10" aria-hidden="true" />
    </div>
    <h2 id={id} className="rd-display text-[26px] md:text-[30px] leading-[1.1] tracking-tight">
      {title}{lead && <span className="text-foreground/40"> {lead}</span>}
    </h2>
    {children}
  </section>
);

const Ext = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-foreground underline decoration-black/30 underline-offset-2 hover:no-underline">
    {children}
    <ExternalLink size={11} aria-hidden="true" />
    <span className="sr-only"> (opens in a new tab)</span>
  </a>
);

const MEASURED: Partial<Record<GroupKey, string>> = {
  gse71729: 'Agilent array. Metastases, normal tissue and cell lines were left out.',
  gse57495: 'Merck-Affymetrix array.',
  gse79668: 'RNA sequencing. Counts were turned into log2(counts per million + 1).',
  emtab6134: 'Affymetrix U219 array.',
};

const datasets: { name: string; kind: DataKind; what: string; n: string; where: string }[] = [
  {
    name: 'Expression + survival (bundled)',
    kind: 'geo',
    what: 'RMA expression, tumour stage and overall survival where recorded.',
    n: `${geo.genes} genes × ${geo.samples} arrays · ${geo.eligible} survival records (${geo.events} deaths, ${geo.censored} censored)`,
    where: 'Dashboard, Survival',
  },
  {
    name: 'APOC1 in five more patient groups',
    kind: 'cohorts',
    what: 'APOC1 and overall survival from TCGA, GEO and ArrayExpress. Each group is analysed on its own.',
    n: `${PATIENTS_CHECKED - geo.eligible} patients (${DEATHS - geo.events} deaths)`,
    where: 'Home, story',
  },
  {
    name: 'APOC1 tissue photos',
    kind: 'hpa',
    what: 'Tumour samples stained with the APOC1 antibody HPA051518, each read by a pathologist. Used under CC BY 4.0.',
    n: `${TISSUE_PATIENTS.length} patients, ${pancreas.length} with pancreatic cancer · 10 photos included`,
    where: 'Tissue, home page',
  },
  {
    name: 'Practice records',
    kind: 'fictional',
    what: 'Made-up patients, visits and safety notes for the role walkthroughs. Every record is labelled FICT and drawn with a dashed border.',
    n: 'A handful per role',
    where: 'Start here',
  },
  {
    name: 'Qβ–APOC1 vaccine',
    kind: 'hypothetical',
    what: 'Early lab work. The Qβ particles and the APOC1 peptide were made and checked separately. They had not been joined, and the vaccine has not been tested. Nothing in OncoSync measures a vaccine effect.',
    n: '—',
    where: 'Dashboard (concept card)',
  },
];

interface Method {
  name: string;
  used: string;
  how: string;
  assumptions: string;
  limits: string;
}

const methods: Method[] = [
  {
    name: 'Kaplan-Meier estimator',
    used: 'Survival curves, median overall survival',
    how: 'Product-limit estimate; tied deaths grouped (S × (1 − d/n)); censoring at a death time counted after the death. 95% pointwise CI from Greenwood’s variance on the log(−log S) scale. Median = first time S(t) ≤ 0.5; “not reached” otherwise.',
    assumptions: 'Censoring is independent of prognosis; patients recruited at different times have the same survival prospects.',
    limits: 'Pointwise bands are not simultaneous confidence bands. The tail of the curve rests on few patients.',
  },
  {
    name: 'Log-rank (Mantel-Cox) test',
    used: 'High vs low expression comparison',
    how: 'At each distinct death time, observed vs expected deaths in group 1 with hypergeometric variance d·(n₁/n)(n₂/n)(n − d)/(n − 1). χ² = (O − E)²/V on 1 df.',
    assumptions: 'Non-informative censoring. Most powerful when hazards are proportional; loses power when curves cross.',
    limits: 'Dichotomising a continuous gene discards information. If the cutoff is chosen by searching for the smallest p-value, the p-value is biased downward and no longer valid without correction.',
  },
  {
    name: 'Cox proportional hazards regression',
    used: 'Univariate (per-SD and high-vs-low) and multivariable hazard ratios',
    how: 'Newton-Raphson maximisation of the partial likelihood with Breslow handling of ties and step-halving. Wald 95% CIs and p-values from the inverse information matrix. Continuous gene expression is z-scored (HR per 1 SD). Multivariable models are fitted jointly on complete cases.',
    assumptions: 'Proportional hazards; log-linear effect of each covariate; non-informative censoring; roughly ≥ 10 events per covariate.',
    limits: 'If one variable orders the survival times (almost) perfectly, the likelihood has no maximum (monotone likelihood) and no finite HR exists; the app then reports “n.e.” rather than a clamped number. R’s default tie method (Efron) gives slightly different estimates when ties are present. Stage is coded as an ordinal 1–4 trend, which is a simplification.',
  },
  {
    name: 'Differential expression (Welch t-test)',
    used: 'Volcano / differential view',
    how: 'Difference in mean expression between high and low groups (log₂ fold change, assuming log₂-scale input such as RMA-normalised arrays) with Welch’s unequal-variance t-test.',
    assumptions: 'Approximately normal group means; independent samples.',
    limits: 'p-values are unadjusted. The app prints the Bonferroni threshold (0.05 divided by the number of genes tested) under the table. The target gene differs between groups by construction.',
  },
  {
    name: 'Stain separation (colour deconvolution)',
    used: 'Tissue screen, home page lens',
    how: `Each photo is shrunk to at most 900 pixels on a side. Red, green and blue are turned into optical density and split into blue hematoxylin and brown DAB with the Ruifrok and Johnston vectors. A tissue pixel counts as brown when its DAB density is over the cutoff, 0.20 by default.`,
    assumptions: 'The slide was stained for APOC1 with brown DAB and a blue counterstain, and the photo has a normal white background.',
    limits: `It measures brown anywhere in the tissue. It does not tell tumour cells from blood, plasma or debris. Compared with the pathologist reading in ${TISSUE_PATIENTS.length} patients, a stained tumour measured browner than a not detected one ${Math.round(rankAgreement() * 100)}% of the time (AUC ${rankAgreement().toFixed(2)}). That is not good enough for a yes or no answer, so the tool does not give one.`,
  },
  {
    name: 'Pearson correlation',
    used: 'Gene-gene correlations',
    how: 'r with a two-sided p-value from t = r√((n − 2)/(1 − r²)) on n − 2 df.',
    assumptions: 'Linear relationship; approximately bivariate normal data.',
    limits: 'Sensitive to outliers; unadjusted for multiple comparisons; correlation is not causation.',
  },
];

const references = [
  { text: 'Yang S, He P, Wang J, Schetter A, Tang W, et al. A novel MIF signaling pathway drives the malignant character of pancreatic cancer by targeting NR3C2. Cancer Res. 2016;76(13):3838–50.', href: 'https://doi.org/10.1158/0008-5472.CAN-15-2841', label: 'doi:10.1158/0008-5472.CAN-15-2841' },
  { text: 'NCBI Gene Expression Omnibus, series GSE62452.', href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE62452', label: 'GEO GSE62452' },
  { text: 'Nicolle R, Raffenne J, Paradis V, et al. Prognostic Biomarkers in Pancreatic Cancer: Avoiding Errata When Using the TCGA Dataset. Cancers. 2019;11(1):126.', href: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6357157/', label: 'PMC6357157' },
  { text: 'TCGA-PAAD, PanCancer Atlas 2018, accessed through cBioPortal.', href: 'https://www.cbioportal.org/study/summary?id=paad_tcga_pan_can_atlas_2018', label: 'cBioPortal study' },
  { text: 'Moffitt RA, Marayati R, Flate EL, et al. Virtual microdissection identifies distinct tumor- and stroma-specific subtypes of pancreatic ductal adenocarcinoma. Nat Genet. 2015;47(10):1168–78. Data: GSE71729.', href: 'https://doi.org/10.1038/ng.3398', label: 'doi:10.1038/ng.3398' },
  { text: 'Chen DT, Davis-Yadley AH, Huang PY, et al. Prognostic Fifteen-Gene Signature for Early Stage Pancreatic Ductal Adenocarcinoma. PLoS One. 2015;10(8):e0133562. Data: GSE57495.', href: 'https://doi.org/10.1371/journal.pone.0133562', label: 'doi:10.1371/journal.pone.0133562' },
  { text: 'Kirby MK, Ramaker RC, Gertz J, et al. RNA sequencing of pancreatic adenocarcinoma tumors yields novel expression patterns associated with long-term survival and reveals a role for ANGPTL4. Mol Oncol. 2016;10(8):1169–82. Data: GSE79668.', href: 'https://doi.org/10.1016/j.molonc.2016.05.004', label: 'doi:10.1016/j.molonc.2016.05.004' },
  { text: 'Puleo F, Nicolle R, Blum Y, et al. Stratification of Pancreatic Ductal Adenocarcinomas Based on Tumor and Microenvironment Features. Gastroenterology. 2018;155(6):1999–2013. Data: E-MTAB-6134.', href: 'https://doi.org/10.1053/j.gastro.2018.08.033', label: 'doi:10.1053/j.gastro.2018.08.033' },
  { text: 'Uhlén M, Zhang C, Lee S, et al. A pathology atlas of the human cancer transcriptome. Science. 2017;357(6352):eaan2507. Images: Human Protein Atlas, proteinatlas.org, CC BY 4.0.', href: 'https://doi.org/10.1126/science.aan2507', label: 'doi:10.1126/science.aan2507' },
  { text: 'Ruifrok AC, Johnston DA. Quantification of histochemical staining by color deconvolution. Anal Quant Cytol Histol. 2001;23(4):291–9.' },
  { text: 'Kaplan EL, Meier P. Nonparametric estimation from incomplete observations. J Am Stat Assoc. 1958;53(282):457–81.' },
  { text: 'Greenwood M. The natural duration of cancer. Reports on Public Health and Medical Subjects, No. 33. London: HMSO; 1926.' },
  { text: 'Mantel N. Evaluation of survival data and two new rank order statistics arising in its consideration. Cancer Chemother Rep. 1966;50(3):163–70.' },
  { text: 'Cox DR. Regression models and life-tables. J R Stat Soc Series B. 1972;34(2):187–220.' },
  { text: 'Breslow N. Covariance analysis of censored survival data. Biometrics. 1974;30(1):89–99.' },
  { text: 'Welch BL. The generalization of “Student’s” problem when several different population variances are involved. Biometrika. 1947;34(1–2):28–35.' },
  { text: 'U.S. Department of Health and Human Services, National Cancer Institute. Common Terminology Criteria for Adverse Events (CTCAE) Version 5.0. 2017.', href: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/ctc.htm', label: 'NCI CTEP' },
];

const MethodsSources = () => {
  const uid = useId();
  const ids = {
    data: `${uid}-data`,
    geo: `${uid}-geo`,
    stats: `${uid}-stats`,
    clinical: `${uid}-clinical`,
    verify: `${uid}-verify`,
    releases: `${uid}-releases`,
    defaults: `${uid}-defaults`,
    refs: `${uid}-refs`,
  };
  const toc: [string, string][] = [
    [ids.data, 'Data provenance'],
    [ids.geo, 'About GSE62452'],
    [ids.releases, 'Releases'],
    [ids.clinical, 'Clinical scales'],
    [ids.stats, 'Statistical methods'],
    [ids.defaults, 'Figure defaults'],
    [ids.verify, 'How it is checked'],
    [ids.refs, 'References'],
  ];
  const glance: [string | number, string][] = [
    [geo.genes, 'genes'],
    [geo.samples, 'arrays'],
    [geo.eligible, 'survival records'],
    [methods.length, 'methods'],
  ];
  return (
    <div className="space-y-4 vax-prose">
      <div className="grid gap-4 lg:grid-cols-12">
        <div role="note" className="rd-ink rounded-[28px] p-6 md:p-7 lg:col-span-7 flex flex-col justify-between gap-6 min-h-[220px]">
          <div className="flex items-center gap-2">
            <span className="inline-grid h-9 w-9 place-items-center rounded-full bg-[var(--rd-lime)] text-[var(--rd-ink)]"><ShieldAlert size={18} aria-hidden="true" /></span>
            <span className="rd-dot-label text-[11px] text-white/60">Read this first</span>
          </div>
          <div>
            <p className="rd-display text-[28px] md:text-[34px] leading-[1.1] text-white">Educational project. Not for clinical use.</p>
            <p className="text-[13.5px] text-white/70 mt-3 max-w-[60ch] leading-relaxed">
              OncoSync is an educational, hypothesis-generating tool. It is not a medical device, has not been validated, and must not be used to diagnose, treat or make decisions about any patient.
              The Qβ–APOC1 vaccine is at an early lab stage, with its two parts made but not joined. This app has no efficacy or safety data for it.
            </p>
          </div>
        </div>
        <div className="rd-blob rd-blob-aurora rounded-[28px] p-6 md:p-7 lg:col-span-5 text-white flex flex-col justify-between gap-6 min-h-[220px]">
          <span className="rd-chip self-start"><span className="rd-chip-dot" aria-hidden="true">G</span> GSE62452 at a glance</span>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
            {glance.map(([v, l]) => (
              <div key={l}>
                <dt className="sr-only">{l}</dt>
                <dd className="rd-dot text-[40px] leading-none">{v}</dd>
                <dd className="text-[12.5px] text-white/80 mt-1" aria-hidden="true">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <nav aria-label="On this page" className="flex flex-wrap gap-2">
        {toc.map(([id, label], i) => (
          <a key={id} href={`#${id}`} className="rd-row inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[13px] font-medium !no-underline">
            <span className="rd-dot-label text-[10px] text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>{label}
          </a>
        ))}
      </nav>

      <Section id={ids.data} n="01" title="Data provenance:" lead="what is real and what is not">
        <p className="text-[13px] text-muted-foreground">
          Every screen shows a badge saying where its numbers come from. Nothing here has been collected from a patient receiving a Qβ–APOC1 vaccine.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
          {datasets.map(d => (
            <div key={d.name} className={`rounded-[22px] p-4 space-y-2 min-w-0 sm:[&:last-child:nth-child(odd)]:col-span-2 md:[&:last-child:nth-child(odd)]:col-span-1 lg:[&:last-child:nth-child(odd)]:col-span-2 ${d.kind === 'fictional' ? 'fiction-frame' : 'bg-white/70 border border-white'}`}>
              <DataBadge kind={d.kind} />
              <p className="font-semibold text-[14px]">{d.name}</p>
              <p className="text-[13px] text-muted-foreground leading-relaxed">{d.what}</p>
              <dl className="grid grid-cols-[4.5rem_1fr] gap-1 text-[12px] pt-1">
                <dt className="text-muted-foreground">Size</dt><dd>{d.n}</dd>
                <dt className="text-muted-foreground">Used in</dt><dd>{d.where}</dd>
              </dl>
            </div>
          ))}
        </div>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section id={ids.geo} n="02" title="GSE62452" lead="tissue and follow-up">
          <p><a className="underline" href={DATASETS.gse62452.source}>NCBI GEO GSE62452</a> contains {geo.samples} pancreatic tissue arrays, including {geo.tumors} tumours and {geo.adjacent} adjacent non-tumour tissues. These are samples, not independent patients.</p>
          <p>We matched each of the {geo.genes} panel genes to a unique exact symbol in <a className="underline" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GPL6244">GPL6244</a>. Correlations pool all arrays, including paired tissues. Treat them as descriptive. The <a className="underline" href="https://ftp.ncbi.nlm.nih.gov/geo/series/GSE62nnn/GSE62452/matrix/GSE62452_series_matrix.txt.gz">series matrix</a> supplies the RMA expression values without further normalization.</p>
          <p>Survival and high versus low comparisons use {geo.eligible} tumours with time and status on the same GSM record. Status 1 is interpreted as death and 0 as censored. Months are converted to days using 365.25 / 12 and rounded. Age and sex are unavailable.</p>
          <p>{geo.missing} tumour arrays lack complete outcomes. For E138 the outcome is on adjacent array GSM1527154. We did not transfer it to tumour GSM1527153.</p>
          <h3 className="pt-2 font-semibold">TCGA-PAAD</h3>
          <p>We used <a className="underline" href={DATASETS.tcga.source}>TCGA-PAAD from the PanCancer Atlas</a> through cBioPortal. Of {tcga.profiled} tumours with RNA data we kept the {tcga.eligible} that Nicolle et al. (2019) list as ductal adenocarcinoma. That removes neuroendocrine tumours, normal pancreas and tumours that did not start in the pancreas. APOC1 is batch-normalized RSEM shown as log2(x + 1). We checked follow-up against the NCI Genomic Data Commons. It matched for 150 of 151 patients. The other one, TCGA-H6-A45N, died at day 421 here and day 397 there.</p>
          <h3 className="pt-2 font-semibold">Four more groups</h3>
          <ul className="list-disc space-y-1.5 pl-5">
            {GROUPS.slice(2).map(g => { const r = analyseGroup(g.key)!; return <li key={g.key}><a className="underline" href={DATASETS[g.key].source}>{g.source}</a>: {r.n} patients, {r.events} deaths. {MEASURED[g.key]}</li>; })}
          </ul>
          <p>The rules were set before we computed any survival result: public pancreatic ductal adenocarcinoma studies with APOC1 and follow-up for each patient, primary tumours only, one sample per patient, the same median split and tests, and every group shown whatever it says. If an array has several APOC1 probes we used the one with the highest average signal. E-MTAB-6134 has six, and none of them gives a significant result.</p>
          <p>We left out three studies because they repeat patients we already have. GSE28735 comes from the same lab and patients as GSE62452. In GSE21501, 98 of 102 survival records are also in GSE71729. In GSE85916, all 79 are also in E-MTAB-6134.</p>
          <p>APOC1 is on a different scale in every study, so patients are never pooled. The average on the figure combines the six finished hazard ratios with a DerSimonian-Laird random effects model. We added it after seeing the six results. All six groups appear on the home and story pages. The workspace uses GSE62452.</p>
        </Section>

        <div className="flex min-w-0 flex-col gap-4">
          <Section id={ids.releases} n="03" title="Releases" lead="and change log">
            <p className="text-[13px] text-muted-foreground">
              Every figure and export carries a release label so results can be traced to the exact data version.
            </p>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Data releases table, scrollable">
              <table className="text-[13px]">
                <thead><tr><th scope="col">Dataset</th><th scope="col">Release</th><th scope="col">Date</th></tr></thead>
                <tbody>
                  {Object.values(DATASETS).filter(d => d.key !== 'simulated' && d.key !== 'hypothetical').map(d => (
                    <tr key={d.key}>
                      <td className="font-medium align-top">{d.name}</td>
                      <td className="align-top whitespace-nowrap">{d.release}</td>
                      <td className="align-top whitespace-nowrap">{d.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ol className="space-y-2 text-[13px]">
              {GSE62452_CHANGELOG.map(c => (
                <li key={c.release} className="rounded-[18px] bg-white/70 p-3">
                  <p className="font-medium">{c.release} · {c.date} <span className="font-normal text-muted-foreground">(commit {c.commit})</span></p>
                  <p className="mt-1 text-muted-foreground">{c.summary}</p>
                </li>
              ))}
            </ol>
          </Section>

          <Section id={ids.clinical} n="04" title="Clinical scales" lead="and thresholds" className="grow">
            <ul className="list-disc pl-5 space-y-2 text-[13px]">
              <li>
                <strong>CTCAE v5.0.</strong> The practice safety notes in Start here use Grade 1–3 labels. Real CTCAE grading is term-specific (Grades 1–5, with defined criteria per adverse event), so this is a simplification for demonstration.
              </li>
              <li><strong>Median split.</strong> The Survival screen splits at the median by default because it is pre-specified. Other cutoffs are for exploring and their p-values are not adjusted for cutpoint selection.</li>
              <li><strong>Stage</strong> is coded as an ordinal 1–4 trend in Cox models, which is a simplification.</li>
            </ul>
          </Section>
        </div>
      </div>

      <Section id={ids.stats} n="05" title="Statistical methods," lead="assumptions and limits">
        <p className="text-[13px] text-muted-foreground">
          All computations run in your browser (src/lib/statistics.ts). Unless stated, tests are two-sided, α = 0.05, and p-values are not adjusted for multiple comparisons.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {methods.map((m, i) => (
            <details key={m.name} className="rounded-[22px] bg-white/70 border border-white p-4 group min-w-0">
              <summary className="cursor-pointer min-h-[44px] flex items-center gap-3 list-none">
                <span className="rd-dot text-[22px] leading-none text-foreground/40 w-8 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-[14px]">{m.name}</span>
                  <span className="block text-[12px] text-muted-foreground">{m.used}</span>
                </span>
                <span className="rd-round h-9 w-9 shrink-0 grid place-items-center text-[16px] transition-transform group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <dl className="mt-3 grid gap-2 text-[13px] sm:grid-cols-[7rem_1fr]">
                <dt className="font-medium text-muted-foreground">Method</dt><dd>{m.how}</dd>
                <dt className="font-medium text-muted-foreground">Assumptions</dt><dd>{m.assumptions}</dd>
                <dt className="font-medium text-muted-foreground">Limitations</dt><dd>{m.limits}</dd>
              </dl>
            </details>
          ))}
        </div>
        <p className="text-[13px]">
          <strong>Sample size.</strong> Estimates from a single retrospective cohort are uncertain. Look at the confidence intervals and avoid causal conclusions.
        </p>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section id={ids.defaults} n="06" title="Figure" lead="defaults">
          <p className="text-[13px] text-muted-foreground">
            The reference configuration. “Use documented defaults” on the Survival screen restores it.
          </p>
          <div className="rd-ink rounded-[22px] p-4 min-w-0">
            <p className="rd-dot-label text-[10.5px] text-white/60">Kaplan-Meier figure</p>
            <pre className="mt-2 overflow-auto text-[12px] font-mono text-white/85">{JSON.stringify(DEFAULT_KM_CONFIG, null, 2)}</pre>
            <a className="rd-pill-dark mt-3 inline-flex min-h-[44px] items-center rounded-full bg-white px-4 text-[13px] font-medium text-[var(--rd-ink)]" href={buildShareUrl(3, kmToParams(DEFAULT_KM_CONFIG), '')}>Open with these settings</a>
          </div>
        </Section>

        <Section id={ids.verify} n="07" title="How the code" lead="is checked">
          <p className="text-[13px]">
            Unit tests (Vitest; src/lib/statistics.test.ts) check the statistics against hand-worked examples, chi-square / t / normal critical values,
            and published reference results for the classic AML maintenance-chemotherapy dataset (log-rank χ² ≈ 3.4, p ≈ 0.065; Breslow Cox coefficient ≈ 0.90, SE ≈ 0.51, matching R’s survival package).
            Run <code className="rounded bg-white/70 px-1">npm test</code> to reproduce.
          </p>
          <p className="text-[13px]">
            <strong>Privacy.</strong> The app has no backend. Uploaded files stay in this browser tab and are never transmitted. Only your last screen and Start here role are saved, in localStorage.
          </p>
        </Section>
      </div>

      <Section id={ids.refs} n="08" title="References">
        <ol className="list-decimal pl-5 space-y-1.5 text-[13px]">
          {references.map(r => (
            <li key={r.text}>
              {r.text} {r.href && <Ext href={r.href}>{r.label}</Ext>}
            </li>
          ))}
        </ol>
        <p className="text-[12.5px] text-muted-foreground mt-3">
          3D object icons: <Ext href="https://github.com/microsoft/fluentui-emoji">Microsoft Fluent Emoji</Ext> (MIT licence). Glass and particle illustrations are drawn in code for OncoSync. Line icons: Lucide (ISC licence).
        </p>
      </Section>
    </div>
  );
};

export default MethodsSources;
