import { useId, useState, type ReactNode } from 'react';
import { Plus } from 'lucide-react';

/** Extra photos, posters and charts. Nothing inside loads until it is opened. */
export function More({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="mt-4 sm:mt-5">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}
        className="rd-pill-light min-h-[48px] w-full justify-center px-6 text-[15px] sm:w-auto">
        <Plus size={16} aria-hidden="true" className={`transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-45' : ''}`} />
        {open ? 'Show less' : label}
      </button>
      <div id={id} hidden={!open} className="mt-4 sm:mt-5">{open && children}</div>
    </div>
  );
}
