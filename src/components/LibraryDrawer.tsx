import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Clock, LibraryBig, Lock, Plus, Search, StickyNote, Trash2, X } from 'lucide-react';
import type { LibraryEntry } from '../types';
import { accentForIndex } from '../constants';
import { docTitle } from '../lib/doc';
import { formatEditedTime } from '../lib/format';
import { loadLibraryCovers } from '../lib/storage';

interface LibraryDrawerProps {
  open: boolean;
  entries: LibraryEntry[];
  activeId: string | null;
  newDisabled: boolean;
  /** True while a confirmation dialog sits on top of the drawer. */
  suspended: boolean;
  onClose: () => void;
  onOpenEntry: (id: string) => void | Promise<void>;
  onDeleteEntry: (entry: LibraryEntry) => void;
  onNewComparison: () => void;
}

function plural(count: number, singular: string): string {
  return `${count} ${singular}${count === 1 ? '' : 's'}`;
}

/** Cover art: the first uploaded photo, or a tiny "VS" tile built from option accents. */
function Cover({ entry, cover }: { entry: LibraryEntry; cover?: string | null }) {
  if (cover) {
    return (
      <span className="lib-thumb" aria-hidden="true">
        <img src={cover} alt="" draggable={false} />
      </span>
    );
  }

  const tiles = entry.preview.slice(0, 2);
  const first = accentForIndex(tiles[0]?.accent ?? 0);
  const second = accentForIndex(tiles[1]?.accent ?? 1);

  return (
    <span className="lib-thumb" aria-hidden="true">
      <span
        className="lib-thumb-art"
        style={{ background: `linear-gradient(150deg, ${first.soft} 0%, ${second.soft} 100%)` }}
      >
        {tiles.length === 0 ? (
          <span className="lib-thumb-tile lib-thumb-tile-solo" style={{ background: first.color }}>
            VS
          </span>
        ) : (
          <>
            <span className="lib-thumb-tile" style={{ background: first.color }}>
              {tiles[0].initial}
            </span>
            {tiles[1] && (
              <span className="lib-thumb-tile lib-thumb-tile-b" style={{ background: second.color }}>
                {tiles[1].initial}
              </span>
            )}
          </>
        )}
      </span>
    </span>
  );
}

export function LibraryDrawer({
  open,
  entries,
  activeId,
  newDisabled,
  suspended,
  onClose,
  onOpenEntry,
  onDeleteEntry,
  onNewComparison,
}: LibraryDrawerProps) {
  const [query, setQuery] = useState('');
  const [covers, setCovers] = useState<Record<string, string | null>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const suspendedRef = useRef(suspended);
  suspendedRef.current = suspended;

  // Fresh search on every visit.
  useEffect(() => {
    if (open) {
      setQuery('');
      setBusyId(null);
    }
  }, [open]);

  // Scroll lock, Escape to close, focus in on open / back to the trigger on close.
  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => drawerRef.current?.focus(), 50);
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !suspendedRef.current) onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  // Pull cover photos for the listed comparisons while the drawer is open.
  const idsKey = useMemo(() => entries.map((entry) => entry.id).join('|'), [entries]);
  useEffect(() => {
    if (!open || !idsKey) return;
    let alive = true;
    loadLibraryCovers(idsKey.split('|'))
      .then((map) => {
        if (alive) setCovers((previous) => ({ ...previous, ...map }));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [open, idsKey]);

  const normalizedQuery = query.trim().toLowerCase();
  const visible = normalizedQuery
    ? entries.filter((entry) => `${entry.title} ${entry.company}`.toLowerCase().includes(normalizedQuery))
    : entries;
  const showSearch = entries.length > 2;

  const handleOpen = async (entry: LibraryEntry) => {
    if (busyId) return;
    setBusyId(entry.id);
    try {
      await onOpenEntry(entry.id);
    } finally {
      setBusyId(null);
    }
  };

  if (!open) return null;

  return createPortal(
    <div
      className="drawer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !suspended) onClose();
      }}
    >
      <aside
        ref={drawerRef}
        className="library-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="library-title"
        tabIndex={-1}
      >
        <header className="lib-head">
          <button type="button" className="lib-close" onClick={onClose} aria-label="Close library">
            <X size={18} aria-hidden="true" />
          </button>
          <p className="eyebrow eyebrow-small">
            <span className="eyebrow-line" aria-hidden="true" />
            Your library
          </p>
          <h2 id="library-title" className="lib-title">
            Saved comparisons
          </h2>
          <p className="lib-sub">
            Every change is saved automatically. Pick up where you left off, or clear out what you no longer need.
          </p>
        </header>

        <div className="lib-toolbar">
          {showSearch ? (
            <label className="lib-search">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by title or company"
                aria-label="Search saved comparisons"
                autoComplete="off"
                spellCheck={false}
              />
              {query && (
                <button
                  type="button"
                  className="lib-search-clear"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </label>
          ) : (
            <span className="lib-count">
              {entries.length === 0 ? 'Nothing saved yet' : `${plural(entries.length, 'comparison')} saved`}
            </span>
          )}
          <button
            type="button"
            className="btn btn-outline lib-new"
            onClick={onNewComparison}
            disabled={newDisabled}
            title={
              newDisabled
                ? 'You’re already on a fresh comparison'
                : 'Start a new comparison — this one stays in your library'
            }
          >
            <Plus size={16} aria-hidden="true" />
            <span>
              New<span className="lib-new-extra"> comparison</span>
            </span>
          </button>
        </div>

        <div className="lib-body">
          {entries.length === 0 ? (
            <div className="lib-empty">
              <span className="lib-empty-mark" aria-hidden="true">
                <LibraryBig size={26} />
              </span>
              <h3 className="lib-empty-title">Your library is ready when you are.</h3>
              <p className="lib-empty-copy">
                Start a comparison on the board and it will be saved here automatically. Nothing is lost when you
                begin a new one.
              </p>
              <button type="button" className="btn btn-dark" onClick={onClose}>
                Back to the board
              </button>
            </div>
          ) : visible.length === 0 ? (
            <div className="lib-empty lib-empty-search">
              <h3 className="lib-empty-title">No comparisons match “{query.trim()}”.</h3>
              <p className="lib-empty-copy">
                Try a different word, or clear the search to see everything in your library.
              </p>
              <button type="button" className="btn btn-outline" onClick={() => setQuery('')}>
                Clear search
              </button>
            </div>
          ) : (
            <ul className="lib-list">
              {visible.map((entry) => {
                const isActive = entry.id === activeId;
                const label = docTitle(entry.title);
                return (
                  <li key={entry.id} className={`lib-card${isActive ? ' is-active' : ''}`}>
                    <button
                      type="button"
                      className="lib-card-open"
                      onClick={() => void handleOpen(entry)}
                      aria-current={isActive ? 'true' : undefined}
                      aria-busy={busyId === entry.id || undefined}
                    >
                      <Cover entry={entry} cover={covers[entry.id]} />
                      <span className="lib-card-copy">
                        <span className="lib-card-title-row">
                          <span className="lib-card-title">{label}</span>
                          {isActive && (
                            <span className="lib-now">
                              <Check size={11} strokeWidth={3} aria-hidden="true" />
                              Open now
                            </span>
                          )}
                        </span>
                        <span className="lib-card-meta">
                          {entry.company && (
                            <>
                              <span className="lib-company">{entry.company}</span>
                              <span className="lib-dot" aria-hidden="true" />
                            </>
                          )}
                          <span>{plural(entry.optionCount, 'option')}</span>
                          <span className="lib-dot" aria-hidden="true" />
                          <span>{plural(entry.criterionCount, 'characteristic')}</span>
                        </span>
                        <span className="lib-card-foot">
                          <span className="lib-card-time">
                            <Clock size={12} aria-hidden="true" />
                            Edited {formatEditedTime(entry.updatedAt)}
                          </span>
                          {entry.hasNotes && (
                            <span className="lib-note-tag">
                              <StickyNote size={11} aria-hidden="true" />
                              Notes
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="lib-card-delete"
                      onClick={() => onDeleteEntry(entry)}
                      aria-label={`Delete ${label}`}
                      title="Delete comparison"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="lib-foot">
          <Lock size={12} aria-hidden="true" />
          <span>Stored privately in this browser. Nothing is uploaded.</span>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
