import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Check, Download, ExternalLink, FileText, KeyRound, RotateCcw } from 'lucide-react';
import DataBadge from '@/components/vax/DataBadge';
import ProvenanceLabel from '@/components/vax/ProvenanceLabel';
import { ROLES, roleById, type RoleId } from '@/onboarding/roles';
import { completeStep, useOnboarding, type OnboardingState, type ReviewConclusion } from '@/onboarding/useOnboarding';
import { HANDOFF_VISIT_DATE, STATUS_LABEL, STUDY, WORKLIST, type RecordStatus } from '@/onboarding/fictional';
import { download, sampleCsv, samplePdf, type SampleDoc } from '@/onboarding/sampleExport';
import { useDefaultKM } from '@/components/landing/LandingKMText';
import { geoSummary } from '@/data/gse62452';
import { formatPInline } from '@/lib/format';
import { Object3D, VlpClay } from '@/components/rd/Clay';
import { GlassOrb } from '@/components/rd/Glass';

const ROLE_OBJ = { physician: ['stethoscope', 'var(--rd-tint-sky)'], nurse: ['syringe', 'var(--rd-tint-mint)'], coordinator: ['clipboard', 'var(--rd-tint-peach)'] } as const;
const time = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '');
const seconds = (a: string | null, b: string | null) => (a && b ? Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 1000)) : null);

type Update = (fn: (s: OnboardingState) => OnboardingState) => void;

/** Notice shown at the top of the start screen. The slim banner on every workspace page repeats it. */
export const PrototypeNotice = () => (
  <div role="note" className="rounded-[24px] border border-white/80 bg-[rgba(255,244,214,.72)] backdrop-blur-xl px-4 sm:px-5 py-3.5 flex gap-3 items-start">
    <AlertTriangle size={18} className="text-[#8A4B00] dark:text-amber-400 mt-0.5 shrink-0" aria-hidden="true" />
    <div className="text-[13.5px] leading-relaxed">
      <p className="font-bold text-[#6B4500] dark:text-amber-200">Research prototype. Not for clinical use.</p>
      <p className="text-[#5C4A2A] dark:text-amber-100/80">
        This sample workspace opens without sign-in. Do not enter patient data. Real survival data comes from public NCBI GEO; every person,
        dose and study record here is fictional. <Link to="/access" className="text-[#6B4500] dark:text-amber-200 font-semibold underline underline-offset-2">How production access would work</Link>
      </p>
    </div>
  </div>
);

function Walkthrough({ roleId, state, update }: { roleId: RoleId; state: OnboardingState; update: Update }) {
  const role = roleById(roleId);
  const done = state.done[roleId];
  const current = role.steps.find((s) => !done.includes(s.id));
  const secs = seconds(state.startedAt[roleId], state.finishedAt[roleId]);
  return (
    <aside aria-label="Walkthrough" className="rd-ink rounded-[28px] p-5 h-fit text-white">
      <div className="flex items-center justify-between gap-2 mb-3">
        <p className="rd-dot-label text-[11px] text-white/60">Your first task</p>
        <span className="rd-dot text-[18px] text-white" aria-live="polite">{done.length} of {role.steps.length}</span>
      </div>
      <ol className="space-y-2.5">
        {role.steps.map((s, i) => {
          const isDone = done.includes(s.id);
          const isCurrent = s === current;
          return (
            <li key={s.id} className={`flex gap-2.5 ${isCurrent ? '' : 'opacity-80'}`} aria-current={isCurrent ? 'step' : undefined}>
              <span className={`mt-0.5 h-6 w-6 shrink-0 rounded-full grid place-items-center text-[12px] font-bold ${isDone ? 'bg-white text-[var(--rd-ink)]' : isCurrent ? 'bg-[var(--rd-lime)] text-[var(--rd-ink)]' : 'bg-white/10 text-white/60'}`}>
                {isDone ? <Check size={13} aria-hidden="true" /> : i + 1}
              </span>
              <div className="min-w-0">
                <p className={`text-[13.5px] leading-snug ${isCurrent ? 'font-semibold text-white' : 'text-white/75'}`}>
                  {s.label}{isDone && <span className="sr-only"> (done)</span>}
                </p>
                {isCurrent && state.walkthrough && <p className="text-[12.5px] text-white/60 mt-0.5 leading-snug">{s.hint}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      {secs != null && (
        <p className="mt-3 text-[12.5px] font-medium text-[var(--rd-lime)]" role="status">Done in {secs} s. Your progress is saved in this browser.</p>
      )}
      <label className="mt-3 flex items-center gap-2 text-[12.5px] text-white/65 min-h-[44px] cursor-pointer">
        <input type="checkbox" checked={state.walkthrough} onChange={(e) => update((s) => ({ ...s, walkthrough: e.target.checked }))} className="h-4 w-4 accent-[var(--rd-lime)]" />
        Show step hints
      </label>
    </aside>
  );
}

function ExportBar({ doc, name, disabled }: { doc: SampleDoc; name: string; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-4 mt-4 border-t border-foreground/10">
      <p className="text-[12.5px] text-muted-foreground sm:mr-auto">Exports are watermarked SAMPLE and list their dataset, release and time.</p>
      <button type="button" disabled={disabled || busy} className="vax-btn-secondary min-h-[44px]" onClick={async () => {
        setBusy(true);
        try { (await samplePdf(doc)).save(`${name}_SAMPLE.pdf`); } finally { setBusy(false); }
      }}>
        <FileText size={15} aria-hidden="true" /> {busy ? 'Preparing…' : 'Printable PDF'}
      </button>
      <button type="button" disabled={disabled} className="vax-btn-secondary min-h-[44px]" onClick={() => download(sampleCsv(doc), 'text/csv', `${name}_SAMPLE.csv`)}>
        <Download size={15} aria-hidden="true" /> CSV
      </button>
    </div>
  );
}

const FieldRow = ({ label, value, from }: { label: string; value: ReactNode; from?: string }) => (
  <div className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-3 py-1.5 border-b border-foreground/5 last:border-0">
    <dt className="text-[12.5px] text-muted-foreground sm:w-36 shrink-0">{label}</dt>
    <dd className="text-[14px] text-foreground flex flex-wrap items-baseline gap-x-2">{value}{from && <span className="text-[11px] text-muted-foreground">from {from}</span>}</dd>
  </div>
);

// ───────────────────────────────────────────────────────── physician
const CONCLUSIONS: { id: ReviewConclusion; label: string }[] = [
  { id: 'not-significant', label: 'Not significant: hypothesis only' },
  { id: 'needs-data', label: 'Needs an independent cohort before any claim' },
  { id: 'worth-follow-up', label: 'Worth a pre-registered follow-up analysis' },
];

function PhysicianTask({ state, update }: { state: OnboardingState; update: Update }) {
  const r = useDefaultKM();
  const [showLimits, setShowLimits] = useState(state.done.physician.includes('limits'));
  const step = (id: string) => update((s) => completeStep(s, 'physician', id, 3));
  if (!r) return <p className="text-sm text-muted-foreground">Bundled GEO data is missing.</p>;
  const days = (d: number | null) => (d == null ? 'not reached' : `${Math.round(d)} days`);
  const result = `In ${r.n} GEO tumours with follow-up, median overall survival was ${days(r.medianHigh)} with high ${r.gene} and ${days(r.medianLow)} with low ${r.gene} (log-rank ${formatPInline(r.logRank.p)}; hazard ratio high vs low ${r.hrGroup.toFixed(2)}, 95% CI ${r.hrGroupCI[0].toFixed(2)} to ${r.hrGroupCI[1].toFixed(2)}).`;
  const limits = [
    `Observational microarray data from one public study (${geoSummary.tumors} tumour arrays, ${geoSummary.eligible} with survival follow-up, ${geoSummary.missing} without). No vaccine, trial or safety data.`,
    'The high vs low split is the median, one exploratory cutpoint. Other cutpoints change the result and are not adjusted for.',
    `The log-rank test is ${r.logRank.p >= 0.05 ? 'not statistically significant' : 'nominally significant'} (${formatPInline(r.logRank.p)}), so this cohort does not show that ${r.gene} expression predicts survival.`,
    'No adjustment for stage, treatment or other covariates; age and sex are not in the public record.',
    ...((r.hrGroup > 1) !== ((r.medianHigh ?? Infinity) < (r.medianLow ?? Infinity))
      ? ['The hazard ratio and the medians point in opposite directions because the survival curves cross, so neither number summarises the comparison on its own.']
      : []),
  ];
  const conclusion = CONCLUSIONS.find((c) => c.id === state.review.conclusion);
  const doc: SampleDoc = {
    title: 'Sample result review',
    dataset: 'gse62452',
    rows: [
      ['Result', result],
      ['Source', 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE62452'],
      ['Limitations', limits.join(' | ')],
      ['Review conclusion', conclusion?.label ?? 'Not recorded'],
      ['Reviewer note', state.review.note || 'None'],
      ['Reviewer', 'Physician (demo role, not a verified identity)'],
    ],
    footer: 'This is a sample review of public research data, not a clinical record, signature or study sign-off.',
  };
  return (
    <div className="space-y-4">
      <section className="observed-frame" aria-labelledby="phys-result">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <DataBadge kind="geo" />
          <span className="text-[12px] text-muted-foreground">Observed public data. Not fictional, not simulated.</span>
        </div>
        <h3 id="phys-result" className="text-[15px] font-semibold mb-1.5">Overall survival by {r.gene} expression</h3>
        <p className="text-[15px] leading-relaxed">{result}</p>
        <ProvenanceLabel dataset="gse62452" className="mt-2" />
        <a href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE62452" target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[13px] text-primary underline underline-offset-2 min-h-[32px]">
          Open GSE62452 at NCBI GEO <ExternalLink size={12} aria-hidden="true" />
        </a>
      </section>

      <section className="vax-card-compact" aria-labelledby="phys-limits">
        <button type="button" id="phys-limits" aria-expanded={showLimits} className="vax-btn-secondary min-h-[44px] w-full sm:w-auto"
          onClick={() => { setShowLimits(true); step('read'); step('limits'); }}>
          {showLimits ? 'Limitations' : `Show the ${limits.length} limitations`}
        </button>
        {showLimits && (
          <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed list-disc pl-5">
            {limits.map((l) => <li key={l}>{l}</li>)}
          </ul>
        )}
      </section>

      <fieldset className="vax-card-compact" disabled={!showLimits}>
        <legend className="sr-only">Record your review</legend>
        <p className="text-[13.5px] font-semibold mb-2">Your review {!showLimits && <span className="font-normal text-muted-foreground">(read the limitations first)</span>}</p>
        <div className="grid gap-2">
          {CONCLUSIONS.map((c) => (
            <label key={c.id} className={`flex items-center gap-2.5 rounded-full px-4 min-h-[48px] cursor-pointer border ${state.review.conclusion === c.id ? 'border-[var(--rd-ink)] bg-[var(--rd-ink)] text-white' : 'border-white bg-white/70'}`}>
              <input type="radio" name="conclusion" value={c.id} checked={state.review.conclusion === c.id} className="h-4 w-4 accent-[var(--rd-lime)]"
                onChange={() => update((s) => completeStep({ ...s, review: { ...s.review, conclusion: c.id } }, 'physician', 'review', 3))} />
              <span className="text-[14px]">{c.label}</span>
            </label>
          ))}
        </div>
        <label className="block mt-3 text-[12.5px] text-muted-foreground">
          Note (optional, no patient data)
          <textarea className="vax-input mt-1 min-h-[64px]" maxLength={400} value={state.review.note}
            onChange={(e) => update((s) => ({ ...s, review: { ...s.review, note: e.target.value } }))} />
        </label>
        <ExportBar doc={doc} name="oncosync_result_review" disabled={!conclusion} />
      </fieldset>
    </div>
  );
}

// ───────────────────────────────────────────────────────── nurse
function NurseTask({ state, update }: { state: OnboardingState; update: Update }) {
  const [open, setOpen] = useState(state.done.nurse.includes('open'));
  const step = (id: string) => update((s) => completeStep(s, 'nurse', id, 3));
  const v = WORKLIST[0];
  const doc: SampleDoc = {
    title: 'Sample dose documentation and safety handoff',
    dataset: 'fictional',
    rows: [
      ['Visit', `${v.id} | ${v.name} | ${v.time}`],
      ['Product', v.product], ['Lot', v.lot], ['Route and site', `${v.route}, ${v.site}`], ['Dose', v.dose], ['Ordered by', v.orderedBy],
      ['Documentation', state.documented ? 'Confirmed (demo)' : 'Not confirmed'],
      ['Safety note', v.note ? `Grade ${v.note.grade}: ${v.note.term}, ${v.note.onset}` : 'None'],
      ['Handoff', state.handoffAt ? `Handed to sample safety reviewer at ${state.handoffAt}. Not reported to VAERS, a sponsor or an IRB.` : 'Not handed off'],
    ],
    footer: 'Fictional record for training. Real documentation lives in the EHR and immunization registry; real adverse events follow your institution\'s safety process and VAERS where required.',
  };
  return (
    <div className="fiction-frame space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <DataBadge kind="fictional" />
        <span className="text-[12px] text-muted-foreground">Fictional people and lots. Not clinical guidance.</span>
      </div>
      <section aria-labelledby="nurse-list">
        <h3 id="nurse-list" className="text-[15px] font-semibold mb-2">Today's sample list</h3>
        <ul className="divide-y divide-foreground/10 rounded-2xl bg-card border border-border">
          {WORKLIST.map((w, i) => (
            <li key={w.id} className="flex items-center gap-3 px-3 py-2 min-h-[52px]">
              <span className="text-[13px] tabular-nums text-muted-foreground w-12">{w.time}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium truncate">{w.name}</span>
                <span className="block text-[12px] text-muted-foreground">{w.id} · {w.dose}</span>
              </span>
              {i === 0 ? (
                state.documented ? <span className="vax-badge-green">Documented</span> : (
                  <button type="button" className="vax-btn-primary min-h-[44px]" onClick={() => { setOpen(true); step('open'); }} aria-expanded={open}>Open</button>
                )
              ) : <span className="vax-badge-gray">Due</span>}
            </li>
          ))}
        </ul>
      </section>

      {open && (
        <section aria-labelledby="nurse-doc" className="rounded-2xl bg-card border border-border p-3 sm:p-4">
          <h3 id="nurse-doc" className="text-[15px] font-semibold">Dose documentation · {v.id}</h3>
          <p className="text-[12.5px] text-muted-foreground mb-2">Filled from the fictional order. Check it; nothing needs typing again.</p>
          <dl>
            <FieldRow label="Product" value={v.product} from="order" />
            <FieldRow label="Lot" value={v.lot} from="inventory" />
            <FieldRow label="Route and site" value={`${v.route}, ${v.site}`} from="order" />
            <FieldRow label="Dose" value={v.dose} from="schedule" />
            {v.note && <FieldRow label="Observation" value={`Grade ${v.note.grade}: ${v.note.term}, ${v.note.onset}`} from="your 20 min check" />}
          </dl>
          {!state.documented ? (
            <button type="button" className="vax-btn-primary min-h-[44px] mt-3 w-full sm:w-auto" onClick={() => update((s) => completeStep({ ...s, documented: true }, 'nurse', 'confirm', 3))}>
              <Check size={15} aria-hidden="true" /> Confirm documentation
            </button>
          ) : <p className="mt-3 text-[13px] text-emerald-700 dark:text-emerald-400 font-medium">Documentation confirmed (demo).</p>}
        </section>
      )}

      {state.documented && v.note && (
        <section role="alert" aria-labelledby="nurse-alert" className="rounded-2xl border-l-4 border-[#E9B949] bg-[#FFF3E0] dark:bg-amber-950/30 p-3 sm:p-4">
          <h3 id="nurse-alert" className="text-[14.5px] font-semibold">Safety note needs a reviewer</h3>
          <dl className="mt-1 text-[13.5px] grid sm:grid-cols-3 gap-x-4 gap-y-1">
            <div><dt className="text-muted-foreground text-[12px]">Why</dt><dd>Grade {v.note.grade} {v.note.term.toLowerCase()} on {v.id}</dd></div>
            <div><dt className="text-muted-foreground text-[12px]">Owner</dt><dd>Sample safety reviewer</dd></div>
            <div><dt className="text-muted-foreground text-[12px]">Next</dt><dd>Hand off for review</dd></div>
          </dl>
          {state.handoffAt ? (
            <p className="mt-3 text-[13.5px]" role="status">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">Handed off at {time(state.handoffAt)} (demo).</span>{' '}
              Nothing was reported to VAERS, a sponsor or an IRB. At a real site, follow your institution's safety process and{' '}
              <a className="text-primary underline underline-offset-2" href="https://www.cdc.gov/vaccine-safety-systems/vaers/access-use.html" target="_blank" rel="noreferrer">CDC's VAERS guidance</a>.
            </p>
          ) : (
            <button type="button" className="vax-btn-primary min-h-[44px] mt-3 w-full sm:w-auto" onClick={() => update((s) => completeStep({ ...s, handoffAt: new Date().toISOString() }, 'nurse', 'handoff', 3))}>
              Hand off to safety reviewer (demo) <ArrowRight size={15} aria-hidden="true" />
            </button>
          )}
        </section>
      )}
      <ExportBar doc={doc} name="oncosync_dose_handoff" disabled={!state.documented} />
    </div>
  );
}

// ───────────────────────────────────────────────────────── coordinator
const STATUS_CLASS: Record<RecordStatus, string> = { draft: 'vax-badge-gray', query: 'vax-badge-amber', reviewed: 'vax-badge-blue', ready: 'vax-badge-green' };

function CoordinatorTask({ state, update }: { state: OnboardingState; update: Update }) {
  const [openQuery, setOpenQuery] = useState(state.done.coordinator.includes('find') && !state.done.coordinator.includes('ready'));
  const step = (id: string) => update((s) => completeStep(s, 'coordinator', id, 3));
  const target = state.records.find((r) => r.id === 'FICT-S-003')!;
  const counts = useMemo(() => state.records.reduce<Record<RecordStatus, number>>((a, r) => ({ ...a, [r.status]: a[r.status] + 1 }), { draft: 0, query: 0, reviewed: 0, ready: 0 }), [state.records]);
  const setTarget = (patch: Partial<typeof target>, stepId: string) =>
    update((s) => completeStep({ ...s, records: s.records.map((r) => (r.id === target.id ? { ...r, ...patch } : r)) }, 'coordinator', stepId, 3));
  const doc: SampleDoc = {
    title: `Sample study record export · ${STUDY.id}`,
    dataset: 'fictional',
    rows: [['Study', STUDY.title], ['Site', STUDY.site], ['Exported by', 'Research coordinator (demo role, not a verified identity)']],
    table: { head: ['Record', 'Visit', 'Visit date', 'Status'], body: state.records.map((r) => [r.id, r.visit, r.visitDate ?? 'missing', STATUS_LABEL[r.status]]) },
    footer: 'Fictional records. A real study keeps case report forms in the EDC and operations in the CTMS, with role-based export rights and an audit trail.',
  };
  return (
    <div className="fiction-frame space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <DataBadge kind="fictional" />
        <span className="text-[12px] text-muted-foreground">Fictional study. No participant or sponsor data.</span>
      </div>
      <div>
        <h3 className="text-[15px] font-semibold">{STUDY.title}</h3>
        <p className="text-[12.5px] text-muted-foreground">{STUDY.id} · {STUDY.site}</p>
        <div className="flex flex-wrap gap-1.5 mt-2" aria-label="Record status counts">
          {(Object.keys(counts) as RecordStatus[]).map((k) => <span key={k} className={STATUS_CLASS[k]}>{STATUS_LABEL[k]}: {counts[k]}</span>)}
        </div>
      </div>
      <ul className="divide-y divide-foreground/10 rounded-2xl bg-card border border-border">
        {state.records.map((r) => (
          <li key={r.id} className="px-3 py-2 min-h-[52px] flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium">{r.id} · {r.visit}</span>
              <span className="block text-[12px] text-muted-foreground">Visit date: {r.visitDate ?? 'missing'}{r.query && r.status === 'query' ? ` · ${r.query}` : ''}</span>
            </span>
            <span className={STATUS_CLASS[r.status]}>{STATUS_LABEL[r.status]}</span>
            {r.id === target.id && r.status === 'query' && !openQuery && (
              <button type="button" className="vax-btn-primary min-h-[44px]" onClick={() => { setOpenQuery(true); step('find'); }}>Open query</button>
            )}
          </li>
        ))}
      </ul>
      {openQuery && (
        <section aria-labelledby="coord-query" className="rounded-2xl bg-card border border-border p-3 sm:p-4">
          <h3 id="coord-query" className="text-[15px] font-semibold">Query on {target.id}: visit date missing</h3>
          <p className="text-[13.5px] mt-1">
            The linked documentation handoff (FICT-0142, fictional) already holds a visit date of <strong>{HANDOFF_VISIT_DATE}</strong>. Accept it instead of typing it again.
          </p>
          {target.status === 'query' ? (
            <button type="button" className="vax-btn-primary min-h-[44px] mt-3 w-full sm:w-auto" onClick={() => setTarget({ visitDate: HANDOFF_VISIT_DATE, status: 'reviewed' }, 'resolve')}>
              <Check size={15} aria-hidden="true" /> Accept date and resolve
            </button>
          ) : target.status === 'reviewed' ? (
            <button type="button" className="vax-btn-primary min-h-[44px] mt-3 w-full sm:w-auto" onClick={() => { setTarget({ status: 'ready' }, 'ready'); setOpenQuery(false); }}>
              Mark ready for export <ArrowRight size={15} aria-hidden="true" />
            </button>
          ) : null}
        </section>
      )}
      {target.status === 'ready' && <p className="text-[13px] text-emerald-700 dark:text-emerald-400 font-medium" role="status">{target.id} is ready for export. History kept: query resolved from the handoff, no re-entry.</p>}
      <ExportBar doc={doc} name="oncosync_study_record" />
    </div>
  );
}

// ───────────────────────────────────────────────────────── screen
const StartHere = ({ onOpenWorkspace }: { onOpenWorkspace?: () => void }) => {
  const { state, update, reset } = useOnboarding();
  const [resumed] = useState(() => !!state.role && !!state.updatedAt);
  const role = state.role;

  // After a role is picked (not on resume), bring the task into view: on phones it sits below the picker.
  const [picked, setPicked] = useState(0);
  useEffect(() => {
    if (!picked) return;
    const el = document.getElementById('role-task');
    el?.focus({ preventScroll: true });
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el?.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, [picked]);

  const choose = (id: RoleId) => {
    setPicked((n) => n + 1);
    update((s) => {
      const started = { ...s.startedAt, [id]: s.startedAt[id] ?? new Date().toISOString() };
      const next = { ...s, role: id, startedAt: started };
      return id === 'physician' ? completeStep(next, 'physician', 'read', 3) : next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-12">
        <section aria-label="Welcome" className="rd-blob rd-blob-aurora rounded-[28px] p-6 md:p-8 lg:col-span-8 text-white relative overflow-hidden min-h-[260px] flex flex-col justify-between gap-6">
          <span className="rd-chip self-start"><span className="rd-chip-dot" aria-hidden="true">1</span> Sample research workspace</span>
          <GlassOrb size={150} className="absolute right-6 top-6 hidden sm:block lg:hidden xl:block" />
          <div className="relative max-w-xl sm:pr-40 lg:pr-0 xl:pr-32">
            <h2 className="rd-display text-[30px] sm:text-[40px] leading-[1.08]">One useful task in about a minute. <span className="text-white/75">No sign-in.</span></h2>
            <p className="mt-3 text-[14.5px] text-white/85 max-w-lg">Pick your role below. Real survival data is public NCBI GEO. Every person, dose and study record is fictional and marked that way.</p>
          </div>
        </section>
        <section aria-label="How it works" className="rd-ink rounded-[28px] p-6 lg:col-span-4 text-white flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <p className="rd-dot-label text-[11px] text-white/60">How it works</p>
            <VlpClay size={64} className="shrink-0 -my-2" />
          </div>
          <ol className="space-y-3">
            {['Pick the role closest to yours', 'Do one real-looking task', 'Export a watermarked sample'].map((t, i) => (
              <li key={t} className="flex items-center gap-3">
                <span className="rd-dot text-[26px] leading-none text-white/45 w-9">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-[14px] text-white/90">{t}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {resumed && role && (
        <div className="flex flex-wrap items-center gap-2 text-[13px] rounded-full bg-white/70 border border-white px-5 py-3" role="status">
          <span className="font-medium">Welcome back.</span>
          <span className="text-muted-foreground">
            Resumed {roleById(role).title.toLowerCase()}: step {Math.min(state.done[role].length + 1, 3)} of 3, saved at {time(state.updatedAt)}.
          </span>
        </div>
      )}

      <section aria-labelledby="role-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
          <h2 id="role-title" className="rd-display text-[28px] tracking-tight">Pick <span className="text-foreground/40">your role</span></h2>
          <p className="text-[12px] text-muted-foreground flex items-center gap-1"><KeyRound size={12} aria-hidden="true" /> Demo switch only. Real roles come from your institution's sign-in.</p>
        </div>
        <div className="grid gap-4 xl:grid-cols-3" role="radiogroup" aria-label="Role">
          {ROLES.map((r, idx) => {
            const active = role === r.id;
            const finished = !!state.finishedAt[r.id];
            return (
              <button key={r.id} type="button" role="radio" aria-checked={active} onClick={() => choose(r.id)}
                className={`rd-lift text-left rounded-[28px] p-5 min-h-[44px] transition-[transform,box-shadow] duration-200 active:scale-[.98] ${active ? 'rd-ink text-white' : 'rd-glass'}`}>
                <span className="flex items-start gap-3">
                  <Object3D name={ROLE_OBJ[r.id][0]} tint={active ? 'rgba(255,255,255,.12)' : ROLE_OBJ[r.id][1]} size={52} />
                  <span className={`ml-auto rd-dot text-[22px] leading-none ${active ? 'text-white/50' : 'text-foreground/30'}`} aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                </span>
                <span className="flex items-center gap-2 mt-4">
                  <span className="block text-[17px] font-semibold">{r.title}</span>
                  {finished && <span className="rd-chip-dot !h-5 text-[10px]">Done</span>}
                </span>
                <span className={`block text-[12.5px] mt-1 ${active ? 'text-white/65' : 'text-muted-foreground'}`}>{r.who}</span>
                <span className={`block text-[13.5px] mt-2 ${active ? 'text-white/90' : ''}`}>{r.task}</span>
                <span className="block mt-2"><DataBadge kind={r.data} /></span>
              </button>
            );
          })}
        </div>
      </section>

      {role && (
        <section id="role-task" tabIndex={-1} aria-label={`${roleById(role).title} task`} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] outline-none scroll-mt-28">
          <div className="min-w-0 order-2 lg:order-1">
            {role === 'physician' && <PhysicianTask state={state} update={update} />}
            {role === 'nurse' && <NurseTask state={state} update={update} />}
            {role === 'coordinator' && <CoordinatorTask state={state} update={update} />}
          </div>
          <div className="order-1 lg:order-2"><Walkthrough roleId={role} state={state} update={update} /></div>
        </section>
      )}

      <div className="flex flex-col lg:flex-row gap-2 lg:items-center rounded-[28px] lg:rounded-full bg-white/60 border border-white backdrop-blur-xl p-2 lg:pl-5">
        <span className="text-[12.5px] text-muted-foreground max-lg:px-3 max-lg:pt-2 lg:mr-auto" aria-live="polite">
          {state.updatedAt ? `Saved in this browser at ${time(state.updatedAt)}.` : 'Progress saves automatically in this browser.'}
        </span>
        <button type="button" className="vax-btn-ghost min-h-[44px]" onClick={reset}><RotateCcw size={14} aria-hidden="true" /> Start over</button>
        <Link to="/access" className="vax-btn-secondary min-h-[44px]"><KeyRound size={14} aria-hidden="true" /> Production access</Link>
        {onOpenWorkspace && <button type="button" className="vax-btn-primary min-h-[44px]" onClick={onOpenWorkspace}>Go to the full workspace <ArrowRight size={14} aria-hidden="true" /></button>}
      </div>
    </div>
  );
};

export default StartHere;
