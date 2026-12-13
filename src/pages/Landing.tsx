import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import heroIllustration from '@/assets/hero-illustration.jpg';
import {
  FlaskConical, BarChart3, ShieldCheck, Microscope, Dna, ArrowRight, Activity, FileText,
  BookOpenText, ShieldAlert, Lock, Database, Lightbulb, Sigma,
} from 'lucide-react';
import DataBadge, { type DataKind } from '@/components/vax/DataBadge';

const features: { icon: typeof Dna; title: string; desc: string; data: DataKind }[] = [
  {
    icon: BarChart3,
    title: 'Expression & survival',
    desc: 'Kaplan-Meier curves with confidence bands, an adjustable expression cutoff, live log-rank tests, number-at-risk tables and Cox models.',
    data: 'geo',
  },
  {
    icon: FlaskConical,
    title: 'Vaccine what-if model',
    desc: 'Non-parametric bootstrap of the cohort with a user-set hazard ratio and response rates, so assumptions stay explicit.',
    data: 'hypothetical',
  },
  {
    icon: Activity,
    title: 'Immune tracking',
    desc: 'Antibody kinetics, decay half-life and marker correlations, demonstrated on three invented profiles.',
    data: 'simulated',
  },
  {
    icon: ShieldCheck,
    title: 'Safety monitoring',
    desc: 'Adverse-event logging with CTCAE-style grades and severity summaries, demonstrated on simulated events.',
    data: 'simulated',
  },
  {
    icon: Microscope,
    title: 'Tissue analysis',
    desc: 'Haematoxylin-DAB colour deconvolution (Ruifrok & Johnston) of your own IHC images, entirely in the browser.',
    data: 'user',
  },
  {
    icon: FileText,
    title: 'Reports & exports',
    desc: 'PDF summary, CSV and JSON exports that carry provenance labels and the research-only disclaimer.',
    data: 'user',
  },
];

const evidence: { icon: typeof Dna; kind: DataKind; title: string; body: string }[] = [
  {
    icon: Database,
    kind: 'geo',
    title: 'Public expression data',
    body: 'A 30-sample table labelled with GEO accession GSE62452 (Yang et al., Cancer Res 2016). Its derivation is undocumented, so results are illustrative until regenerated from the public series.',
  },
  {
    icon: FlaskConical,
    kind: 'simulated',
    title: 'Simulated demo records',
    body: 'VLP batches, adverse events and immune markers are invented examples that show how the tools work. They are not measurements.',
  },
  {
    icon: Lightbulb,
    kind: 'hypothetical',
    title: 'Hypothetical effects',
    body: 'Any vaccine benefit shown comes from assumptions you set. No efficacy or safety data exist for a Qβ–APOC1 vaccine.',
  },
];

const methods = [
  ['Kaplan-Meier', 'Greenwood variance, log-log 95% CI, KM median'],
  ['Log-rank test', 'Mantel-Cox, hypergeometric variance, χ² on 1 df'],
  ['Cox regression', 'Newton-Raphson, Breslow ties, Wald CI; reports non-estimable fits honestly'],
  ['Bootstrap', 'Seeded resampling, percentile intervals, reproducible runs'],
];

const reveal = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } },
};

const Landing = () => (
  <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
    <a href="#main-content" className="sr-only-focusable fixed left-2 top-2 z-[200] rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
      Skip to content
    </a>

    <header className="sticky top-0 z-50 border-b border-foreground/5 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 h-16 px-4 sm:px-6">
        <Link to="/about" className="flex items-center gap-2.5 min-h-[44px]" aria-label="OncoSync home">
          <span className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center" aria-hidden="true">
            <Dna size={18} className="text-primary-foreground" />
          </span>
          <span className="font-bold text-base tracking-tight" style={{ fontFamily: "'IBM Plex Serif', Georgia, serif" }}>OncoSync</span>
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
          <Link to="/methods" className="hidden sm:inline-flex items-center min-h-[44px] px-3 rounded-lg text-[14px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted">
            Methods &amp; sources
          </Link>
          <Link to="/install" className="hidden md:inline-flex items-center min-h-[44px] px-3 rounded-lg text-[14px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted">
            Install
          </Link>
          <Link to="/" className="vax-btn-primary min-h-[44px] px-4 text-[14px]">
            Open workspace
          </Link>
        </nav>
      </div>
    </header>

    <main id="main-content">
      {/* Hero */}
      <section aria-labelledby="hero-title" className="px-4 sm:px-6 pt-12 sm:pt-20 pb-14 sm:pb-20">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-14 items-center">
          <motion.div initial="hidden" animate="visible" variants={reveal}>
            <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[12px] font-semibold uppercase tracking-wider text-primary">
              <Sigma size={13} aria-hidden="true" /> Research prototype · computational exploration
            </p>
            <h1
              id="hero-title"
              className="mt-5 text-[2rem] leading-[1.15] sm:text-5xl sm:leading-[1.1] font-semibold tracking-tight"
              style={{ fontFamily: "'IBM Plex Serif', Georgia, serif" }}
            >
              A research workspace for an APOC1-targeted VLP vaccine concept in pancreatic cancer
            </h1>
            <p className="mt-5 text-[16px] sm:text-[17px] leading-relaxed text-muted-foreground max-w-xl">
              OncoSync brings survival analysis of tumour expression data, a transparent what-if model of vaccine effect,
              and demonstration tools for lab, immune and safety records into one browser-based workspace. Every number is labelled by where it comes from.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link to="/" className="vax-btn-primary min-h-[48px] px-6 text-[15px]">
                Open the workspace <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/methods" className="vax-btn-secondary min-h-[48px] px-6 text-[15px]">
                <BookOpenText size={16} aria-hidden="true" /> Read methods &amp; sources
              </Link>
            </div>
            <div role="note" className="mt-8 flex gap-3 rounded-xl border border-amber-600/30 bg-amber-50 p-4 max-w-xl dark:bg-amber-950/40">
              <ShieldAlert size={20} aria-hidden="true" className="shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
              <p className="text-[14px] leading-relaxed">
                <strong>Not for clinical use.</strong>{' '}
                <span className="text-muted-foreground">An educational, hypothesis-generating tool. It is not a medical device and must not inform decisions about any patient.</span>
              </p>
            </div>
          </motion.div>

          <motion.figure
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative rounded-2xl overflow-hidden bg-muted shadow-[0_20px_60px_-25px_hsl(188_60%_20%/0.35)] max-w-md mx-auto lg:max-w-none w-full"
          >
            <img
              src={heroIllustration}
              alt="Stylised illustration of a DNA double helix and molecular structures"
              width={1024}
              height={1024}
              className="w-full h-auto"
            />
          </motion.figure>
        </div>
      </section>

      {/* Evidence labelling */}
      <section aria-labelledby="evidence-title" className="border-y border-foreground/5 bg-muted/50 px-4 sm:px-6 py-14 sm:py-20">
        <div className="max-w-6xl mx-auto">
          <h2 id="evidence-title" className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ fontFamily: "'IBM Plex Serif', Georgia, serif" }}>
            What the numbers are, and are not
          </h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            Research credibility starts with provenance. Each module carries one of these labels.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {evidence.map(e => (
              <motion.article key={e.title} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-60px' }} variants={reveal} className="vax-card bg-card">
                <div className="flex items-center justify-between gap-2">
                  <e.icon size={20} aria-hidden="true" className="text-primary" />
                  <DataBadge kind={e.kind} />
                </div>
                <h3 className="mt-4 text-[16px] font-semibold">{e.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{e.body}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section aria-labelledby="features-title" className="px-4 sm:px-6 py-14 sm:py-20">
        <div className="max-w-6xl mx-auto">
          <h2 id="features-title" className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ fontFamily: "'IBM Plex Serif', Georgia, serif" }}>
            Modules
          </h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            Everything runs locally in your browser. Uploaded files and saved sessions never leave your device.
          </p>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map(f => (
              <motion.article key={f.title} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-60px' }} variants={reveal} className="vax-card">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <f.icon size={19} aria-hidden="true" className="text-primary" />
                </div>
                <h3 className="mt-4 text-[16px] font-semibold tracking-tight">{f.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{f.desc}</p>
                <DataBadge kind={f.data} className="mt-3" />
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Methods summary */}
      <section aria-labelledby="methods-title" className="px-4 sm:px-6 pb-16 sm:pb-24">
        <div className="max-w-6xl mx-auto vax-card grid gap-8 lg:grid-cols-[1fr_1.4fr] p-6 sm:p-8">
          <div>
            <h2 id="methods-title" className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "'IBM Plex Serif', Georgia, serif" }}>
              Methods you can check
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
              Statistics are implemented from textbook definitions and unit-tested against reference results, including R’s survival package on the classic AML dataset.
              Assumptions and limitations are documented next to each method.
            </p>
            <Link to="/methods" className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-primary hover:underline underline-offset-2">
              Methods &amp; sources <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <dl className="grid sm:grid-cols-2 gap-4">
            {methods.map(([name, detail]) => (
              <div key={name} className="rounded-lg bg-background/70 p-4">
                <dt className="font-semibold text-[15px]">{name}</dt>
                <dd className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>

    <footer className="border-t border-foreground/5 px-4 sm:px-6 py-8">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-start md:justify-between gap-4 text-[13px] text-muted-foreground">
        <div className="flex items-center gap-2">
          <Lock size={14} aria-hidden="true" />
          <span>© 2026 OncoSync · Research prototype · Not for clinical use</span>
        </div>
        <p className="max-w-xl md:text-right leading-relaxed">
          Expression data reference: NCBI GEO GSE62452; Yang S, et al. Cancer Res. 2016;76(13):3838–50.
        </p>
      </div>
    </footer>
  </div>
);

export default Landing;
