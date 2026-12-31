import { useCallback, useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { Intro } from './components/Intro';
import { CompareBoard } from './components/CompareBoard';
import { EmptyState } from './components/EmptyState';
import { ConfirmDialog } from './components/ConfirmDialog';
import type { ConfirmRequest } from './components/ConfirmDialog';
import { ExportDialog } from './components/ExportDialog';
import { LibraryDrawer } from './components/LibraryDrawer';
import { Toast } from './components/Toast';
import { AutoTextarea } from './components/AutoTextarea';
import { BrandMark } from './components/BrandMark';
import type {
  ComparisonDoc,
  Criterion,
  CriterionType,
  CriterionValue,
  LibraryEntry,
  OptionItem,
  SaveState,
  ToastMessage,
} from './types';
import type { ExportOptions } from './lib/exportPdf';
import { createBlankDoc, createBlankOption, createDemoDoc } from './data/demo';
import { deleteDocFromLibrary, loadDocById, loadWorkspace, saveDocToLibrary } from './lib/storage';
import { docTitle, isBlankDoc } from './lib/doc';
import { uid } from './lib/id';

function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export default function App() {
  const [doc, setDoc] = useState<ComparisonDoc | null>(null);
  const [library, setLibrary] = useState<LibraryEntry[]>([]);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [pendingFocusId, setPendingFocusId] = useState<string | null>(null);

  const docRef = useRef<ComparisonDoc | null>(null);
  docRef.current = doc;
  const saveSequence = useRef(0);
  const saveTimer = useRef<number | null>(null);
  /** Id of a board whose deletion is in flight — it must never be written back. */
  const deletingId = useRef<string | null>(null);

  const notify = useCallback((message: string, tone: ToastMessage['tone'] = 'success') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  /* ------------------------------ Boot & persistence ------------------------------ */

  useEffect(() => {
    let cancelled = false;
    loadWorkspace()
      .then(({ active, index }) => {
        if (cancelled) return;
        setLibrary(index.items);
        setDoc(active ?? createDemoDoc());
      })
      .catch(() => {
        if (!cancelled) setDoc(createDemoDoc());
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback(async (target: ComparisonDoc, sequence: number): Promise<boolean> => {
    // A board that is being deleted must never be written back, whatever triggered the save.
    if (deletingId.current === target.id) return true;
    try {
      const index = await saveDocToLibrary(target);
      setLibrary(index.items);
      if (saveSequence.current === sequence) setSaveState('saved');
      return true;
    } catch {
      if (saveSequence.current === sequence) setSaveState('error');
      return false;
    }
  }, []);

  // Debounced autosave: every edit lands in the library a moment after typing stops.
  useEffect(() => {
    if (!doc) return;
    setSaveState('saving');
    const sequence = saveSequence.current + 1;
    saveSequence.current = sequence;
    const timer = window.setTimeout(() => {
      if (saveTimer.current === timer) saveTimer.current = null;
      void persist(doc, sequence);
    }, 420);
    saveTimer.current = timer;
    return () => {
      window.clearTimeout(timer);
      if (saveTimer.current === timer) saveTimer.current = null;
    };
  }, [doc, persist]);

  /** Writes the current board immediately and resolves to whether it was stored. */
  const flushSave = useCallback(async (): Promise<boolean> => {
    const target = docRef.current;
    if (!target) return true;
    if (saveTimer.current !== null) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    const sequence = saveSequence.current + 1;
    saveSequence.current = sequence;
    setSaveState('saving');
    return persist(target, sequence);
  }, [persist]);

  // A deletion is finished only once another board is on screen.
  useEffect(() => {
    if (doc && deletingId.current === doc.id) deletingId.current = null;
  }, [doc]);

  useEffect(() => {
    const flush = () => {
      const target = docRef.current;
      if (!target || deletingId.current === target.id) return;
      void persist(target, saveSequence.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [persist]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  /* --------------------------------- Focus management -------------------------------- */

  useEffect(() => {
    if (!pendingFocusId) return;
    const frame = window.requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-focus-id="${CSS.escape(pendingFocusId)}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        el.focus({ preventScroll: true });
        if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
          const end = el.value.length;
          try {
            el.setSelectionRange(end, end);
          } catch {
            // Some input types do not support selection ranges.
          }
        }
      }
      setPendingFocusId(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pendingFocusId, doc]);

  /* ---------------------------------- Document edits --------------------------------- */

  const patchDoc = useCallback((patch: Partial<ComparisonDoc>) => {
    setDoc((current) => (current ? { ...current, ...patch } : current));
  }, []);

  const updateOption = useCallback((id: string, patch: Partial<OptionItem>) => {
    setDoc((current) =>
      current
        ? { ...current, options: current.options.map((option) => (option.id === id ? { ...option, ...patch } : option)) }
        : current,
    );
  }, []);

  const moveOption = useCallback((id: string, direction: -1 | 1) => {
    setDoc((current) => {
      if (!current) return current;
      const index = current.options.findIndex((option) => option.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.options.length) return current;
      const options = [...current.options];
      [options[index], options[target]] = [options[target], options[index]];
      return { ...current, options };
    });
  }, []);

  const setCriterionValue = useCallback((optionId: string, criterionId: string, value: CriterionValue) => {
    setDoc((current) =>
      current
        ? {
            ...current,
            options: current.options.map((option) =>
              option.id === optionId
                ? { ...option, values: { ...option.values, [criterionId]: value } }
                : option,
            ),
          }
        : current,
    );
  }, []);

  const addOption = useCallback(() => {
    const option = createBlankOption();
    setDoc((current) => (current ? { ...current, options: [...current.options, option] } : current));
    setPendingFocusId(`opt-name-${option.id}`);
  }, []);

  const requestRemoveOption = useCallback(
    (id: string) => {
      const option = doc?.options.find((item) => item.id === id);
      if (!option) return;
      const label = option.name.trim() || 'this option';
      setConfirm({
        title: `Remove “${label}”?`,
        message: 'Its details, values and uploaded photo will be removed from this comparison. This can’t be undone.',
        confirmLabel: 'Remove option',
        tone: 'danger',
        onConfirm: () =>
          setDoc((current) =>
            current ? { ...current, options: current.options.filter((item) => item.id !== id) } : current,
          ),
      });
    },
    [doc],
  );

  const updateCriterion = useCallback((id: string, patch: Partial<Criterion>) => {
    setDoc((current) =>
      current
        ? {
            ...current,
            criteria: current.criteria.map((criterion) =>
              criterion.id === id ? { ...criterion, ...patch } : criterion,
            ),
          }
        : current,
    );
  }, []);

  const moveCriterion = useCallback((id: string, direction: -1 | 1) => {
    setDoc((current) => {
      if (!current) return current;
      const index = current.criteria.findIndex((criterion) => criterion.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.criteria.length) return current;
      const criteria = [...current.criteria];
      [criteria[index], criteria[target]] = [criteria[target], criteria[index]];
      return { ...current, criteria };
    });
  }, []);

  const requestRemoveCriterion = useCallback(
    (id: string) => {
      const criterion = doc?.criteria.find((item) => item.id === id);
      if (!criterion) return;
      const label = criterion.name.trim() || 'this characteristic';
      setConfirm({
        title: `Remove “${label}”?`,
        message: 'This characteristic and every value entered for it will be removed from the comparison.',
        confirmLabel: 'Remove characteristic',
        tone: 'danger',
        onConfirm: () =>
          setDoc((current) => {
            if (!current) return current;
            return {
              ...current,
              criteria: current.criteria.filter((item) => item.id !== id),
              options: current.options.map((option) => {
                if (!(id in option.values)) return option;
                const values = { ...option.values };
                delete values[id];
                return { ...option, values };
              }),
            };
          }),
      });
    },
    [doc],
  );

  const addCriterion = useCallback((name: string, type: CriterionType) => {
    const criterion: Criterion = {
      id: uid('crit'),
      name: name.trim(),
      type,
      unit: '',
      higherIsBetter: true,
    };
    setDoc((current) => (current ? { ...current, criteria: [...current.criteria, criterion] } : current));
  }, []);

  const loadDemo = useCallback(() => {
    setDoc(createDemoDoc());
    setLibraryOpen(false);
    notify('Sample board loaded — it’s saved in your library.');
  }, [notify]);

  /* ------------------------------- Library & boards ------------------------------- */

  const openLibrary = useCallback(() => {
    setLibraryOpen(true);
    void flushSave();
  }, [flushSave]);

  const closeLibrary = useCallback(() => setLibraryOpen(false), []);

  /** Starts a blank board. The current comparison is already saved in the library. */
  const startNewComparison = useCallback(async () => {
    const current = docRef.current;
    if (!current || isBlankDoc(current)) return;
    const saved = await flushSave();
    if (!saved) {
      notify('We couldn’t save this comparison just now, so nothing was changed. Please try again.', 'error');
      return;
    }
    setLibraryOpen(false);
    setDoc(createBlankDoc());
    window.scrollTo({ top: 0, behavior: 'smooth' });
    notify('New comparison started — the previous one is saved in your library.');
  }, [flushSave, notify]);

  const handleOpenEntry = useCallback(
    async (id: string) => {
      const current = docRef.current;
      if (!current) return;
      if (id === current.id) {
        setLibraryOpen(false);
        return;
      }
      const saved = await flushSave();
      if (!saved) {
        notify('We couldn’t save the comparison you were editing, so it wasn’t switched. Please try again.', 'error');
        return;
      }
      try {
        const next = await loadDocById(id);
        if (!next) {
          notify('That comparison couldn’t be found — it may have been removed.', 'error');
          return;
        }
        setLibraryOpen(false);
        setDoc(next);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        notify(`Opened “${docTitle(next.title)}”`);
      } catch {
        notify('We couldn’t open that comparison just now. Please try again.', 'error');
      }
    },
    [flushSave, notify],
  );

  const performDeleteEntry = useCallback(
    async (entry: LibraryEntry) => {
      const active = docRef.current;
      const wasActive = active?.id === entry.id;
      if (wasActive) {
        // Stop any pending autosave so the deleted board can never be written back.
        deletingId.current = entry.id;
        if (saveTimer.current !== null) {
          window.clearTimeout(saveTimer.current);
          saveTimer.current = null;
        }
        saveSequence.current += 1;
      }
      try {
        const index = await deleteDocFromLibrary(entry.id);
        setLibrary(index.items);
        if (!wasActive) {
          notify(`Deleted “${docTitle(entry.title)}”`);
          return;
        }

        // The board on screen was removed — move on to the most recent one left.
        let nextDoc: ComparisonDoc | null = null;
        for (const item of index.items) {
          nextDoc = await loadDocById(item.id).catch(() => null);
          if (nextDoc) break;
        }
        setDoc(nextDoc ?? createBlankDoc());
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (nextDoc) {
          notify(`Deleted “${docTitle(entry.title)}” — opened “${docTitle(nextDoc.title)}”.`);
        } else {
          notify(`Deleted “${docTitle(entry.title)}”. You’re on a fresh board.`);
        }
      } catch {
        notify('We couldn’t delete that comparison just now. Please try again.', 'error');
      }
    },
    [notify],
  );

  const requestDeleteEntry = useCallback(
    (entry: LibraryEntry) => {
      const active = docRef.current;
      const wasActive = active?.id === entry.id;
      const label = docTitle(entry.title);
      setConfirm({
        title: `Delete “${label}”?`,
        message: wasActive
          ? 'This is the comparison you’re editing right now. It will be removed from this browser for good, along with its photos. Exported PDFs are not affected.'
          : 'It will be removed from this browser for good, along with its photos. Exported PDFs are not affected.',
        confirmLabel: 'Delete comparison',
        cancelLabel: 'Keep it',
        tone: 'danger',
        onConfirm: () => {
          void performDeleteEntry(entry);
        },
      });
    },
    [performDeleteEntry],
  );

  /* ------------------------------------ Dialogs ------------------------------------ */

  const openExport = () => {
    setExportError(null);
    setExportOpen(true);
  };

  const closeExport = useCallback(() => {
    if (exporting) return;
    setExportOpen(false);
    setExportError(null);
  }, [exporting]);

  const closeConfirm = useCallback(() => setConfirm(null), []);

  const handleExport = async (options: ExportOptions) => {
    if (!doc) return;
    setExporting(true);
    setExportError(null);
    try {
      const { exportComparisonPdf } = await import('./lib/exportPdf');
      const result = await exportComparisonPdf(doc, options);
      triggerDownload(result.blob, result.fileName);
      setExportOpen(false);
      notify(`PDF exported — ${result.fileName}`);
    } catch (error) {
      console.error('PDF export failed', error);
      setExportError('We couldn’t create your PDF just now. Please try again — or choose a larger page size.');
    } finally {
      setExporting(false);
    }
  };

  /* ------------------------------------- Render ------------------------------------- */

  if (!doc) {
    return (
      <div className="app-loading">
        <BrandMark size={46} />
        <p>Preparing your workspace…</p>
      </div>
    );
  }

  const blankBoard = isBlankDoc(doc);

  return (
    <div className="app">
      <TopBar
        saveState={saveState}
        libraryCount={library.length}
        onOpenLibrary={openLibrary}
        onNew={() => {
          void startNewComparison();
        }}
        newDisabled={blankBoard}
        onExport={openExport}
        exportDisabled={doc.options.length === 0}
      />

      <Intro doc={doc} onPatch={patchDoc} />

      <main className="workspace">
        {doc.options.length > 0 ? (
          <CompareBoard
            doc={doc}
            onUpdateOption={updateOption}
            onRequestRemoveOption={requestRemoveOption}
            onMoveOption={moveOption}
            onSetValue={setCriterionValue}
            onUpdateCriterion={updateCriterion}
            onRequestRemoveCriterion={requestRemoveCriterion}
            onMoveCriterion={moveCriterion}
            onAddCriterion={addCriterion}
            onAddOption={addOption}
          />
        ) : (
          <div className="empty-shell">
            <EmptyState
              onAddOption={addOption}
              onLoadDemo={loadDemo}
              libraryCount={library.length}
              onOpenLibrary={openLibrary}
            />
          </div>
        )}

        {doc.options.length > 0 && (
          <section className="notes-section" aria-label="Decision notes">
            <div className="notes-intro">
              <p className="eyebrow eyebrow-small">
                <span className="eyebrow-line" aria-hidden="true" />
                Beyond the table
              </p>
              <h2 className="notes-title">Decision notes</h2>
              <p className="notes-copy">
                Capture the context a table can’t hold — team reactions, must-haves and what happens next. Your
                notes are included at the end of the PDF.
              </p>
            </div>
            <div className="notes-card">
              <AutoTextarea
                className="notes-area"
                value={doc.notes}
                placeholder="e.g. The sales team prefers Relay for its simplicity. Before we commit, ask Nimbus about onboarding support and confirm Pilot’s data export options…"
                aria-label="Decision notes"
                maxLength={5000}
                onChange={(event) => patchDoc({ notes: event.target.value })}
              />
            </div>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <span>Compara — compare with clarity.</span>
        <span className="footer-privacy">
          <Lock size={12} aria-hidden="true" />
          Your data stays in this browser. Nothing is uploaded.
        </span>
      </footer>

      <ConfirmDialog request={confirm} onClose={closeConfirm} />
      <ExportDialog
        open={exportOpen}
        doc={doc}
        exporting={exporting}
        error={exportError}
        onClose={closeExport}
        onExport={handleExport}
      />
      <LibraryDrawer
        open={libraryOpen}
        entries={library}
        activeId={doc.id}
        newDisabled={blankBoard}
        suspended={confirm !== null}
        onClose={closeLibrary}
        onOpenEntry={handleOpenEntry}
        onDeleteEntry={requestDeleteEntry}
        onNewComparison={() => {
          void startNewComparison();
        }}
      />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
