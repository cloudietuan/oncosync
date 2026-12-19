import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, TriangleAlert } from 'lucide-react';
import { Object3D } from '@/components/rd/Clay';

/**
 * How real access would work, and what stays out of the prototype. Content follows
 * Second Brain work/research/oncosync-clinician-onboarding.md (Dec 18, 2026); sources linked inline.
 */
const S = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-primary underline underline-offset-2">
    {children}<ExternalLink size={11} aria-hidden="true" />
  </a>
);

const CHECKS: { title: string; body: string; src?: [string, string][] }[] = [
  { title: 'Institutional sign-in with MFA', body: 'You sign in with your organization’s single sign-on and multi-factor authentication. One named account per person, no shared logins. After a timeout you reauthenticate and land back where you were.' },
  { title: 'Site and study permissions', body: 'A site access administrator assigns your role for each site and study: who can view, enter, review, export or sign. Rights are reviewed on a schedule and removed when you leave.', src: [['Medidata iMedidata', 'https://www.medidata.com/wp-content/uploads/2021/03/Getting_Started_With_iMedidata_2023.2.0.pdf'], ['REDCap user rights', 'https://rit.uw.edu/redcap/']] },
  { title: 'Licensure, checked at the source', body: 'An NPI identifies a provider; it does not prove a license. Medical licenses are verified with the state board and nursing licenses through Nursys, only for roles that need them.', src: [['CMS NPI fact sheet', 'https://www.cms.gov/files/document/npi-fact-sheet.pdf'], ['Arizona Medical Board', 'https://www.azmd.gov/DoctorSearch/DoctorSearch/doctor-search'], ['NCSBN verification', 'https://ncsbn.org/nursing-regulation/licensure/license-verification.page']] },
  { title: 'Privileges and study delegation', body: 'Clinical privileges come from the institution. Study tasks come from the delegation log the investigator signs. Neither is self-attested in the app.', src: [['SWOG rostering', 'https://www.swog.org/clinical-trials/frequently-asked-questions/faqs-systems-access-and-rostering-maintenance']] },
  { title: 'Short, role-specific training', body: 'A task-sized walkthrough inside the workflow, with a documented competency check only where a role or study requires it.', src: [['KLAS clinician training', 'https://klasresearch.com/archcollaborative/report/clinician-training-2023/480']] },
];

const SYSTEMS: [string, string][] = [
  ['Clinical documentation', 'The EHR (for example Epic or Oracle Health)'],
  ['Immunization records', 'The state immunization registry, ASIIS in Arizona'],
  ['Study operations', 'The CTMS (for example OnCore)'],
  ['Case report forms', 'The EDC (for example Medidata Rave or REDCap)'],
  ['Research consent', 'The IRB-approved consent process and version'],
  ['Safety reporting', 'The institution’s safety channel, then VAERS, the sponsor or the IRB as each applies'],
];

const OUT: string[] = [
  'Patient sign-up, patient data or uploads containing PHI',
  'Live EHR or immunization registry connections',
  'Self-attested privileges or license document collection',
  'Real consent, e-signatures or study sign-off',
  'Dosing, eligibility or vaccine administration recommendations',
  'Filing any adverse event report',
];

const ProductionAccess = () => (
  <div className="min-h-screen bg-background">
    <header className="h-14 px-4 sm:px-6 flex items-center gap-3 border-b border-foreground/5 sticky top-0 bg-background/95 backdrop-blur z-10">
      <Link to="/?tab=11" className="vax-btn-ghost min-h-[44px] -ml-2"><ArrowLeft size={16} aria-hidden="true" /> Sample workspace</Link>
      <span className="vax-badge-amber ml-auto">Research prototype</span>
    </header>
    <div role="note" className="rd-proto-banner sticky top-14 z-10 gap-2 px-4 text-[13px] text-center">
      <TriangleAlert size={15} aria-hidden="true" className="shrink-0" /><span><strong>Research prototype. Not for clinical use.</strong> Nothing on this page is built yet.</span>
    </div>
    <main id="main-content" className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      <div className="rd-hero">
        <div className="flex items-start gap-5">
        <div className="min-w-0 flex-1">
        <p className="rd-label">Production access</p>
        <h1 className="text-[26px] sm:text-[32px] leading-[1.15] font-bold tracking-[-0.02em] mt-2">What real access to OncoSync would take</h1>
        <p className="text-[15px] text-muted-foreground mt-3 leading-relaxed">
          The sample workspace needs no account because it holds only public research data and fictional records. A clinical or study deployment
          would start only after an institution agrees to own the workflow, names the system of record for each job, and approves the intended use,
          data handling, access policy and validation plan. Nothing on this page is built yet.
        </p>
        </div>
        <Object3D name="clipboard" tint="#fff" size={96} />
        </div>
      </div>

      <section aria-labelledby="checks">
        <h2 id="checks" className="text-[20px] font-bold tracking-tight mb-4">Separate checks, each owned by the institution</h2>
        <ol className="space-y-3">
          {CHECKS.map((c, i) => (
            <li key={c.title} className="vax-card-compact flex gap-3">
              <span className="h-9 w-9 shrink-0 rounded-[12px] bg-[var(--rd-tint-sky)] text-primary grid place-items-center text-[15px] font-extrabold">{i + 1}</span>
              <div>
                <h3 className="text-[15px] font-semibold">{c.title}</h3>
                <p className="text-[14px] leading-relaxed mt-0.5">{c.body}</p>
                {c.src && <p className="text-[12.5px] mt-1.5 flex flex-wrap gap-x-3 gap-y-1">{c.src.map(([l, h]) => <S key={h} href={h}>{l}</S>)}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="systems">
        <h2 id="systems" className="text-[20px] font-bold tracking-tight mb-4">Where each real record lives</h2>
        <dl className="rounded-[24px] bg-card border border-border divide-y divide-border" style={{ boxShadow: 'var(--rd-shadow-md)' }}>
          {SYSTEMS.map(([k, v]) => (
            <div key={k} className="flex flex-col sm:flex-row gap-0.5 sm:gap-4 px-5 py-3.5">
              <dt className="text-[13px] text-muted-foreground sm:w-48 shrink-0">{k}</dt>
              <dd className="text-[14px]">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[13px] text-muted-foreground mt-2">OncoSync would show handoff and reconciliation status, never present a submission as accepted before the receiving system confirms it.</p>
      </section>

      <section aria-labelledby="safety">
        <h2 id="safety" className="text-[20px] font-bold tracking-tight mb-3">Reporting adverse events</h2>
        <p className="text-[14.5px] leading-relaxed">
          OncoSync does not report anything. Start with your institution’s safety process. For vaccines, providers follow{' '}
          <S href="https://www.cdc.gov/vaccine-safety-systems/vaers/access-use.html">CDC’s VAERS reporting guidance</S>. Under an IND, investigators report serious adverse
          events to the sponsor under <S href="https://www.law.cornell.edu/cfr/text/21/312.64">21 CFR 312.64</S> and the protocol, and the sponsor decides on{' '}
          <S href="https://www.fda.gov/drugs/investigational-new-drug-application-ind/ind-application-reporting-ind-safety-reports">FDA IND safety reports</S>. The IRB route applies when required.
          One channel does not replace another.
        </p>
      </section>

      <section aria-labelledby="out">
        <h2 id="out" className="text-[20px] font-bold tracking-tight mb-3">Kept out of the prototype</h2>
        <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 list-disc pl-5 text-[14px]">
          {OUT.map((o) => <li key={o}>{o}</li>)}
        </ul>
        <p className="text-[13px] text-muted-foreground mt-3">
          If OncoSync ever stores electronic records or signatures for FDA-regulated work, <S href="https://www.fda.gov/regulatory-information/search-fda-guidance-documents/electronic-systems-electronic-records-and-electronic-signatures-clinical-investigations-questions">Part 11 validation</S> and,
          where it handles ePHI, <S href="https://www.hhs.gov/hipaa/for-professionals/security/laws-regulations/index.html">HIPAA Security Rule</S> controls come first. A demo audit log confers no compliance status.
        </p>
      </section>

      <Link to="/?tab=11" className="vax-btn-primary min-h-[44px]"><ArrowLeft size={15} aria-hidden="true" /> Back to the sample workspace</Link>
    </main>
  </div>
);

export default ProductionAccess;
