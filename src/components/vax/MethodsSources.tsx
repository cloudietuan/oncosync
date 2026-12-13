import { useId, type ReactNode } from 'react';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import DataBadge, { type DataKind } from './DataBadge';
import { DATASETS, GSE62452_CHANGELOG } from '@/data/provenance';
import { DEFAULT_KM_CONFIG, DEFAULT_SIM_CONFIG, buildShareUrl, kmToParams, simToParams } from '@/lib/figureConfig';

interface SectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

const Section = ({ id, title, children }: SectionProps) => (
  <section aria-labelledby={id} className="vax-card space-y-3 scroll-mt-20">
    <h2 id={id} className="text-base font-semibold tracking-tight">{title}</h2>
    {children}
  </section>
);

const Ext = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-primary underline underline-offset-2 hover:no-underline">
    {children}
    <ExternalLink size={11} aria-hidden="true" />
    <span className="sr-only"> (opens in a new tab)</span>
  </a>
);

const datasets: { name: string; kind: DataKind; what: string; n: string; where: string }[] = [
  {
    name: 'Expression + survival (bundled)',
    kind: 'geo',
    what: '10 immune / lipid genes (APOC1, CD8A, PDCD1, CD274, PRF1, GZMA, CTLA4, CXCL9, IL10, TGFB1) with overall survival, age, sex and stage.',
    n: '30 samples; 28 with a survival time (all 28 are deaths)',
    where: 'Dashboard, Expression Analysis, VLP Simulation, Validation benchmark',
  },
  {
    name: 'VLP production batches',
    kind: 'simulated',
    what: 'Example Qβ batch records (volume, IPTG, induction time, SDS-PAGE, linker, peptide version).',
    n: '3 batches',
    where: 'Lab Records, Dashboard, Reports',
  },
  {
    name: 'Adverse events',
    kind: 'simulated',
    what: 'Example post-dose symptoms for three invented profiles (SIM-001 to SIM-003), with mild / moderate / severe labels.',
    n: '12 events',
    where: 'Safety Monitoring, Immune Tracking, Dashboard, Reports',
  },
  {
    name: 'Immune markers',
    kind: 'simulated',
    what: 'Example IgG, CD8+ count, IFN-γ and CA 19-9 time courses written to illustrate strong, weak and delayed responders.',
    n: '23 entries, 3 profiles',
    where: 'Immune Tracking, Dashboard, Reports',
  },
  {
    name: 'T-cell proxy sample set and demo IHC image',
    kind: 'simulated',
    what: 'Synthetic assay rows for the ROC demo, and a procedurally generated IHC-like image for Tissue Analysis.',
    n: 'Generated in the browser',
    where: 'Validation, Tissue Analysis',
  },
  {
    name: 'VLP vaccine effect',
    kind: 'hypothetical',
    what: 'Hazard ratio and response rates are user-set assumptions. No Qβ–APOC1 vaccine effect has been measured.',
    n: '—',
    where: 'VLP Simulation',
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
    limits: 'p-values are unadjusted for multiple testing. The target gene differs between groups by construction.',
  },
  {
    name: 'Pearson correlation',
    used: 'Gene-gene correlations',
    how: 'r with a two-sided p-value from t = r√((n − 2)/(1 − r²)) on n − 2 df.',
    assumptions: 'Linear relationship; approximately bivariate normal data.',
    limits: 'Sensitive to outliers; unadjusted for multiple comparisons; correlation is not causation.',
  },
  {
    name: 'Non-parametric bootstrap',
    used: 'VLP Simulation',
    how: 'Patients are resampled with replacement (seeded mulberry32 PRNG for reproducibility); the assumed effect is applied; the statistic is recomputed per replicate; 95% percentile interval reported.',
    assumptions: 'The loaded cohort is representative of the population of interest.',
    limits: 'The bootstrap only describes sampling variability under the assumed model. It cannot create evidence that a treatment works. Percentile intervals can under-cover in small samples.',
  },
];

const references = [
  { text: 'Yang S, He P, Wang J, Schetter A, Tang W, et al. A novel MIF signaling pathway drives the malignant character of pancreatic cancer by targeting NR3C2. Cancer Res. 2016;76(13):3838–50.', href: 'https://doi.org/10.1158/0008-5472.CAN-15-2841', label: 'doi:10.1158/0008-5472.CAN-15-2841' },
  { text: 'NCBI Gene Expression Omnibus, series GSE62452.', href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE62452', label: 'GEO GSE62452' },
  { text: 'Kaplan EL, Meier P. Nonparametric estimation from incomplete observations. J Am Stat Assoc. 1958;53(282):457–81.' },
  { text: 'Greenwood M. The natural duration of cancer. Reports on Public Health and Medical Subjects, No. 33. London: HMSO; 1926.' },
  { text: 'Mantel N. Evaluation of survival data and two new rank order statistics arising in its consideration. Cancer Chemother Rep. 1966;50(3):163–70.' },
  { text: 'Cox DR. Regression models and life-tables. J R Stat Soc Series B. 1972;34(2):187–220.' },
  { text: 'Breslow N. Covariance analysis of censored survival data. Biometrics. 1974;30(1):89–99.' },
  { text: 'Welch BL. The generalization of “Student’s” problem when several different population variances are involved. Biometrika. 1947;34(1–2):28–35.' },
  { text: 'Efron B. Bootstrap methods: another look at the jackknife. Ann Stat. 1979;7(1):1–26.' },
  { text: 'Ruifrok AC, Johnston DA. Quantification of histochemical staining by color deconvolution. Anal Quant Cytol Histol. 2001;23(4):291–9.' },
  { text: 'U.S. Department of Health and Human Services, National Cancer Institute. Common Terminology Criteria for Adverse Events (CTCAE) Version 5.0. 2017.', href: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/ctc.htm', label: 'NCI CTEP' },
];

const MethodsSources = () => {
  const uid = useId();
  const ids = {
    status: `${uid}-status`,
    data: `${uid}-data`,
    geo: `${uid}-geo`,
    stats: `${uid}-stats`,
    clinical: `${uid}-clinical`,
    verify: `${uid}-verify`,
    releases: `${uid}-releases`,
    defaults: `${uid}-defaults`,
    refs: `${uid}-refs`,
  };
  return (
    <div className="space-y-5 vax-prose">
      <div role="note" className="flex gap-3 rounded-xl border-2 border-amber-600/40 bg-amber-50 p-4 dark:bg-amber-950/40">
        <ShieldAlert size={22} aria-hidden="true" className="shrink-0 text-amber-700 dark:text-amber-400" />
        <div>
          <p className="font-semibold text-foreground">Research prototype. Not for clinical use.</p>
          <p className="text-[13px] text-muted-foreground mt-1">
            OncoSync is an educational, hypothesis-generating tool. It is not a medical device, has not been validated, and must not be used to diagnose, treat or make decisions about any patient.
            The Qβ–APOC1 vaccine is a research concept; no efficacy or safety data for it exist in this app.
          </p>
        </div>
      </div>

      <nav aria-label="On this page" className="vax-card-compact">
        <p className="vax-label">On this page</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
          {[
            [ids.data, 'Data provenance'],
            [ids.releases, 'Releases & change log'],
            [ids.geo, 'About GSE62452'],
            [ids.stats, 'Statistical methods'],
            [ids.defaults, 'Figure defaults'],
            [ids.clinical, 'Clinical scales'],
            [ids.verify, 'How the code is checked'],
            [ids.refs, 'References'],
          ].map(([id, label]) => (
            <li key={id}><a href={`#${id}`} className="inline-flex min-h-[44px] items-center text-primary underline underline-offset-2">{label}</a></li>
          ))}
        </ul>
      </nav>

      <Section id={ids.data} title="Data provenance: what is real and what is not">
        <p className="text-[13px] text-muted-foreground">
          Every module shows a badge saying where its numbers come from. Nothing below has been collected from a patient receiving a Qβ–APOC1 vaccine.
        </p>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Data provenance table, scrollable">
          <table className="text-[13px]">
            <thead>
              <tr><th scope="col">Dataset</th><th scope="col">Status</th><th scope="col" className="min-w-[220px]">Contents</th><th scope="col">Size</th><th scope="col" className="min-w-[160px]">Used in</th></tr>
            </thead>
            <tbody>
              {datasets.map(d => (
                <tr key={d.name}>
                  <td className="font-medium align-top">{d.name}</td>
                  <td className="align-top"><DataBadge kind={d.kind} /></td>
                  <td className="align-top">{d.what}</td>
                  <td className="align-top whitespace-nowrap">{d.n}</td>
                  <td className="align-top">{d.where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id={ids.releases} title="Data releases and change log">
        <p className="text-[13px] text-muted-foreground">
          Every figure, metric group and export carries a release label (in the style of DepMap releases such as “DepMap Public 24Q2”) so results can be traced to the exact data version.
        </p>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Data releases table, scrollable">
          <table className="text-[13px]">
            <thead><tr><th scope="col">Dataset</th><th scope="col">Release</th><th scope="col">Date</th><th scope="col" className="min-w-[220px]">Source</th></tr></thead>
            <tbody>
              {Object.values(DATASETS).map(d => (
                <tr key={d.key}>
                  <td className="font-medium align-top">{d.name}</td>
                  <td className="align-top whitespace-nowrap">{d.release}</td>
                  <td className="align-top whitespace-nowrap">{d.date}</td>
                  <td className="align-top">{d.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="text-[14px] font-semibold pt-2">Change log: GSE62452-labelled table</h3>
        <ol className="space-y-2 text-[13px]">
          {GSE62452_CHANGELOG.map(c => (
            <li key={c.release} className="rounded-lg bg-background/60 p-3">
              <p className="font-medium">{c.release} · {c.date} <span className="font-normal text-muted-foreground">(commit {c.commit})</span></p>
              <p className="mt-1 text-muted-foreground">{c.summary}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id={ids.geo} title="About GSE62452 and the bundled subset">
        <p>
          <strong>The public dataset.</strong> GSE62452 is a public NCBI GEO series of Affymetrix Human Gene 1.0 ST arrays (platform GPL6244) from pancreatic ductal adenocarcinoma patients:
          130 samples, 69 tumours and 61 adjacent non-tumour tissues. According to the GEO record, samples previously deposited as GSE28735 were merged with new arrays and batch-corrected (Partek) before submission.
          It accompanies Yang et al., <em>Cancer Research</em> 2016 (PMID 27197190).
        </p>
        <p>
          <strong>What the app ships.</strong> The app bundles a small table labelled GSE62452: 30 samples × 10 genes with survival, age, sex and stage. How it was derived is not documented in the repository, and several features mean it should not be treated as real GSE62452 measurements until it is regenerated from the GEO series matrix:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-[13px]">
          <li>Sample IDs are P001–P059 (odd numbers), not GEO GSM accessions, so individual rows cannot be traced to arrays.</li>
          <li>CD8A and PRF1 are nearly identical (25 of 30 values within 0.02; r = 0.95), which is unusual for two distinct probesets.</li>
          <li>APOC1 orders the survival times almost perfectly: in 372 of 376 comparable patient pairs, the patient with higher APOC1 died sooner (concordance ≈ 0.99). Single-gene prognostic markers in real tumour cohorts rarely come close to this. As a result, Cox models for APOC1 have no finite maximum-likelihood estimate.</li>
          <li>All 28 patients with a survival time have an observed death (no censoring), and 2 have no follow-up time at all.</li>
          <li>The APOC1 values were replaced on 2026-03-24 (see the change log above). The earlier values showed no association with survival; the near-perfect ordering appeared only after the change, and no source is recorded for either version.</li>
        </ul>
        <p className="text-[13px] text-muted-foreground">
          The previous version of the app hid the third point by capping the Cox coefficient, which produced plausible-looking but meaningless hazard ratios. The analyses are correct for whatever data are loaded; the conclusions are only as good as the data.
          To analyse real data, upload expression and clinical CSVs in Expression Analysis.
        </p>
      </Section>

      <Section id={ids.stats} title="Statistical methods, assumptions and limitations">
        <p className="text-[13px] text-muted-foreground">
          All computations run in your browser (src/lib/statistics.ts). Unless stated, tests are two-sided, α = 0.05, and p-values are not adjusted for multiple comparisons.
        </p>
        <div className="space-y-3">
          {methods.map(m => (
            <details key={m.name} className="rounded-lg bg-background/60 p-3 group">
              <summary className="cursor-pointer font-semibold min-h-[44px] flex items-center justify-between gap-2">
                <span>{m.name}</span>
                <span className="text-[12px] font-normal text-muted-foreground text-right">{m.used}</span>
              </summary>
              <dl className="mt-2 grid gap-2 text-[13px] sm:grid-cols-[9rem_1fr]">
                <dt className="font-medium text-muted-foreground">Method</dt><dd>{m.how}</dd>
                <dt className="font-medium text-muted-foreground">Assumptions</dt><dd>{m.assumptions}</dd>
                <dt className="font-medium text-muted-foreground">Limitations</dt><dd>{m.limits}</dd>
              </dl>
            </details>
          ))}
        </div>
        <p className="text-[13px]">
          <strong>Sample size.</strong> With fewer than 30 patients, every estimate in this app has wide uncertainty. A non-significant result is not evidence of no effect, and a significant one in a cohort this small is fragile.
        </p>
      </Section>

      <Section id={ids.defaults} title="Documented figure defaults">
        <p className="text-[13px] text-muted-foreground">
          These are the reference configurations. “Use documented defaults” in each module restores them, and the links below open them directly.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-lg bg-background/60 p-3 min-w-0">
            <p className="font-semibold text-[13px]">Kaplan-Meier figure</p>
            <pre className="mt-2 overflow-auto text-[12px] font-mono">{JSON.stringify(DEFAULT_KM_CONFIG, null, 2)}</pre>
            <a className="mt-2 inline-flex min-h-[44px] items-center text-[13px] text-primary underline underline-offset-2" href={buildShareUrl(3, kmToParams(DEFAULT_KM_CONFIG), '')}>Open with these settings</a>
          </div>
          <div className="rounded-lg bg-background/60 p-3 min-w-0">
            <p className="font-semibold text-[13px]">VLP bootstrap figure</p>
            <pre className="mt-2 overflow-auto text-[12px] font-mono">{JSON.stringify(DEFAULT_SIM_CONFIG, null, 2)}</pre>
            <a className="mt-2 inline-flex min-h-[44px] items-center text-[13px] text-primary underline underline-offset-2" href={buildShareUrl(4, simToParams(DEFAULT_SIM_CONFIG), '')}>Open with these settings</a>
          </div>
        </div>
      </Section>

      <Section id={ids.clinical} title="Clinical scales and thresholds">
        <ul className="list-disc pl-5 space-y-1 text-[13px]">
          <li>
            <strong>CTCAE v5.0.</strong> The Safety module labels events Grade 1–3 from a mild / moderate / severe choice. Real CTCAE grading is term-specific (Grades 1–5, with defined criteria per adverse event), so this mapping is a simplification for demonstration.
          </li>
          <li><strong>CA 19-9 &gt; 37 U/mL</strong> is used as an alert cutoff; it is the commonly used upper reference limit, but CA 19-9 is not a diagnostic test and is not expressed by patients who are Lewis-antigen negative.</li>
          <li><strong>IgG “protective threshold” (20 AU/mL)</strong>, responder classes and T-cell proxy weights are illustrative choices made for this prototype. They are not derived from published data.</li>
          <li><strong>Tissue Analysis</strong> uses Ruifrok &amp; Johnston colour-deconvolution vectors for haematoxylin/DAB. Results depend on staining, scanning and white balance and are not calibrated against a pathologist.</li>
        </ul>
      </Section>

      <Section id={ids.verify} title="How the code is checked">
        <p className="text-[13px]">
          Unit tests (Vitest; src/lib/statistics.test.ts and simulation.test.ts) check the statistics against hand-worked examples, chi-square / t / normal critical values,
          and published reference results for the classic AML maintenance-chemotherapy dataset (log-rank χ² ≈ 3.4, p ≈ 0.065; Breslow Cox coefficient ≈ 0.90, SE ≈ 0.51, matching R’s survival package).
          Run <code className="rounded bg-background px-1">npm test</code> to reproduce.
        </p>
        <p className="text-[13px]">
          <strong>Privacy.</strong> The app has no backend. Uploaded files and saved sessions stay in this browser (localStorage) and are never transmitted.
        </p>
      </Section>

      <Section id={ids.refs} title="References">
        <ol className="list-decimal pl-5 space-y-1.5 text-[13px]">
          {references.map(r => (
            <li key={r.text}>
              {r.text} {r.href && <Ext href={r.href}>{r.label}</Ext>}
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
};

export default MethodsSources;
