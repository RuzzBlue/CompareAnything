import type { Criterion, CriterionValue, OptionItem } from '../types';

/** Parses any loosely typed numeric value. Ratings only count values from 1 to 5. */
export function parseNumericValue(value: CriterionValue | undefined, min = 0): number | null {
  if (value === null || value === undefined || typeof value === 'boolean') return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < min) return null;
    return value;
  }
  const cleaned = value.replace(/,/g, '').trim();
  if (cleaned === '') return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < min) return null;
  return parsed;
}

export function parsePrice(price: string): number | null {
  const cleaned = price.replace(/[,\s]/g, '').trim();
  if (cleaned === '') return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeBilling(billing: string): string {
  return billing.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Returns the numeric best value for a criterion, or null when there is nothing meaningful to highlight. */
export function computeBestValue(criterion: Criterion, options: OptionItem[]): number | null {
  if (criterion.type !== 'number' && criterion.type !== 'rating') return null;
  const min = criterion.type === 'rating' ? 1 : 0;
  const values = options
    .map((option) => parseNumericValue(option.values[criterion.id], min))
    .filter((value): value is number => value !== null);

  if (values.length < 2) return null;

  const best = criterion.type === 'rating' || criterion.higherIsBetter ? Math.max(...values) : Math.min(...values);
  if (values.every((value) => value === best)) return null;
  return best;
}

export function isBestCell(
  criterion: Criterion,
  value: CriterionValue | undefined,
  best: number | null,
): boolean {
  if (best === null) return false;
  const numeric = parseNumericValue(value, criterion.type === 'rating' ? 1 : 0);
  return numeric !== null && numeric === best;
}

export interface PriceSummary {
  value: string;
  label: string;
  note: string;
}

/** A careful "lowest listed price" that only compares like-for-like currencies and billing periods. */
export function getPriceSummary(options: OptionItem[]): PriceSummary {
  const priced = options
    .map((option) => ({ option, amount: parsePrice(option.price) }))
    .filter((entry): entry is { option: OptionItem; amount: number } => entry.amount !== null);

  if (priced.length === 0) {
    return { value: '—', label: 'Lowest listed', note: 'No prices yet' };
  }

  const currencies = new Set(priced.map((entry) => entry.option.currency));
  const billings = new Set(priced.map((entry) => normalizeBilling(entry.option.billing)));

  if (currencies.size > 1 || billings.size > 1) {
    return { value: 'Mixed', label: 'Pricing formats', note: 'Different currencies or periods' };
  }

  const lowest = priced.reduce((best, entry) => (entry.amount < best.amount ? entry : best), priced[0]);
  return {
    value: `${lowest.option.currency}${lowest.option.price.trim()}`,
    label: 'Lowest listed',
    note: lowest.option.billing.trim() || 'one-time',
  };
}

export function formatPriceDisplay(option: OptionItem): string {
  const price = option.price.trim();
  const billing = option.billing.trim();
  if (!price) return 'Custom pricing';
  return `${option.currency}${price}${billing ? ` ${billing}` : ''}`;
}

/** Adds https:// when missing so typed links open reliably. */
export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed) || /^tel:/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function prettyUrl(raw: string): string {
  return normalizeUrl(raw)
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '');
}

export function formatLongDate(date = new Date()): string {
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Friendly "when was this last touched" label for the comparison library. */
export function formatEditedTime(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < 45_000) return 'just now';
  if (diff < hour) return `${Math.floor(diff / minute)} min ago`;
  if (diff < day) {
    const hours = Math.floor(diff / hour);
    return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  }
  if (diff < 2 * day) return 'yesterday';
  if (diff < 7 * day) return `${Math.floor(diff / day)} days ago`;

  const date = new Date(timestamp);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: sameYear ? undefined : 'numeric',
  });
}

export function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}
