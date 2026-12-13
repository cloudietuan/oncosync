import { useState, useId } from 'react';
import { Save, ChevronDown, X } from 'lucide-react';
import type { VaxSession } from '@/hooks/useSessionPersistence';

interface SessionManagerProps {
  sessions: VaxSession[];
  onSave: (name: string) => void;
  onLoad: (name: string) => void;
  onDelete: (name: string) => void;
}

const SessionManager = ({ sessions, onSave, onLoad, onDelete }: SessionManagerProps) => {
  const [name, setName] = useState('');
  const [expanded, setExpanded] = useState(false);
  const uid = useId();

  const handleSave = () => {
    if (!name.trim()) return;
    onSave(name.trim());
    setName('');
  };

  return (
    <div className="vax-card-compact">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        aria-controls={`${uid}-panel`}
        className="flex items-center justify-between w-full text-left min-h-[28px]"
      >
        <div className="flex items-center gap-2">
          <Save size={15} aria-hidden="true" className="text-primary" />
          <span className="text-[13px] font-semibold text-foreground">Sessions</span>
          {sessions.length > 0 && (
            <span className="vax-badge-blue">{sessions.length}</span>
          )}
        </div>
        <ChevronDown size={15} aria-hidden="true" className={`text-muted-foreground ml-2 transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </button>

      {expanded && (
        <div id={`${uid}-panel`} className="mt-4 space-y-3">
          <div className="flex gap-2">
            <label htmlFor={`${uid}-name`} className="sr-only">Session name</label>
            <input
              id={`${uid}-name`}
              className="vax-input flex-1 min-h-[44px]"
              placeholder="Session name..."
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
            />
            <button type="button" onClick={handleSave} className="vax-btn-primary text-xs px-3 min-h-[44px] disabled:opacity-50" disabled={!name.trim()}>
              Save
            </button>
          </div>

          {sessions.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-3">No saved sessions yet</p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {sessions.map(s => (
                <div key={s.name} className="flex items-center justify-between p-2.5 rounded-lg bg-muted group">
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium truncate">{s.name}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {new Date(s.savedAt).toLocaleDateString()} · {s.batches.length} batches · {s.logs.length} events
                    </div>
                  </div>
                  <div className="flex gap-1 ml-2 shrink-0">
                    <button type="button" onClick={() => onLoad(s.name)} className="vax-btn-ghost text-xs px-3 min-h-[44px]">Load</button>
                    <button type="button" onClick={() => onDelete(s.name)} aria-label={`Delete session ${s.name}`} className="vax-btn-ghost min-h-[44px] min-w-[44px] px-2 text-destructive hover:text-destructive"><X size={15} aria-hidden="true" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SessionManager;
