import { useRef, useState } from 'react';
import { Info } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface InfoTooltipProps {
  term: string;
  definition: string;
  className?: string;
}

/** Opens on hover, keyboard focus, click or tap. A click pins it until the next click, Escape or a tap elsewhere. */
const InfoTooltip = ({ term, definition, className = '' }: InfoTooltipProps) => {
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => { setPinned(false); setHover(false); };

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip open={hover || pinned} onOpenChange={setHover}>
        <TooltipTrigger asChild>
          <button
            ref={button}
            type="button"
            onClick={() => (pinned ? close() : setPinned(true))}
            className={`inline-flex items-center justify-center w-4 h-4 rounded-full relative after:absolute after:-inset-[14px] after:content-[''] text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors ${className}`}
            aria-label={`Info about ${term}`}
          >
            <Info size={13} strokeWidth={2.5} />
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          collisionPadding={12}
          className="max-w-[260px] text-xs leading-relaxed"
          onEscapeKeyDown={close}
          onPointerDownOutside={e => { if (!button.current?.contains(e.target as Node)) close(); }}
        >
          <p className="font-semibold text-foreground mb-0.5">{term}</p>
          <p className="text-muted-foreground">{definition}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default InfoTooltip;
