export const CURRENCIES = ['$', 'Bs', '€', '£', '₹', '¥', 'A$', 'C$', 'CHF', 'S$', 'AED'] as const;

export interface Accent {
  /** Strong accent used for text and lines. */
  color: string;
  /** Pale tint used for illustration backgrounds and soft washes. */
  soft: string;
}

export const ACCENTS: Accent[] = [
  { color: '#C9532F', soft: '#F7D9C8' },
  { color: '#2E6A58', soft: '#CFE5DB' },
  { color: '#A97622', soft: '#F1E0BD' },
  { color: '#4B5C8A', soft: '#D7DDEC' },
  { color: '#875073', soft: '#EAD5E2' },
  { color: '#3A7485', soft: '#CFE3E9' },
];

export function accentForIndex(index: number): Accent {
  return ACCENTS[((index % ACCENTS.length) + ACCENTS.length) % ACCENTS.length];
}

export const CRITERION_TYPE_LABEL: Record<string, string> = {
  text: 'Text',
  number: 'Number',
  rating: 'Rating',
  boolean: 'Yes / No',
};
