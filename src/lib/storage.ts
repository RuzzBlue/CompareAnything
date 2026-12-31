import { createStore, del, get, set, setMany } from 'idb-keyval';
import type {
  ComparisonDoc,
  Criterion,
  CriterionType,
  LibraryEntry,
  LibraryIndex,
  LibraryPreviewItem,
  OptionItem,
} from '../types';
import { ACCENTS } from '../constants';
import { coverArtUrl, normalizeCover } from './cover';
import { isBlankDoc } from './doc';
import { uid } from './id';

/**
 * Local workspace storage.
 *
 * The comparison library lives in IndexedDB (`compara-workspace` → `comparisons`):
 *   - `library:index`    → LibraryIndex (active id + lightweight entries, no photos)
 *   - `library:doc:<id>` → the full ComparisonDoc for each saved comparison
 *
 * If IndexedDB is unavailable (some private-browsing modes), the same workspace is
 * kept in localStorage under `compara.library.v1` instead. Older single-board data
 * (`current-comparison` / `compara.current-comparison.v1`) is migrated on first load.
 */

const STORE = createStore('compara-workspace', 'comparisons');
const INDEX_KEY = 'library:index';
const DOC_PREFIX = 'library:doc:';
const LEGACY_DOC_KEY = 'current-comparison';
const LS_LIBRARY_KEY = 'compara.library.v1';
const LS_LEGACY_KEY = 'compara.current-comparison.v1';

export interface WorkspaceState {
  active: ComparisonDoc | null;
  index: LibraryIndex;
}

type Backend = 'idb' | 'ls';

interface LocalLibrary {
  index: LibraryIndex;
  docs: Record<string, ComparisonDoc>;
}

let backend: Backend = 'idb';
let memoryIndex: LibraryIndex = emptyIndex();
/** Only populated when the localStorage fallback is in use. */
let lsDocs: Record<string, ComparisonDoc> | null = null;
/** Serialises every read/write so a quick sequence of saves can never land out of order. */
let chain: Promise<unknown> = Promise.resolve();

function emptyIndex(): LibraryIndex {
  return { version: 2, activeId: null, items: [] };
}

function docKey(id: string): string {
  return `${DOC_PREFIX}${id}`;
}

function enqueue<T>(task: () => Promise<T> | T): Promise<T> {
  const run = chain.then(task, task);
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

/* --------------------------------- Normalising --------------------------------- */

function isCriterionType(value: unknown): value is CriterionType {
  return value === 'text' || value === 'number' || value === 'rating' || value === 'boolean';
}

function normalizeDoc(raw: unknown): ComparisonDoc | null {
  if (!raw || typeof raw !== 'object') return null;
  const source = raw as Partial<ComparisonDoc>;
  if (!Array.isArray(source.options) || !Array.isArray(source.criteria)) return null;

  const criteria: Criterion[] = source.criteria
    .filter((item): item is Criterion => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: typeof item.id === 'string' && item.id ? item.id : uid('crit'),
      name: typeof item.name === 'string' ? item.name : '',
      type: isCriterionType(item.type) ? item.type : 'text',
      unit: typeof item.unit === 'string' ? item.unit : '',
      higherIsBetter: item.higherIsBetter !== false,
    }));

  const options: OptionItem[] = source.options
    .filter((item): item is OptionItem => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: typeof item.id === 'string' && item.id ? item.id : uid('opt'),
      name: typeof item.name === 'string' ? item.name : '',
      tagline: typeof item.tagline === 'string' ? item.tagline : '',
      price: typeof item.price === 'string' ? item.price : '',
      currency: typeof item.currency === 'string' && item.currency ? item.currency : '$',
      billing: typeof item.billing === 'string' ? item.billing : 'per month',
      link: typeof item.link === 'string' ? item.link : '',
      description: typeof item.description === 'string' ? item.description : '',
      image: typeof item.image === 'string' && item.image ? item.image : null,
      cover: normalizeCover(item.cover),
      values: item.values && typeof item.values === 'object' ? { ...item.values } : {},
    }));

  const updatedAt = typeof source.updatedAt === 'number' && Number.isFinite(source.updatedAt) ? source.updatedAt : Date.now();

  return {
    version: 1,
    id: typeof source.id === 'string' && source.id ? source.id : uid('cmp'),
    createdAt:
      typeof source.createdAt === 'number' && Number.isFinite(source.createdAt) ? source.createdAt : updatedAt,
    title: typeof source.title === 'string' ? source.title : '',
    subtitle: typeof source.subtitle === 'string' ? source.subtitle : '',
    company: typeof source.company === 'string' ? source.company : '',
    notes: typeof source.notes === 'string' ? source.notes : '',
    options,
    criteria,
    updatedAt,
  };
}

function normalizeEntry(raw: unknown): LibraryEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const entry = raw as Partial<LibraryEntry>;
  if (typeof entry.id !== 'string' || !entry.id) return null;

  const preview: LibraryPreviewItem[] = Array.isArray(entry.preview)
    ? entry.preview
        .filter((item): item is LibraryPreviewItem => Boolean(item && typeof item === 'object'))
        .slice(0, 4)
        .map((item, index) => ({
          initial: typeof item.initial === 'string' && item.initial ? item.initial.slice(0, 2) : String(index + 1),
          accent:
            typeof item.accent === 'number' && Number.isFinite(item.accent)
              ? Math.abs(Math.trunc(item.accent)) % ACCENTS.length
              : index % ACCENTS.length,
        }))
    : [];

  return {
    id: entry.id,
    title: typeof entry.title === 'string' ? entry.title : '',
    company: typeof entry.company === 'string' ? entry.company : '',
    createdAt: typeof entry.createdAt === 'number' && Number.isFinite(entry.createdAt) ? entry.createdAt : 0,
    updatedAt: typeof entry.updatedAt === 'number' && Number.isFinite(entry.updatedAt) ? entry.updatedAt : 0,
    optionCount: typeof entry.optionCount === 'number' ? entry.optionCount : 0,
    criterionCount: typeof entry.criterionCount === 'number' ? entry.criterionCount : 0,
    hasNotes: Boolean(entry.hasNotes),
    hasPhotos: Boolean(entry.hasPhotos),
    preview,
  };
}

function normalizeIndex(raw: unknown): LibraryIndex | null {
  if (!raw || typeof raw !== 'object') return null;
  const source = raw as Partial<LibraryIndex>;
  if (!Array.isArray(source.items)) return null;
  const items = source.items
    .map((item) => normalizeEntry(item))
    .filter((item): item is LibraryEntry => item !== null)
    .sort(compareEntries);
  return {
    version: 2,
    activeId: typeof source.activeId === 'string' && source.activeId ? source.activeId : null,
    items,
  };
}

/* ------------------------------- Entry summaries ------------------------------- */

function compareEntries(a: LibraryEntry, b: LibraryEntry): number {
  return b.updatedAt - a.updatedAt || b.createdAt - a.createdAt;
}

function initialFor(name: string, index: number): string {
  const match = name.trim().match(/[\p{L}\p{N}]/u);
  return match ? match[0].toUpperCase() : String(index + 1);
}

function toEntry(doc: ComparisonDoc, updatedAt: number): LibraryEntry {
  return {
    id: doc.id,
    title: doc.title.trim(),
    company: doc.company.trim(),
    createdAt: doc.createdAt,
    updatedAt,
    optionCount: doc.options.length,
    criterionCount: doc.criteria.length,
    hasNotes: doc.notes.trim().length > 0,
    hasPhotos: doc.options.some((option) => Boolean(option.image || option.cover)),
    preview: doc.options.slice(0, 4).map((option, index) => ({
      initial: initialFor(option.name, index),
      accent: index % ACCENTS.length,
    })),
  };
}

/* ---------------------------------- Backends ---------------------------------- */

function prepareSave(doc: ComparisonDoc): {
  snapshot: ComparisonDoc;
  index: LibraryIndex;
  orphanId: string | null;
} {
  const now = Date.now();
  const snapshot: ComparisonDoc = { ...doc, updatedAt: now };
  const previousActive = memoryIndex.activeId;
  const items = memoryIndex.items.filter((item) => item.id !== doc.id);
  if (!isBlankDoc(snapshot)) items.unshift(toEntry(snapshot, now));
  items.sort(compareEntries);
  const index: LibraryIndex = { version: 2, activeId: snapshot.id, items };
  // A blank board is never listed, so once the user moves on, its record can go too.
  const orphanId =
    previousActive && previousActive !== snapshot.id && !items.some((item) => item.id === previousActive)
      ? previousActive
      : null;
  return { snapshot, index, orphanId };
}

async function persistIdb(doc: ComparisonDoc): Promise<LibraryIndex> {
  const { snapshot, index, orphanId } = prepareSave(doc);
  await setMany(
    [
      [docKey(snapshot.id), snapshot],
      [INDEX_KEY, index],
    ],
    STORE,
  );
  memoryIndex = index;
  if (orphanId) await del(docKey(orphanId), STORE).catch(() => undefined);
  return index;
}

function persistLs(doc: ComparisonDoc): LibraryIndex {
  const { snapshot, index, orphanId } = prepareSave(doc);
  const nextDocs: Record<string, ComparisonDoc> = { ...(lsDocs ?? {}), [snapshot.id]: snapshot };
  if (orphanId) delete nextDocs[orphanId];
  window.localStorage.setItem(LS_LIBRARY_KEY, JSON.stringify({ index, docs: nextDocs }));
  lsDocs = nextDocs;
  memoryIndex = index;
  return index;
}

function readLocalLibrary(): LocalLibrary | null {
  try {
    const raw = window.localStorage.getItem(LS_LIBRARY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { index?: unknown; docs?: unknown };
    const index = normalizeIndex(parsed.index);
    if (!index) return null;
    const docs: Record<string, ComparisonDoc> = {};
    if (parsed.docs && typeof parsed.docs === 'object') {
      for (const [id, value] of Object.entries(parsed.docs as Record<string, unknown>)) {
        const doc = normalizeDoc(value);
        if (doc) docs[id] = doc;
      }
    }
    return { index, docs };
  } catch {
    return null;
  }
}

async function loadActiveFromIdb(index: LibraryIndex): Promise<ComparisonDoc | null> {
  if (index.activeId) {
    const active = normalizeDoc(await get<unknown>(docKey(index.activeId), STORE));
    if (active) return active;
  }
  for (const item of index.items) {
    const doc = normalizeDoc(await get<unknown>(docKey(item.id), STORE));
    if (doc) return doc;
  }
  return null;
}

function pickActiveFromLocal(index: LibraryIndex, docs: Record<string, ComparisonDoc>): ComparisonDoc | null {
  if (index.activeId && docs[index.activeId]) return docs[index.activeId];
  for (const item of index.items) {
    if (docs[item.id]) return docs[item.id];
  }
  return null;
}

async function loadWorkspaceInternal(): Promise<WorkspaceState> {
  let idbFailed = false;
  try {
    const storedIndex = normalizeIndex(await get<unknown>(INDEX_KEY, STORE));
    if (storedIndex) {
      backend = 'idb';
      lsDocs = null;
      memoryIndex = storedIndex;
      return { active: await loadActiveFromIdb(storedIndex), index: storedIndex };
    }

    // Migrate the previous single-board format into the library.
    const legacy = normalizeDoc(await get<unknown>(LEGACY_DOC_KEY, STORE));
    if (legacy) {
      backend = 'idb';
      lsDocs = null;
      memoryIndex = emptyIndex();
      const migratedIndex = await persistIdb(legacy);
      await del(LEGACY_DOC_KEY, STORE).catch(() => undefined);
      return { active: legacy, index: migratedIndex };
    }
  } catch {
    idbFailed = true;
  }

  // IndexedDB is unavailable, or holds no library yet — check the localStorage fallback.
  const local = readLocalLibrary();
  if (local) {
    backend = 'ls';
    lsDocs = local.docs;
    memoryIndex = local.index;
    return { active: pickActiveFromLocal(local.index, local.docs), index: local.index };
  }

  try {
    const raw = window.localStorage.getItem(LS_LEGACY_KEY);
    if (raw) {
      const legacy = normalizeDoc(JSON.parse(raw));
      if (legacy) {
        backend = 'ls';
        lsDocs = {};
        memoryIndex = emptyIndex();
        const migratedIndex = persistLs(legacy);
        window.localStorage.removeItem(LS_LEGACY_KEY);
        return { active: legacy, index: migratedIndex };
      }
    }
  } catch {
    // Unreadable or corrupt local data — fall through to a clean start.
  }

  backend = idbFailed ? 'ls' : 'idb';
  lsDocs = backend === 'ls' ? {} : null;
  memoryIndex = emptyIndex();
  return { active: null, index: memoryIndex };
}

/* ---------------------------------- Public API ---------------------------------- */

/** Loads the library index and whichever comparison was open last. */
export function loadWorkspace(): Promise<WorkspaceState> {
  return enqueue(loadWorkspaceInternal);
}

/**
 * Saves a comparison and makes it the active one. Non-blank boards are listed in the
 * library; a blank brand-new board is stored quietly so a reload keeps it open.
 */
export function saveDocToLibrary(doc: ComparisonDoc): Promise<LibraryIndex> {
  return enqueue(async () => {
    if (backend === 'ls') return persistLs(doc);
    return persistIdb(doc);
  });
}

/** Permanently removes a comparison and its photos from this browser. */
export function deleteDocFromLibrary(id: string): Promise<LibraryIndex> {
  return enqueue(async () => {
    const index: LibraryIndex = {
      version: 2,
      activeId: memoryIndex.activeId === id ? null : memoryIndex.activeId,
      items: memoryIndex.items.filter((item) => item.id !== id),
    };
    if (backend === 'ls') {
      const nextDocs: Record<string, ComparisonDoc> = { ...(lsDocs ?? {}) };
      delete nextDocs[id];
      window.localStorage.setItem(LS_LIBRARY_KEY, JSON.stringify({ index, docs: nextDocs }));
      lsDocs = nextDocs;
    } else {
      await del(docKey(id), STORE);
      await set(INDEX_KEY, index, STORE);
    }
    memoryIndex = index;
    return index;
  });
}

/** Loads a full comparison so it can be opened for editing. */
export function loadDocById(id: string): Promise<ComparisonDoc | null> {
  return enqueue(async () => {
    if (backend === 'ls') return lsDocs?.[id] ?? null;
    return normalizeDoc(await get<unknown>(docKey(id), STORE));
  });
}

/**
 * Cover art for the library list: the first option photo (or text cover) of each
 * comparison, ready to drop into an <img>.
 */
export function loadLibraryCovers(ids: string[]): Promise<Record<string, string | null>> {
  return enqueue(async () => {
    const covers: Record<string, string | null> = {};
    await Promise.all(
      ids.map(async (id) => {
        try {
          const doc =
            backend === 'ls' ? lsDocs?.[id] : normalizeDoc(await get<unknown>(docKey(id), STORE));
          const media = doc?.options.find((option) => Boolean(option.image || option.cover));
          covers[id] = media
            ? (media.image ?? (media.cover ? coverArtUrl(media.cover, media.name) : null))
            : null;
        } catch {
          covers[id] = null;
        }
      }),
    );
    return covers;
  });
}
