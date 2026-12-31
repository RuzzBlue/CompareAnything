export type CriterionType = 'text' | 'number' | 'rating' | 'boolean';

export interface Criterion {
  id: string;
  name: string;
  type: CriterionType;
  /** Optional unit shown after numeric values, e.g. "days" or "apps". */
  unit: string;
  /** For numeric criteria only: whether a higher value is better. */
  higherIsBetter: boolean;
}

/** Text and number inputs are stored as typed so the editing experience stays natural. */
export type CriterionValue = string | number | boolean | null;

export type CoverStyle = 'linear' | 'radial' | 'solid';

/**
 * A designed text cover used when an option has no photo: custom text over a
 * coloured background. Colours are stored as real values (not preset ids) so a
 * customised background sticks exactly as the user left it.
 */
export interface TextCover {
  /** Text shown on the cover. Empty means "use the option name". */
  text: string;
  /** Background start colour (solid colour when style is 'solid'). */
  from: string;
  /** Background end colour. */
  to: string;
  /** Gradient angle in degrees (CSS convention: 0 = to top, 90 = to right). */
  angle: number;
  style: CoverStyle;
}

export interface OptionItem {
  id: string;
  name: string;
  tagline: string;
  price: string;
  currency: string;
  billing: string;
  link: string;
  description: string;
  /** Compressed JPEG, uploaded/remote photo or demo SVG as a data URL. Wins over `cover`. */
  image: string | null;
  /** Designed text cover shown when there is no photo. */
  cover: TextCover | null;
  values: Record<string, CriterionValue>;
}

export interface ComparisonDoc {
  version: 1;
  id: string;
  createdAt: number;
  title: string;
  subtitle: string;
  company: string;
  notes: string;
  options: OptionItem[];
  criteria: Criterion[];
  updatedAt: number;
}

/** Small, image-free summary of an option used in library fallback covers. */
export interface LibraryPreviewItem {
  initial: string;
  /** Index into ACCENTS so the library can paint the matching colour. */
  accent: number;
}

/** Lightweight record shown in the library list — no photos or values. */
export interface LibraryEntry {
  id: string;
  title: string;
  company: string;
  createdAt: number;
  updatedAt: number;
  optionCount: number;
  criterionCount: number;
  hasNotes: boolean;
  hasPhotos: boolean;
  preview: LibraryPreviewItem[];
}

export interface LibraryIndex {
  version: 2;
  activeId: string | null;
  items: LibraryEntry[];
}

export type SaveState = 'saved' | 'saving' | 'error';

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'success' | 'error';
}
