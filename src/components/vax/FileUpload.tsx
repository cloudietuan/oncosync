import { useState, useRef } from 'react';
import Papa from 'papaparse';

interface FileUploadProps {
  label: string;
  onLoad: (data: Record<string, string>[], fileName: string) => void;
  hint?: string;
  disabled?: boolean;
}

const FileUpload = ({ label, onLoad, hint, disabled = false }: FileUploadProps) => {
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = label.replace(/\s+/g, '-').toLowerCase();

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => onLoad(res.data as Record<string, string>[], file.name),
    });
  };

  return (
    <button
      type="button"
      className={`vax-file-upload w-full text-left ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      onClick={() => !disabled && inputRef.current?.click()}
      disabled={disabled}
      aria-label={disabled ? `${label} (confirm no patient identifiers first)` : label}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        onChange={handleFile}
        className="hidden"
        id={inputId}
        disabled={disabled}
        tabIndex={-1}
      />
      <div className="text-[13px] font-medium text-foreground">{fileName || label}</div>
      {hint && <div className="text-[11px] text-muted-foreground mt-1">{hint}</div>}
    </button>
  );
};

export default FileUpload;
