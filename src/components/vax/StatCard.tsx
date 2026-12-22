import InfoTooltip from './InfoTooltip';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  tooltip?: { term: string; definition: string };
  tone?: 'glass' | 'ink' | 'blob';
}

const StatCard = ({ label, value, sub, tooltip, tone = 'glass' }: StatCardProps) => (
  <div className={`${tone === 'ink' ? 'rd-ink text-white' : tone === 'blob' ? 'rd-blob rd-blob-aurora text-white' : 'rd-glass'} rounded-[24px] px-5 py-4 h-full flex flex-col justify-between gap-3`}>
    <div className="flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full bg-[var(--rd-lime)] ring-1 ring-black/20" aria-hidden="true" />
      <span className={`rd-dot-label text-[10.5px] ${tone !== 'glass' ? 'text-white/65' : 'text-muted-foreground'}`}>{label}</span>
      {tooltip && <InfoTooltip term={tooltip.term} definition={tooltip.definition} />}
    </div>
    <div>
      <div className={`rd-dot text-[34px] leading-none tabular-nums ${tone !== 'glass' ? 'text-white' : 'text-foreground'}`}>{value}</div>
      {sub && <div className={`text-[11.5px] mt-1.5 ${tone !== 'glass' ? 'text-white/65' : 'text-muted-foreground'}`}>{sub}</div>}
    </div>
  </div>
);

export default StatCard;
