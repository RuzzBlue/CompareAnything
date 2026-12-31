import type { ComparisonDoc } from '../types';

/** A comparison with nothing in it yet — not worth listing in the library. */
export function isBlankDoc(doc: ComparisonDoc): boolean {
  return (
    doc.options.length === 0 &&
    doc.criteria.length === 0 &&
    doc.notes.trim().length === 0 &&
    doc.title.trim().length === 0 &&
    doc.subtitle.trim().length === 0 &&
    doc.company.trim().length === 0
  );
}

/** The name shown in the library, toasts and dialogs. */
export function docTitle(title: string): string {
  return title.trim() || 'Untitled comparison';
}
