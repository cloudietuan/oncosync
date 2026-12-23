import { useEffect, useState } from 'react';
import { termAt, type Term } from '@/data/glossary';

// The page title is skipped so a note never covers it.
const SKIP = 'h1, a, button, input, select, textarea, label, [role="button"], [role="dialog"]';
const WIDTH = 290;
interface Note { term: Term; x: number; y: number; above: boolean }

/** Text node and character under the pointer. Browsers name this differently. */
function textAt(x: number, y: number): { node: Text; at: number } | null {
  const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null; caretRangeFromPoint?: (x: number, y: number) => Range | null };
  const p = doc.caretPositionFromPoint?.(x, y), r = p ? null : doc.caretRangeFromPoint?.(x, y);
  const node = p?.offsetNode ?? r?.startContainer;
  return node?.nodeType === Node.TEXT_NODE ? { node: node as Text, at: p?.offset ?? r!.startOffset } : null;
}

/**
 * On a laptop, resting the cursor on a science word explains it in plain English.
 * The cursor picks up a question mark as soon as it's over a word it knows. Escape closes the note.
 */
export function AskCursor() {
  const [note, setNote] = useState<Note | null>(null);
  useEffect(() => {
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
    const root = document.documentElement, marks = (window as { Highlight?: new (r: Range) => unknown }).Highlight ? (CSS as unknown as { highlights: Map<string, unknown> }).highlights : null;
    let raf = 0, wait = 0, ev: PointerEvent | null = null, node: Text | null = null, start = -1;
    const clear = () => {
      clearTimeout(wait); if (!node) return;
      node = null; start = -1; root.classList.remove('rd-ask'); marks?.delete('ask'); setNote(null);
    };
    const look = () => {
      raf = 0; if (!ev) return;
      const el = ev.target as Element | null;
      if (ev.buttons || ev.pointerType !== 'mouse' || !el?.closest || el.closest(SKIP)) return clear();
      const hit = textAt(ev.clientX, ev.clientY), found = hit && el.contains(hit.node) ? termAt(hit.node.data, hit.at) : null;
      if (!hit || !found) return clear();
      const range = document.createRange(); range.setStart(hit.node, found.start); range.setEnd(hit.node, found.end);
      const { clientX: x, clientY: y } = ev, box = [...range.getClientRects()].find(r => x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2);
      if (!box) return clear();
      if (hit.node === node && found.start === start) return;
      clear(); node = hit.node; start = found.start;
      root.classList.add('rd-ask');
      if (marks) marks.set('ask', new (window as unknown as { Highlight: new (r: Range) => unknown }).Highlight(range));
      wait = window.setTimeout(() => {
        const above = box.bottom + 150 > window.innerHeight;
        setNote({ term: found.term, x: Math.max(12, Math.min(window.innerWidth - WIDTH - 12, box.left + box.width / 2 - WIDTH / 2)), y: above ? box.top - 10 : box.bottom + 26, above });
      }, 280);
    };
    const move = (e: PointerEvent) => { ev = e; if (!raf) raf = requestAnimationFrame(look); };
    // After Escape it stays shut until the cursor reaches another word.
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { clearTimeout(wait); setNote(null); } };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', clear); window.addEventListener('scroll', clear, { passive: true, capture: true }); window.addEventListener('keydown', key);
    root.addEventListener('pointerleave', clear);
    return () => {
      cancelAnimationFrame(raf); clear();
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', clear); window.removeEventListener('scroll', clear, { capture: true }); window.removeEventListener('keydown', key);
      root.removeEventListener('pointerleave', clear);
    };
  }, []);
  if (!note) return null;
  return (
    <div role="tooltip" className="rd-note" style={{ left: note.x, top: note.y, width: WIDTH, translate: note.above ? '0 -100%' : undefined }}>
      <p className="text-[13.5px] font-medium text-[var(--rd-lime)]">{note.term.name}</p>
      <p className="mt-1 text-[13.5px] leading-snug">{note.term.say}</p>
    </div>
  );
}
