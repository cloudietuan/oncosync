import { DATASETS, provenanceLine, type DatasetKey } from '@/data/provenance';

/**
 * Sample exports for the onboarding tasks. Every file says SAMPLE, names its dataset and release,
 * and carries an export timestamp, so a printout can never pass as a clinical or study record.
 */
export const SAMPLE_NOTICE = 'SAMPLE - Research prototype. Not for clinical use. Not a medical, study or safety record.';

export interface SampleDoc {
  title: string;
  dataset: DatasetKey;
  /** Label/value rows for the summary. */
  rows: [string, string][];
  /** Optional table: header plus rows. */
  table?: { head: string[]; body: string[][] };
  footer?: string;
}

/** Machine-readable data type on every CSV row: fictional records can never be filtered back in as observed. */
export const dataType = (d: DatasetKey) => (d === 'fictional' ? 'FICTIONAL' : DATASETS[d].status === 'public' ? 'OBSERVED' : DATASETS[d].status.toUpperCase());

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function sampleCsv(d: SampleDoc, exportedAt = new Date().toISOString()): string {
  const lines = [
    `# ${SAMPLE_NOTICE}`,
    `# ${d.title}`,
    `# Data: ${provenanceLine(d.dataset)}`,
    `# Data kind: ${DATASETS[d.dataset].status}`,
    `# Exported: ${exportedAt}`,
    'field,value,data_type',
    ...d.rows.map(([k, v]) => `${csvCell(k)},${csvCell(v)},${dataType(d.dataset)}`),
  ];
  if (d.table) lines.push('', [...d.table.head, 'data_type'].map(csvCell).join(','), ...d.table.body.map((r) => [...r, dataType(d.dataset)].map(csvCell).join(',')));
  return lines.join('\n') + '\n';
}

// jsPDF's built-in fonts are Latin-1 only: replace typographic characters.
const latin = (s: string) => s.replace(/[–—]/g, '-').replace(/[χ]/g, 'chi').replace(/[β]/g, 'beta').replace(/[≥]/g, '>=').replace(/[≤]/g, '<=').replace(/[·]/g, '|').replace(/[’]/g, "'");

export async function samplePdf(d: SampleDoc, exportedAt = new Date().toISOString()) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const fictional = d.dataset === 'fictional';
  // Diagonal watermark at 12% opacity, rotated -30 degrees (Rondesign spec)
  const GState = (doc as unknown as { GState?: new (o: { opacity: number }) => unknown }).GState;
  if (GState) (doc as unknown as { setGState: (g: unknown) => void }).setGState(new GState({ opacity: 0.12 }));
  doc.setTextColor(fictional ? 194 : 52, fictional ? 65 : 81, fictional ? 107 : 209);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(fictional ? 64 : 90);
  doc.text(fictional ? 'SAMPLE - FICTIONAL' : 'SAMPLE', W / 2, H / 2, { align: 'center', angle: -30 });
  if (GState) (doc as unknown as { setGState: (g: unknown) => void }).setGState(new GState({ opacity: 1 }));
  doc.setFont('helvetica', 'normal');
  // Research banner in the header of every export
  let y = 16;
  doc.setFillColor(255, 244, 214); doc.setDrawColor(233, 185, 73);
  doc.roundedRect(14, y - 6, W - 28, 10, 2, 2, 'FD');
  doc.setFontSize(8.5); doc.setTextColor(107, 69, 0);
  doc.text(latin(SAMPLE_NOTICE), 17, y);
  y += 9;
  // Data-kind strip: rose dashed for fictional, solid accent for observed
  if (fictional) { doc.setDrawColor(194, 65, 107); doc.setLineDashPattern([1.5, 1], 0); doc.setTextColor(163, 48, 79); }
  else { doc.setDrawColor(52, 81, 209); doc.setLineDashPattern([], 0); doc.setTextColor(52, 81, 209); }
  doc.setLineWidth(0.6); doc.roundedRect(14, y - 4.5, W - 28, 7, 1.5, 1.5, 'S'); doc.setLineDashPattern([], 0);
  doc.setFontSize(8); doc.setFont('helvetica', 'bold');
  doc.text(fictional ? 'FICTIONAL SAMPLE RECORDS - invented people and study records, not real patients' : `OBSERVED - ${latin(provenanceLine(d.dataset))}`, 17, y);
  doc.setFont('helvetica', 'normal');
  y += 12;
  doc.setFontSize(17); doc.setTextColor(15, 27, 45);
  doc.text(latin(d.title), 14, y); y += 7;
  doc.setFontSize(8.5); doc.setTextColor(91, 107, 127);
  doc.text(latin(`Data: ${provenanceLine(d.dataset)}  |  Exported ${exportedAt}`), 14, y); y += 10;
  doc.setTextColor(15, 27, 45);
  doc.setFontSize(10);
  for (const [k, v] of d.rows) {
    doc.setFont('helvetica', 'bold'); doc.text(latin(k), 14, y);
    doc.setFont('helvetica', 'normal');
    const wrapped = doc.splitTextToSize(latin(v), W - 82);
    doc.text(wrapped, 68, y);
    y += 5.5 * wrapped.length + 1.5;
  }
  if (d.table) {
    y += 4;
    const cw = (W - 28) / d.table.head.length;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
    d.table.head.forEach((h, i) => doc.text(latin(h), 14 + i * cw, y));
    doc.setDrawColor(232, 237, 244); doc.setLineWidth(0.4); doc.line(14, y + 1.5, W - 14, y + 1.5);
    y += 6; doc.setFont('helvetica', 'normal');
    for (const r of d.table.body) { r.forEach((c, i) => doc.text(latin(c), 14 + i * cw, y)); y += 5.5; }
  }
  if (d.footer) {
    y += 6; doc.setFontSize(8.5); doc.setTextColor(90, 90, 90);
    doc.text(doc.splitTextToSize(latin(d.footer), W - 28), 14, y);
  }
  return doc;
}

export function download(content: string | Blob, type: string, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000); // Safari cancels the save if this runs straight away
}
