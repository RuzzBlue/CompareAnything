import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlignLeft, AlertCircle, Download, Image as ImageIcon, Loader2, StickyNote, X } from 'lucide-react';
import type { ComparisonDoc } from '../types';
import type { ExportOptions, PdfPageSize } from '../lib/exportPdf';

interface ExportDialogProps {
  open: boolean;
  doc: ComparisonDoc;
  exporting: boolean;
  error: string | null;
  onClose: () => void;
  onExport: (options: ExportOptions) => void;
}

const PAGE_SIZES: { value: PdfPageSize; label: string; note: string }[] = [
  { value: 'a4', label: 'A4', note: 'Classic' },
  { value: 'a3', label: 'A3', note: 'Roomier' },
  { value: 'letter', label: 'Letter', note: 'US standard' },
];

function defaultPageSize(optionCount: number): PdfPageSize {
  if (optionCount > 4) return 'a3';
  const language = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : '';
  return language.startsWith('en-us') ? 'letter' : 'a4';
}

interface ToggleRowProps {
  icon: ReactNode;
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  disabledHint?: string;
  onChange: (next: boolean) => void;
}

function ToggleRow({ icon, label, hint, checked, disabled, disabledHint, onChange }: ToggleRowProps) {
  return (
    <div className={`toggle-row${disabled ? ' is-disabled' : ''}`}>
      <span className="toggle-icon" aria-hidden="true">
        {icon}
      </span>
      <div className="toggle-copy">
        <span className="toggle-label">{label}</span>
        <span className="toggle-hint">{disabled ? (disabledHint ?? hint) : hint}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked && !disabled}
        aria-label={label}
        className={`switch${checked && !disabled ? ' is-on' : ''}`}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span className="switch-knob" />
      </button>
    </div>
  );
}

export function ExportDialog({ open, doc, exporting, error, onClose, onExport }: ExportDialogProps) {
  const [includePhotos, setIncludePhotos] = useState(true);
  const [includeDescriptions, setIncludeDescriptions] = useState(true);
  const [includeNotes, setIncludeNotes] = useState(true);
  const [pageSize, setPageSize] = useState<PdfPageSize>('a4');
  const dialogRef = useRef<HTMLDivElement>(null);

  const hasPhotos = doc.options.some((option) => Boolean(option.image || option.cover));
  const hasDescriptions = doc.options.some((option) => option.description.trim().length > 0);
  const hasNotes = doc.notes.trim().length > 0;
  const optionsCount = doc.options.length;
  const criteriaCount = doc.criteria.length;

  useEffect(() => {
    if (!open) return;
    setIncludePhotos(doc.options.some((option) => Boolean(option.image || option.cover)));
    setIncludeDescriptions(true);
    setIncludeNotes(doc.notes.trim().length > 0);
    setPageSize(defaultPageSize(doc.options.length));
    const timer = window.setTimeout(() => dialogRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [open, doc]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !exporting) onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, exporting, onClose]);

  if (!open) return null;

  const handleExport = () => {
    onExport({
      includePhotos: includePhotos && hasPhotos,
      includeDescriptions: includeDescriptions && hasDescriptions,
      includeNotes: includeNotes && hasNotes,
      pageSize,
    });
  };

  const sizeLabel = PAGE_SIZES.find((size) => size.value === pageSize)?.label ?? 'A4';

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !exporting) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="export-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        tabIndex={-1}
      >
        <button type="button" className="export-close" onClick={onClose} disabled={exporting} aria-label="Close export dialog">
          <X size={18} aria-hidden="true" />
        </button>

        <div className="export-head">
          <div className="export-preview" aria-hidden="true">
            <div className="ep-paper ep-paper-back" />
            <div className="ep-paper ep-paper-front">
              <div className="ep-top">
                <span className="ep-brand" />
                <span className="ep-line" style={{ width: 26 }} />
                <span className="ep-pill" />
              </div>
              <div className="ep-heading">
                <span className="ep-title-line" />
                <span className="ep-sub-line" />
              </div>
              <div className="ep-table">
                <div className="ep-col ep-col-label">
                  <span className="ep-block" />
                  <span className="ep-thin" />
                  <span className="ep-thin" />
                  <span className="ep-thin ep-short" />
                </div>
                <div className="ep-col">
                  <span className="ep-photo ep-photo-a" />
                  <span className="ep-thin" />
                  <span className="ep-thin ep-short" />
                  <span className="ep-thin" />
                </div>
                <div className="ep-col">
                  <span className="ep-photo ep-photo-b" />
                  <span className="ep-thin" />
                  <span className="ep-thin ep-short" />
                  <span className="ep-thin" />
                </div>
                <div className="ep-col">
                  <span className="ep-photo ep-photo-c" />
                  <span className="ep-thin" />
                  <span className="ep-thin ep-short" />
                  <span className="ep-thin" />
                </div>
              </div>
            </div>
          </div>

          <div className="export-heading-copy">
            <p className="eyebrow eyebrow-small">
              <span className="eyebrow-line" aria-hidden="true" />
              Ready when you are
            </p>
            <h2 id="export-title" className="export-title">
              Export your comparison
            </h2>
            <p className="export-sub">
              A polished, ready-to-share PDF, designed right here in your browser.
            </p>
          </div>
        </div>

        <div className="export-body">
          <section className="export-section" aria-label="Include in PDF">
            <h3 className="export-section-title">Include</h3>
            <div className="toggle-list">
              <ToggleRow
                icon={<ImageIcon size={17} />}
                label="Photos"
                hint="Option photos and text covers in the table header"
                disabled={!hasPhotos}
                disabledHint="No photos or covers yet"
                checked={includePhotos}
                onChange={setIncludePhotos}
              />
              <ToggleRow
                icon={<AlignLeft size={17} />}
                label="Descriptions"
                hint="The overview paragraph under each option"
                disabled={!hasDescriptions}
                disabledHint="No descriptions written yet"
                checked={includeDescriptions}
                onChange={setIncludeDescriptions}
              />
              <ToggleRow
                icon={<StickyNote size={17} />}
                label="Decision notes"
                hint="Your closing thoughts and next steps"
                disabled={!hasNotes}
                disabledHint="No decision notes yet"
                checked={includeNotes}
                onChange={setIncludeNotes}
              />
            </div>
          </section>

          <section className="export-section" aria-label="Page size">
            <h3 className="export-section-title">Page size</h3>
            <div className="size-grid" role="radiogroup" aria-label="Page size">
              {PAGE_SIZES.map((size) => (
                <button
                  key={size.value}
                  type="button"
                  role="radio"
                  aria-checked={pageSize === size.value}
                  className={`size-option${pageSize === size.value ? ' is-active' : ''}`}
                  disabled={exporting}
                  onClick={() => setPageSize(size.value)}
                >
                  <span className="size-name">{size.label}</span>
                  <span className="size-note">{size.note}</span>
                </button>
              ))}
            </div>
          </section>

          {error && (
            <div className="export-error" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="export-footer">
          <span className="export-summary">
            {optionsCount} option{optionsCount === 1 ? '' : 's'} &middot; {criteriaCount} characteristic
            {criteriaCount === 1 ? '' : 's'} &middot; {sizeLabel} landscape
          </span>
          <div className="export-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={exporting}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleExport} disabled={exporting}>
              {exporting ? (
                <>
                  <Loader2 size={17} className="spin" aria-hidden="true" />
                  Designing your PDF…
                </>
              ) : (
                <>
                  <Download size={17} aria-hidden="true" />
                  Export PDF
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
