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

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function sampleCsv(d: SampleDoc, exportedAt = new Date().toISOString()): string {
  const lines = [
    `# ${SAMPLE_NOTICE}`,
    `# ${d.title}`,
    `# Data: ${provenanceLine(d.dataset)}`,
    `# Data kind: ${DATASETS[d.dataset].status}`,
    `# Exported: ${exportedAt}`,
    'field,value',
    ...d.rows.map(([k, v]) => `${csvCell(k)},${csvCell(v)}`),
  ];
  if (d.table) lines.push('', d.table.head.map(csvCell).join(','), ...d.table.body.map((r) => r.map(csvCell).join(',')));
  return lines.join('\n') + '\n';
}

// jsPDF's built-in fonts are Latin-1 only: replace typographic characters.
const latin = (s: string) => s.replace(/[–—]/g, '-').replace(/[χ]/g, 'chi').replace(/[β]/g, 'beta').replace(/[≥]/g, '>=').replace(/[≤]/g, '<=').replace(/[·]/g, '|').replace(/[’]/g, "'");

export async function samplePdf(d: SampleDoc, exportedAt = new Date().toISOString()) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  // diagonal watermark
  doc.setTextColor(235, 205, 215);
  doc.setFontSize(90);
  doc.text('SAMPLE', W / 2, H / 2, { align: 'center', angle: 35 });
  let y = 18;
  doc.setFillColor(253, 236, 242);
  doc.rect(14, y - 6, W - 28, 10, 'F');
  doc.setFontSize(8.5); doc.setTextColor(150, 30, 70);
  doc.text(latin(SAMPLE_NOTICE), 17, y);
  y += 14;
  doc.setFontSize(16); doc.setTextColor(17, 94, 107);
  doc.text(latin(d.title), 14, y); y += 7;
  doc.setFontSize(8.5); doc.setTextColor(90, 90, 90);
  doc.text(latin(`Data: ${provenanceLine(d.dataset)}  |  Exported ${exportedAt}`), 14, y); y += 10;
  doc.setTextColor(24, 24, 27);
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
    doc.line(14, y + 1.5, W - 14, y + 1.5);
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
  setTimeout(() => URL.revokeObjectURL(a.href), 0);
}
