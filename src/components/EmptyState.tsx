import { Check, LibraryBig, Plus, Sparkles } from 'lucide-react';

interface EmptyStateProps {
  onAddOption: () => void;
  onLoadDemo: () => void;
  libraryCount: number;
  onOpenLibrary: () => void;
}

export function EmptyState({ onAddOption, onLoadDemo, libraryCount, onOpenLibrary }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-art" aria-hidden="true">
        <div className="empty-card empty-card-a">
          <span className="ec-dot ec-dot-sage" />
          <span className="ec-line" style={{ width: '62%' }} />
          <span className="ec-line ec-line-soft" style={{ width: '44%' }} />
        </div>
        <div className="empty-card empty-card-b">
          <span className="ec-dot ec-dot-gold" />
          <span className="ec-line" style={{ width: '52%' }} />
          <span className="ec-line ec-line-soft" style={{ width: '68%' }} />
        </div>
        <div className="empty-card empty-card-c">
          <div className="ec-head">
            <span className="ec-badge">VS</span>
            <span className="ec-line" style={{ width: '42%' }} />
          </div>
          <div className="ec-row">
            <span className="ec-check" />
            <span className="ec-line ec-line-soft" style={{ flex: 1 }} />
            <span className="ec-pill" />
          </div>
          <div className="ec-row">
            <span className="ec-check ec-check-accent" />
            <span className="ec-line ec-line-soft" style={{ flex: 1 }} />
            <span className="ec-pill ec-pill-accent" />
          </div>
          <div className="ec-row">
            <span className="ec-check" />
            <span className="ec-line ec-line-soft" style={{ flex: 1 }} />
            <span className="ec-pill" />
          </div>
        </div>
        <div className="empty-seal">
          <Check size={19} strokeWidth={3} />
        </div>
      </div>

      <h2 className="empty-title">Your next good decision starts here.</h2>
      <p className="empty-copy">
        Add the products or services you&rsquo;re considering, then lay out exactly what matters &mdash; side by
        side, in one clear view.
      </p>

      <div className="empty-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={onAddOption}>
          <Plus size={18} aria-hidden="true" />
          Add your first option
        </button>
        <button type="button" className="btn btn-outline btn-lg" onClick={onLoadDemo}>
          <Sparkles size={17} aria-hidden="true" />
          Load sample board
        </button>
      </div>

      {libraryCount > 0 && (
        <button type="button" className="empty-library-link" onClick={onOpenLibrary}>
          <LibraryBig size={15} aria-hidden="true" />
          Open a saved comparison ({libraryCount})
        </button>
      )}

      <p className="empty-footnote">No account needed &middot; Everything stays in this browser</p>
    </div>
  );
}
