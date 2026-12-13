import { useState } from 'react';
import AlertBox from './AlertBox';
import ProvenanceLabel from './ProvenanceLabel';
import InfoTooltip from './InfoTooltip';
import type { Batch } from '@/data/gse62452';

interface WetLabProps {
  batches: Batch[];
  setBatches: (batches: Batch[]) => void;
}

const WetLab = ({ batches, setBatches }: WetLabProps) => {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    id: '', date: '', volume: 1000, iptg: 1.0, hours: 4, sds: '', linker: 'SMPH', peptide: 'v3', notes: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBatches([...batches, { ...form, status: 'in_progress', gel: true } as Batch]);
    setShowForm(false);
    setForm({ id: '', date: '', volume: 1000, iptg: 1.0, hours: 4, sds: '', linker: 'SMPH', peptide: 'v3', notes: '' });
  };

  return (
    <div className="space-y-6">
      <AlertBox variant="warning" title="Simulated demo data" description="The pre-loaded batches (QB-2024-001 to 003) are example records, not results from a real production run. Batches you add are stored only in this browser." />

      <div className="flex justify-end">
        <button onClick={() => setShowForm(!showForm)} className="vax-btn-primary shrink-0 min-h-[44px]" aria-expanded={showForm}>
          {showForm ? 'Cancel' : 'New batch'}
        </button>
      </div>

      {showForm && (
        <div className="vax-card">
          <h3 className="font-semibold text-sm mb-4">Log New Batch</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="wetlab-batch-id" className="vax-label">Batch ID</label>
              <input id="wetlab-batch-id" className="vax-input" value={form.id} onChange={e => setForm({ ...form, id: e.target.value })} placeholder="QB-2024-XXX" required />
            </div>
            <div>
              <label htmlFor="wetlab-date" className="vax-label">Date</label>
              <input id="wetlab-date" className="vax-input" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required />
            </div>
            <div>
              <label htmlFor="wetlab-volume-ml" className="vax-label">Volume (mL)</label>
              <input id="wetlab-volume-ml" className="vax-input" type="number" value={form.volume} onChange={e => setForm({ ...form, volume: +e.target.value })} />
            </div>
            <div>
              <label htmlFor="wetlab-iptg-mm" className="vax-label">IPTG (mM)</label>
              <input id="wetlab-iptg-mm" className="vax-input" type="number" step="0.1" value={form.iptg} onChange={e => setForm({ ...form, iptg: +e.target.value })} />
            </div>
            <div>
              <label htmlFor="wetlab-induction-time-hrs" className="vax-label">Induction Time (hrs)</label>
              <input id="wetlab-induction-time-hrs" className="vax-input" type="number" value={form.hours} onChange={e => setForm({ ...form, hours: +e.target.value })} />
            </div>
            <div>
              <label htmlFor="wetlab-linker" className="vax-label">Linker</label>
              <select id="wetlab-linker" className="vax-input" value={form.linker} onChange={e => setForm({ ...form, linker: e.target.value })}>
                <option>SMPH</option><option>Sulfo-SMCC</option><option>LC-SMCC</option>
              </select>
            </div>
            <div>
              <label htmlFor="wetlab-peptide-version" className="vax-label">Peptide Version</label>
              <select id="wetlab-peptide-version" className="vax-input" value={form.peptide} onChange={e => setForm({ ...form, peptide: e.target.value })}>
                <option>v2</option><option>v3</option>
              </select>
            </div>
            <div>
              <label htmlFor="wetlab-sds-page-kda" className="vax-label">SDS-PAGE (kDa)</label>
              <input id="wetlab-sds-page-kda" className="vax-input" type="number" step="0.1" value={form.sds} onChange={e => setForm({ ...form, sds: e.target.value })} placeholder="~3.5" />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="wetlab-notes" className="vax-label">Notes</label>
              <input id="wetlab-notes" className="vax-input" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Observations..." />
            </div>
            <div className="flex items-end">
              <button type="submit" className="vax-btn-primary w-full">Save</button>
            </div>
          </form>
        </div>
      )}

      <div className="vax-card overflow-x-auto">
        <ProvenanceLabel dataset="simulated" className="mb-2" />
        <table>
          <thead>
            <tr>
              <th>Batch ID</th><th>Date</th><th>Volume</th><th>IPTG <InfoTooltip term="IPTG" definition="Isopropyl β-D-1-thiogalactopyranoside — a chemical inducer that triggers protein expression in E. coli bacteria carrying the VLP gene." /></th><th>Induction</th><th>Linker <InfoTooltip term="Linker" definition="A bifunctional crosslinker (e.g., SMPH) that chemically attaches the target antigen peptide to the surface of the VLP carrier." /></th><th>Peptide</th><th>SDS-PAGE <InfoTooltip term="SDS-PAGE" definition="Sodium Dodecyl Sulfate Polyacrylamide Gel Electrophoresis — a technique to verify protein size and confirm successful VLP-peptide conjugation." /></th><th>Status</th><th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {batches.map(b => (
              <tr key={b.id}>
                <td className="font-medium">{b.id}</td>
                <td>{b.date}</td>
                <td>{b.volume} mL</td>
                <td>{b.iptg} mM</td>
                <td>{b.hours}h</td>
                <td>{b.linker}</td>
                <td><span className="vax-badge-violet">{b.peptide}</span></td>
                <td>{b.sds ? `${b.sds} kDa` : '—'}</td>
                <td><span className={b.status === 'completed' ? 'vax-badge-green' : 'vax-badge-amber'}>{b.status === 'completed' ? 'Completed' : 'In Progress'}</span></td>
                <td className="text-muted-foreground">{b.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="vax-card">
        <h3 className="font-semibold text-sm mb-4">Protocol Overview</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <div className="text-xs font-medium text-blue-600 mb-1">1. Expression</div>
            <p className="text-xs text-muted-foreground">E. coli BL21(DE3) with IPTG induction at 18°C overnight</p>
          </div>
          <div>
            <div className="text-xs font-medium text-blue-600 mb-1">2. Purification</div>
            <p className="text-xs text-muted-foreground">Ammonium sulfate precipitation + size exclusion chromatography</p>
          </div>
          <div>
            <div className="text-xs font-medium text-blue-600 mb-1">3. Conjugation</div>
            <p className="text-xs text-muted-foreground">SMPH bifunctional linker + ApoC1 peptide coupling</p>
          </div>
          <div>
            <div className="text-xs font-medium text-blue-600 mb-1">4. Quality Control</div>
            <p className="text-xs text-muted-foreground">SDS-PAGE, DLS sizing, endotoxin testing</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WetLab;
