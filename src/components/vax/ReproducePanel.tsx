import { useState } from 'react';
import { Check, Copy, Link2, RotateCcw } from 'lucide-react';

interface ReproducePanelProps {
  /** Short label for what is being reproduced, e.g. "Kaplan-Meier figure". */
  figure: string;
  config: Record<string, unknown>;
  shareUrl: string;
  isDefault: boolean;
  onReproduce: () => void;
}

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

/**
 * "Reproduce this figure": one click restores the documented default
 * configuration; the active configuration is shown and copyable as JSON or a link.
 */
const ReproducePanel = ({ figure, config, shareUrl, isDefault, onReproduce }: ReproducePanelProps) => {
  const [copied, setCopied] = useState<'json' | 'link' | null>(null);
  const json = JSON.stringify(config, null, 2);
  const doCopy = async (what: 'json' | 'link') => {
    if (await copy(what === 'json' ? json : shareUrl)) {
      setCopied(what);
      setTimeout(() => setCopied(null), 1600);
    }
  };
  return (
    <section className="vax-card-compact space-y-3" aria-label={`Reproduce the ${figure}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[13px] font-semibold">Reproduce this figure</h3>
          <p className="text-[12px] text-muted-foreground">
            {isDefault ? 'Showing the documented default configuration.' : 'Settings differ from the documented defaults.'}
          </p>
        </div>
        <button type="button" onClick={onReproduce} disabled={isDefault} className="vax-btn-primary min-h-[44px] text-[13px] disabled:opacity-50">
          <RotateCcw size={14} aria-hidden="true" /> Use documented defaults
        </button>
      </div>
      <pre className="max-h-48 overflow-auto rounded-lg bg-background/80 p-3 text-[12px] leading-relaxed font-mono" aria-label="Current configuration (JSON)" tabIndex={0}>
        {json}
      </pre>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => doCopy('json')} className="vax-btn-secondary min-h-[44px] text-[13px]">
          {copied === 'json' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />} {copied === 'json' ? 'Copied' : 'Copy config'}
        </button>
        <button type="button" onClick={() => doCopy('link')} className="vax-btn-secondary min-h-[44px] text-[13px]">
          {copied === 'link' ? <Check size={14} aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />} {copied === 'link' ? 'Copied' : 'Copy link'}
        </button>
        <span role="status" aria-live="polite" className="sr-only">{copied ? 'Copied to clipboard' : ''}</span>
      </div>
      <p className="text-[11.5px] text-muted-foreground break-all">Link: <a href={shareUrl} className="text-primary underline underline-offset-2">{shareUrl}</a></p>
    </section>
  );
};

export default ReproducePanel;
