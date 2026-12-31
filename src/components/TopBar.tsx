import { AlertCircle, CheckCircle2, Download, FilePlus2, LibraryBig, Loader2 } from 'lucide-react';
import { BrandMark } from './BrandMark';
import type { SaveState } from '../types';

interface TopBarProps {
  saveState: SaveState;
  libraryCount: number;
  onOpenLibrary: () => void;
  onNew: () => void;
  newDisabled: boolean;
  onExport: () => void;
  exportDisabled: boolean;
}

export function TopBar({
  saveState,
  libraryCount,
  onOpenLibrary,
  onNew,
  newDisabled,
  onExport,
  exportDisabled,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="brand" aria-label="Compara">
        <BrandMark />
        <div className="brand-word">
          <span className="brand-name">Compara</span>
          <span className="brand-tag">Compare with clarity</span>
        </div>
      </div>

      <div className="topbar-actions">
        <span
          className={`save-chip save-${saveState}`}
          role="status"
          aria-live="polite"
          title="Your comparison is saved automatically in this browser."
        >
          {saveState === 'saved' && <CheckCircle2 size={15} aria-hidden="true" />}
          {saveState === 'saving' && <Loader2 size={15} className="spin" aria-hidden="true" />}
          {saveState === 'error' && <AlertCircle size={15} aria-hidden="true" />}
          <span className="save-chip-text">
            {saveState === 'saved' && 'Saved'}
            {saveState === 'saving' && 'Saving…'}
            {saveState === 'error' && 'Not saved'}
          </span>
        </span>

        <button
          type="button"
          className="btn btn-ghost topbar-library"
          onClick={onOpenLibrary}
          aria-haspopup="dialog"
          aria-label={
            libraryCount > 0
              ? `Open library, ${libraryCount} saved comparison${libraryCount === 1 ? '' : 's'}`
              : 'Open library'
          }
          title="Your saved comparisons"
        >
          <LibraryBig size={17} aria-hidden="true" />
          <span className="btn-label">Library</span>
          {libraryCount > 0 && (
            <span className="lib-badge" aria-hidden="true">
              {libraryCount}
            </span>
          )}
        </button>

        <button
          type="button"
          className="btn btn-ghost topbar-new"
          onClick={onNew}
          disabled={newDisabled}
          title={
            newDisabled
              ? 'You’re already on a fresh comparison'
              : 'Start a new comparison — this one stays saved in your library'
          }
        >
          <FilePlus2 size={17} aria-hidden="true" />
          <span className="btn-label">New</span>
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onExport}
          disabled={exportDisabled}
          title={exportDisabled ? 'Add an option first to export a comparison' : 'Export a polished PDF comparison table'}
        >
          <Download size={17} aria-hidden="true" />
          <span>Export PDF</span>
        </button>
      </div>
    </header>
  );
}
