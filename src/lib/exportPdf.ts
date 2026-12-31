import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CellDef, CellHookData, RowInput } from 'jspdf-autotable';
import type { ComparisonDoc, Criterion, CriterionValue } from '../types';
import { accentForIndex } from '../constants';
import { coverArtUrl } from './cover';
import {
  computeBestValue,
  formatLongDate,
  formatPriceDisplay,
  getPriceSummary,
  isBestCell,
  normalizeUrl,
  parseNumericValue,
  prettyUrl,
} from './format';
import { toPdfJpeg } from './images';
import dmSansRegularUrl from '../assets/fonts/DMSans-Regular.ttf?url';
import dmSansBoldUrl from '../assets/fonts/DMSans-Bold.ttf?url';
import frauncesUrl from '../assets/fonts/Fraunces-SemiBold.ttf?url';

export type PdfPageSize = 'a4' | 'a3' | 'letter';

export interface ExportOptions {
  includePhotos: boolean;
  includeDescriptions: boolean;
  includeNotes: boolean;
  pageSize: PdfPageSize;
}

export interface ExportResult {
  fileName: string;
  blob: Blob;
  pageCount: number;
}

type RGB = [number, number, number];

const C = {
  ink: [31, 27, 23],
  inkSoft: [78, 70, 62],
  muted: [124, 114, 103],
  line: [227, 219, 207],
  white: [255, 255, 255],
  headFill: [247, 243, 236],
  labelFill: [247, 243, 236],
  altFill: [252, 250, 246],
  priceFill: [252, 248, 242],
  bestFill: [238, 246, 240],
  sageDark: [48, 99, 70],
  sageSoft: [228, 240, 231],
  roseFill: [251, 235, 230],
  roseText: [166, 60, 39],
  gold: [201, 148, 43],
  starEmpty: [223, 215, 203],
  accent: [201, 83, 47],
  notesFill: [249, 246, 240],
} satisfies Record<string, RGB>;

/* -------------------------------------------------------------------------- */
/*  Fonts                                                                     */
/* -------------------------------------------------------------------------- */

interface FontData {
  dmRegular: string;
  dmBold: string;
  fraunces: string;
}

let fontCache: FontData | null = null;

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function fetchFontAsBase64(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Could not load PDF fonts.');
  const buffer = await response.arrayBuffer();
  return uint8ToBase64(new Uint8Array(buffer));
}

async function loadFonts(): Promise<FontData> {
  if (fontCache) return fontCache;
  const [dmRegular, dmBold, fraunces] = await Promise.all([
    fetchFontAsBase64(dmSansRegularUrl),
    fetchFontAsBase64(dmSansBoldUrl),
    fetchFontAsBase64(frauncesUrl),
  ]);
  fontCache = { dmRegular, dmBold, fraunces };
  return fontCache;
}

function registerFonts(pdf: jsPDF, fonts: FontData | null): void {
  if (!fonts) return;
  pdf.addFileToVFS('DMSans-Regular.ttf', fonts.dmRegular);
  pdf.addFont('DMSans-Regular.ttf', 'DMSans', 'normal');
  pdf.addFileToVFS('DMSans-Bold.ttf', fonts.dmBold);
  pdf.addFont('DMSans-Bold.ttf', 'DMSans', 'bold');
  pdf.addFileToVFS('Fraunces-Regular.ttf', fonts.fraunces);
  pdf.addFont('Fraunces-Regular.ttf', 'Fraunces', 'normal');
  pdf.addFileToVFS('Fraunces-Bold.ttf', fonts.fraunces);
  pdf.addFont('Fraunces-Bold.ttf', 'Fraunces', 'bold');
}

/* -------------------------------------------------------------------------- */
/*  Small helpers                                                             */
/* -------------------------------------------------------------------------- */

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
}

function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function fitOneLine(doc: jsPDF, text: string, maxWidth: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (maxWidth <= 0) return '';
  if (doc.getTextWidth(clean) <= maxWidth) return clean;
  let cut = clean;
  while (cut.length > 1 && doc.getTextWidth(`${cut}…`) > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function wrapLimited(doc: jsPDF, text: string, maxWidth: number, maxLines: number): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const all = doc.splitTextToSize(clean, Math.max(24, maxWidth)) as string[];
  if (all.length <= maxLines) return all;
  const kept = all.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last.length > 1 && doc.getTextWidth(`${last}…`) > maxWidth) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last.trimEnd()}…`;
  return kept;
}

function textValue(value: CriterionValue | undefined): string {
  if (value === null || value === undefined || typeof value === 'boolean') return '';
  return String(value);
}

function ratingValue(value: CriterionValue | undefined): number {
  const parsed = parseNumericValue(value, 1);
  return parsed === null ? 0 : Math.max(0, Math.min(5, Math.round(parsed)));
}

function drawLogo(pdf: jsPDF, x: number, y: number, size: number): void {
  pdf.setFillColor(...C.ink);
  pdf.roundedRect(x, y, size, size, size * 0.3, size * 0.3, 'F');
  const barW = size * 0.23;
  const barH = size * 0.5;
  pdf.setFillColor(248, 241, 231);
  pdf.roundedRect(x + size * 0.22, y + size * 0.25, barW, barH, barW * 0.35, barW * 0.35, 'F');
  pdf.roundedRect(x + size * 0.54, y + size * 0.25, barW, barH, barW * 0.35, barW * 0.35, 'F');
  pdf.setFillColor(...C.accent);
  pdf.circle(x + size * 0.75, y + size * 0.75, size * 0.165, 'F');
}

function drawStar(pdf: jsPDF, cx: number, cy: number, outer: number, inner: number): void {
  const points: [number, number][] = [];
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
  }
  pdf.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) pdf.lineTo(points[i][0], points[i][1]);
  pdf.close();
  pdf.fill();
}

/* -------------------------------------------------------------------------- */
/*  Export                                                                    */
/* -------------------------------------------------------------------------- */

interface RowDef {
  kind: 'price' | 'description' | 'criterion' | 'link';
  label: string;
  criterion?: Criterion;
  stripe: boolean;
  minHeight: number;
}

interface HeadMeta {
  nameLines: string[];
  tagline: string;
  indexLabel: string;
  accent: RGB;
  soft: RGB;
  initial: string;
  image: string | null;
}

export async function exportComparisonPdf(doc: ComparisonDoc, options: ExportOptions): Promise<ExportResult> {
  if (doc.options.length === 0) throw new Error('Add at least one option before exporting.');

  const fonts = await loadFonts().catch(() => null);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: options.pageSize,
    compress: true,
  });
  registerFonts(pdf, fonts);

  const SANS = fonts ? 'DMSans' : 'helvetica';
  const SERIF = fonts ? 'Fraunces' : 'times';

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const isA3 = options.pageSize === 'a3';
  const margin = isA3 ? 44 : 36;
  const contentW = pageW - margin * 2;

  const items = doc.options;
  const n = items.length;
  const criteria = doc.criteria;
  const title = doc.title.replace(/\s+/g, ' ').trim() || 'Untitled comparison';
  const subtitle = doc.subtitle.replace(/\s+/g, ' ').trim();
  const preparedDate = formatLongDate();

  const labelW = isA3 ? 158 : 130;
  const optW = (contentW - labelW) / n;
  const compact = optW < 122;
  const bodyFs = isA3 ? 9 : n >= 8 ? 7.1 : n >= 6 ? 7.7 : n >= 4 ? 8.1 : 8.5;
  const labelFs = Math.max(bodyFs, isA3 ? 8.4 : 8);
  const headNameFs = isA3 ? 13.5 : n >= 7 ? 9.6 : n >= 5 ? 10.4 : 11.8;
  const headNameLineH = headNameFs * 1.1;
  const headPad = 10;
  // An option's picture is its photo when it has one, otherwise its designed text cover.
  const mediaFor = (item: (typeof items)[number]): string | null =>
    item.image ?? (item.cover ? coverArtUrl(item.cover, item.name) : null);
  const photosActive = options.includePhotos && items.some((item) => Boolean(mediaFor(item)));
  const maxImgW = Math.max(24, optW - headPad * 2);
  const maxImgH = isA3 ? 132 : 104;
  // Keep the same 16:9 crop as the board, but never let a lone option's photo
  // swallow the page. Narrow columns simply get proportionally smaller images.
  const imgH = Math.min(maxImgH, (maxImgW * 9) / 16);
  const imageBoxW = Math.min(maxImgW, (imgH * 16) / 9);

  pdf.setProperties({
    title: `${title} — Comparison`,
    subject: subtitle || 'Side-by-side comparison table',
    author: doc.company.trim() || 'Compara',
    creator: 'Compara',
  });

  /* ----------------------------- Header ----------------------------- */

  drawLogo(pdf, margin, 22, 17);
  pdf.setFont(SERIF, 'normal');
  pdf.setFontSize(13.5);
  pdf.setTextColor(...C.ink);
  pdf.text('Compara', margin + 23, 35.3);
  pdf.setFont(SANS, 'normal');
  pdf.setFontSize(7.3);
  pdf.setTextColor(...C.muted);
  pdf.text('Side-by-side decisions', pageW - margin, 35, { align: 'right' });
  pdf.setDrawColor(...C.line);
  pdf.setLineWidth(0.6);
  pdf.line(margin, 45, pageW - margin, 45);

  const headerTop = 58;
  const metaW = isA3 ? 190 : 150;
  const leftW = contentW - metaW - 30;
  const titleFs = title.length <= 32 ? 24 : title.length <= 60 ? 21 : 18;

  pdf.setFont(SANS, 'bold');
  pdf.setFontSize(7.1);
  pdf.setTextColor(...C.accent);
  pdf.setCharSpace(1.5);
  pdf.text('COMPARISON REPORT', margin, headerTop + 5);
  pdf.setCharSpace(0);

  pdf.setFont(SERIF, 'normal');
  pdf.setFontSize(titleFs);
  pdf.setTextColor(...C.ink);
  const titleLines = pdf.splitTextToSize(title, leftW) as string[];
  const titleLineH = titleFs * 1.09;
  const titleBase = headerTop + 16 + titleFs * 0.8;
  titleLines.forEach((line, index) => pdf.text(line, margin, titleBase + index * titleLineH));
  let leftBottom = titleBase + (titleLines.length - 1) * titleLineH + 3;

  if (subtitle) {
    pdf.setFont(SANS, 'normal');
    pdf.setFontSize(9.2);
    pdf.setTextColor(...C.inkSoft);
    const subLines = wrapLimited(pdf, subtitle, leftW, 3);
    const subBase = leftBottom + 13;
    subLines.forEach((line, index) => pdf.text(line, margin, subBase + index * 12.2));
    leftBottom = subBase + (subLines.length - 1) * 12.2 + 2;
  }

  const metaX = pageW - margin;
  let metaY = headerTop + 5;
  pdf.setFont(SANS, 'bold');
  pdf.setFontSize(6.8);
  pdf.setTextColor(...C.muted);
  pdf.setCharSpace(1.1);
  pdf.text('PREPARED FOR', metaX, metaY, { align: 'right' });
  pdf.setCharSpace(0);
  metaY += 15;

  const company = doc.company.replace(/\s+/g, ' ').trim();
  pdf.setFont(SANS, 'bold');
  pdf.setFontSize(10.4);
  pdf.setTextColor(...(company ? C.ink : C.muted));
  const companyLines = wrapLimited(pdf, company || '—', metaW, 2);
  companyLines.forEach((line, index) => pdf.text(line, metaX, metaY + index * 12.6, { align: 'right' }));
  metaY += (companyLines.length - 1) * 12.6 + 16;

  pdf.setFont(SANS, 'normal');
  pdf.setFontSize(8.2);
  pdf.setTextColor(...C.muted);
  pdf.text(preparedDate, metaX, metaY, { align: 'right' });
  const metaBottom = metaY;

  let summaryY = Math.max(leftBottom, metaBottom) + 13;
  pdf.setFillColor(...C.accent);
  pdf.roundedRect(margin, summaryY - 5, 5, 5, 1.3, 1.3, 'F');
  const price = getPriceSummary(items);
  const summaryParts = [
    `${n} option${n === 1 ? '' : 's'}`,
    `${criteria.length} characteristic${criteria.length === 1 ? '' : 's'}`,
  ];
  if (price.value !== '—' && price.value !== 'Mixed') {
    summaryParts.push(`Lowest listed ${price.value}${price.note ? ` ${price.note}` : ''}`);
  } else if (price.value === 'Mixed') {
    summaryParts.push('Mixed pricing formats');
  }
  pdf.setFont(SANS, 'normal');
  pdf.setFontSize(8.2);
  pdf.setTextColor(...C.muted);
  pdf.text(fitOneLine(pdf, summaryParts.join('   ·   '), contentW - 16), margin + 12, summaryY);
  summaryY += 10;
  const tableStartY = summaryY + 9;

  /* --------------------------- Images & head meta --------------------------- */

  let preparedImages = new Map<string, string>();
  if (photosActive) {
    const aspect = imageBoxW / imgH;
    const entries = await Promise.all(
      items.map(async (item) => {
        const source = mediaFor(item);
        if (!source) return [item.id, null] as const;
        try {
          return [item.id, await toPdfJpeg(source, aspect, isA3 ? 880 : 680)] as const;
        } catch {
          return [item.id, null] as const;
        }
      }),
    );
    preparedImages = new Map(
      entries.filter((entry): entry is readonly [string, string] => typeof entry[1] === 'string'),
    );
  }

  const headMeta: HeadMeta[] = items.map((item, index) => {
    const accent = accentForIndex(index);
    const displayName = item.name.replace(/\s+/g, ' ').trim() || 'Untitled option';
    pdf.setFont(SERIF, 'normal');
    pdf.setFontSize(headNameFs);
    const nameLines = wrapLimited(pdf, displayName, optW - headPad * 2, n >= 7 ? 2 : 3);
    return {
      nameLines: nameLines.length ? nameLines : ['Untitled option'],
      tagline: item.tagline.replace(/\s+/g, ' ').trim(),
      indexLabel: String(index + 1).padStart(2, '0'),
      accent: hexToRgb(accent.color),
      soft: hexToRgb(accent.soft),
      initial: (item.name.trim().charAt(0) || String(index + 1)).toUpperCase(),
      image: preparedImages.get(item.id) ?? null,
    };
  });

  const maxNameLines = Math.max(1, ...headMeta.map((meta) => meta.nameLines.length));
  const headH = photosActive
    ? Math.max(62, 8 + imgH + 27 + (maxNameLines - 1) * headNameLineH + 10)
    : 64 + (maxNameLines - 1) * headNameLineH;
  const compactCorner = headH < 86;

  /* ------------------------------- Table rows ------------------------------- */

  const bestByCriterion: Record<string, number | null> = {};
  criteria.forEach((criterion) => {
    bestByCriterion[criterion.id] = computeBestValue(criterion, items);
  });

  const rowDefs: RowDef[] = [];
  const body: RowInput[] = [];
  const headRow: RowInput = ['', ...items.map(() => '')];

  // Price row
  rowDefs.push({ kind: 'price', label: 'Price', stripe: false, minHeight: 28 });
  body.push([
    { content: 'Price' },
    ...items.map((item) => ({ content: formatPriceDisplay(item) })),
  ]);

  // Description row
  const showDescriptions = options.includeDescriptions && items.some((item) => item.description.trim().length > 0);
  if (showDescriptions) {
    rowDefs.push({ kind: 'description', label: 'Description', stripe: rowDefs.length % 2 === 1, minHeight: 28 });
    body.push([
      { content: 'Description' },
      ...items.map((item) => {
        const text = item.description.trim().replace(/\r\n/g, '\n');
        return { content: text || '—' };
      }),
    ]);
  }

  // Custom characteristics
  criteria.forEach((criterion) => {
    const rowIndex = rowDefs.length;
    const isText = criterion.type === 'text';
    rowDefs.push({
      kind: 'criterion',
      label: criterion.name.trim() || 'Untitled characteristic',
      criterion,
      stripe: rowIndex % 2 === 1,
      minHeight: isText ? 27 : 27,
    });

    const cells: CellDef[] = [{ content: criterion.name.replace(/\s+/g, ' ').trim() || 'Untitled characteristic' }];
    items.forEach((item) => {
      const raw = item.values[criterion.id];
      if (criterion.type === 'number') {
        const text = textValue(raw).trim();
        const unit = criterion.unit.trim();
        cells.push({
          content: text ? `${text}${unit ? ` ${unit}` : ''}` : '—',
        });
      } else if (criterion.type === 'rating' || criterion.type === 'boolean') {
        cells.push({ content: '' });
      } else {
        const text = textValue(raw).trim();
        cells.push({ content: text || '—' });
      }
    });
    body.push(cells);
  });

  // Website row
  const showLinks = items.some((item) => item.link.trim().length > 0);
  if (showLinks) {
    pdf.setFont(SANS, 'bold');
    pdf.setFontSize(Math.max(6.6, bodyFs - 0.3));
    rowDefs.push({ kind: 'link', label: 'Website', stripe: rowDefs.length % 2 === 1, minHeight: 27 });
    body.push([
      { content: 'Website' },
      ...items.map((item) => {
        const raw = item.link.trim();
        return { content: raw ? fitOneLine(pdf, prettyUrl(raw), optW - 20) : '—' };
      }),
    ]);
  }

  /* ------------------------------ Cell drawing ------------------------------ */

  const drawBestBadge = (data: CellHookData) => {
    const { cell } = data;
    const badgeFs = isA3 ? 6 : 5.5;
    pdf.setFont(SANS, 'bold');
    pdf.setFontSize(badgeFs);
    pdf.setCharSpace(0.55);
    const text = 'BEST';
    const textW = pdf.getTextWidth(text);
    const w = textW + 12;
    const h = 11.5;
    const x = cell.x + cell.width - w - 6;
    const y = cell.y + 5.5;
    pdf.setFillColor(...C.sageDark);
    pdf.roundedRect(x, y, w, h, h / 2, h / 2, 'F');
    pdf.setTextColor(...C.white);
    pdf.text(text, x + w / 2 + 0.27, y + h / 2 + badgeFs * 0.36, { align: 'center' });
    pdf.setCharSpace(0);
  };

  const drawRating = (data: CellHookData, raw: CriterionValue | undefined) => {
    const { cell } = data;
    const rating = ratingValue(raw);
    const centerY = cell.y + cell.height / 2;

    if (rating === 0) {
      pdf.setFont(SANS, 'normal');
      pdf.setFontSize(Math.max(7, bodyFs - 0.6));
      pdf.setTextColor(...C.muted);
      pdf.text('Not rated', cell.x + 10, centerY + 2.6);
      return;
    }

    const outer = isA3 ? 5.2 : compact ? 3.4 : 4.3;
    const inner = outer * 0.46;
    const gap = isA3 ? 1.8 : compact ? 1.1 : 1.3;
    const step = outer * 2 + gap;
    const firstCx = cell.x + 10 + outer;

    for (let i = 0; i < 5; i += 1) {
      pdf.setFillColor(...(i < rating ? C.gold : C.starEmpty));
      drawStar(pdf, firstCx + i * step, centerY, outer, inner);
    }

    if (!compact) {
      pdf.setFont(SANS, 'normal');
      pdf.setFontSize(Math.max(7, bodyFs - 0.8));
      pdf.setTextColor(...C.muted);
      pdf.text(`${rating}/5`, cell.x + 10 + 5 * step + 3, centerY + 2.4);
    }
  };

  const drawBoolean = (data: CellHookData, raw: CriterionValue | undefined) => {
    const { cell } = data;
    const bool = raw === true ? true : raw === false ? false : null;
    const centerY = cell.y + cell.height / 2;

    if (bool === null) {
      pdf.setFont(SANS, 'normal');
      pdf.setFontSize(Math.max(7, bodyFs - 0.6));
      pdf.setTextColor(...C.muted);
      pdf.text('—', cell.x + 10, centerY + 2.6);
      return;
    }

    const label = bool ? 'Yes' : 'No';
    const textFs = Math.max(7, bodyFs - 0.5);
    pdf.setFont(SANS, 'bold');
    pdf.setFontSize(textFs);
    const textW = pdf.getTextWidth(label);
    const h = isA3 ? 18 : 16.5;
    const x = cell.x + 10;
    const y = centerY - h / 2;
    const iconSpace = compact ? 0 : 15;
    const w = textW + 10 + iconSpace + (compact ? 2 : 3);
    const textColor = bool ? C.sageDark : C.roseText;

    pdf.setFillColor(...(bool ? C.sageSoft : C.roseFill));
    pdf.roundedRect(x, y, w, h, h / 2, h / 2, 'F');

    if (!compact) {
      pdf.setDrawColor(...textColor);
      pdf.setLineWidth(1.15);
      pdf.setLineCap('round');
      pdf.setLineJoin('round');
      const cx = x + 11;
      if (bool) {
        pdf.moveTo(cx - 2.4, centerY + 0.1);
        pdf.lineTo(cx - 0.6, centerY + 1.9);
        pdf.lineTo(cx + 2.8, centerY - 1.8);
        pdf.stroke();
      } else {
        pdf.moveTo(cx - 1.9, centerY - 1.9);
        pdf.lineTo(cx + 1.9, centerY + 1.9);
        pdf.stroke();
        pdf.moveTo(cx + 1.9, centerY - 1.9);
        pdf.lineTo(cx - 1.9, centerY + 1.9);
        pdf.stroke();
      }
    }

    pdf.setFont(SANS, 'bold');
    pdf.setFontSize(textFs);
    pdf.setTextColor(...textColor);
    pdf.text(label, x + 10 + iconSpace + 1, centerY + textFs * 0.35);
  };

  const drawOptionHead = (data: CellHookData, meta: HeadMeta) => {
    const { cell } = data;
    const x = cell.x;
    const y = cell.y;
    const w = cell.width;

    pdf.setFillColor(...meta.accent);
    pdf.rect(x + 0.3, y + 0.3, w - 0.6, 2.7, 'F');

    let contentY = y + 8;
    if (photosActive) {
      const ix = x + headPad;
      const iw = imageBoxW;
      if (meta.image) {
        pdf.saveGraphicsState();
        try {
          // A `null` style builds the path without painting it, so the clip
          // below applies to the rounded rectangle instead of an empty path.
          pdf.roundedRect(ix, contentY, iw, imgH, 5, 5, null);
          pdf.clip();
          pdf.discardPath();
          pdf.addImage(meta.image, 'JPEG', ix, contentY, iw, imgH, undefined, 'FAST');
        } finally {
          pdf.restoreGraphicsState();
        }
      } else {
        pdf.setFillColor(...meta.soft);
        pdf.roundedRect(ix, contentY, iw, imgH, 5, 5, 'F');
        pdf.setFont(SERIF, 'normal');
        pdf.setFontSize(Math.min(24, imgH * 0.42));
        pdf.setTextColor(...meta.accent);
        pdf.text(meta.initial, ix + iw / 2, contentY + imgH / 2 + imgH * 0.15, { align: 'center' });
      }
      contentY += imgH;
    }

    const kickerFs = isA3 ? 7.8 : 7.1;
    const kickerBase = contentY + (photosActive ? 13 : 19.5);
    pdf.setFont(SANS, 'bold');
    pdf.setFontSize(kickerFs);
    pdf.setTextColor(...meta.accent);
    pdf.text(meta.indexLabel, x + headPad, kickerBase);
    const indexW = pdf.getTextWidth(meta.indexLabel);
    const taglineMaxW = w - headPad * 2 - indexW - 6;
    if (meta.tagline && taglineMaxW > 14) {
      pdf.setFont(SANS, 'normal');
      pdf.setFontSize(kickerFs - 0.1);
      pdf.setTextColor(...C.muted);
      pdf.text(fitOneLine(pdf, meta.tagline, taglineMaxW), x + headPad + indexW + 6, kickerBase);
    }

    const nameBase = contentY + (photosActive ? 27 : 35.5);
    pdf.setFont(SERIF, 'normal');
    pdf.setFontSize(headNameFs);
    pdf.setTextColor(...C.ink);
    meta.nameLines.forEach((line, index) => pdf.text(line, x + headPad, nameBase + index * headNameLineH));
  };

  const drawCorner = (data: CellHookData) => {
    const { cell } = data;
    const x = cell.x + 13;

    // Short headers (photos turned off or many narrow options) use a compact
    // seal so the "VS" mark and the title never collide.
    const sealR = compactCorner ? 8 : 10;
    const sealCy = compactCorner ? cell.y + 17 : cell.y + 21;
    pdf.setFillColor(...C.accent);
    pdf.circle(x + sealR, sealCy, sealR, 'F');
    pdf.setFont(SANS, 'bold');
    pdf.setFontSize(compactCorner ? 5.8 : 7.2);
    pdf.setTextColor(...C.white);
    pdf.text('VS', x + sealR, sealCy + (compactCorner ? 2.1 : 2.6), { align: 'center' });

    const lines = compactCorner
      ? ['What matters', 'most.']
      : headH >= 82
        ? ['What', 'matters', 'most.']
        : ['What matters', 'most.'];
    const fs = compactCorner ? (isA3 ? 15 : 13.6) : isA3 ? 16.5 : 14.2;
    const lineH = fs * 1.07;
    const bottomBase = cell.y + headH - 11;
    pdf.setFont(SERIF, 'normal');
    pdf.setFontSize(fs);
    lines.forEach((line, index) => {
      const isLast = index === lines.length - 1;
      pdf.setTextColor(...(isLast ? C.accent : C.ink));
      pdf.text(line, x, bottomBase - (lines.length - 1 - index) * lineH);
    });
  };

  autoTable(pdf, {
    theme: 'grid',
    startY: tableStartY,
    margin: { top: margin, right: margin, bottom: 44, left: margin },
    tableWidth: contentW,
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    head: [headRow],
    body,
    styles: {
      font: SANS,
      fontSize: bodyFs,
      textColor: C.ink,
      fillColor: C.white,
      lineColor: C.line,
      lineWidth: 0.6,
      cellPadding: { top: 6.5, bottom: 6.5, left: 10, right: 10 },
      valign: 'middle',
      overflow: 'linebreak',
      minCellHeight: 27,
    },
    headStyles: {
      font: SANS,
      fontStyle: 'normal',
      fontSize: 8,
      fillColor: C.headFill,
      textColor: C.ink,
      lineColor: C.line,
      lineWidth: 0.6,
      minCellHeight: headH,
      cellPadding: 0,
    },
    columnStyles: {
      0: { cellWidth: labelW },
      ...Object.fromEntries(
        items.map((_, index) => [String(index + 1), { cellWidth: optW }]),
      ),
    },
    didParseCell: (data) => {
      if (data.section === 'head') {
        data.cell.text = [];
        data.cell.styles.fillColor = C.headFill;
        data.cell.styles.cellPadding = { top: 0, bottom: 0, left: 0, right: 0 };
        data.cell.styles.lineWidth = 0.6;
        data.cell.styles.lineColor = C.line;
        data.cell.styles.minCellHeight = headH;
        return;
      }
      if (data.section !== 'body') return;

      const rowDef = rowDefs[data.row.index];
      if (!rowDef) return;

      if (data.column.index === 0) {
        data.cell.styles.fillColor = C.labelFill;
        data.cell.styles.textColor = C.ink;
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = labelFs;
        data.cell.styles.cellPadding = { top: 7, bottom: 7, left: 10, right: 8 };
        data.cell.styles.minCellHeight = rowDef.minHeight;
        return;
      }

      const option = items[data.column.index - 1];
      if (!option) return;
      const baseFill: RGB = rowDef.kind === 'price' ? C.priceFill : rowDef.stripe ? C.altFill : C.white;

      data.cell.styles.fillColor = baseFill;
      data.cell.styles.fontSize = bodyFs;
      data.cell.styles.textColor = C.ink;
      data.cell.styles.cellPadding = { top: 6.5, bottom: 6.5, left: 10, right: 10 };
      data.cell.styles.minCellHeight = rowDef.minHeight;

      if (rowDef.kind === 'price') {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = bodyFs + 1.3;
        data.cell.styles.textColor = option.price.trim() ? C.ink : C.muted;
        data.cell.styles.cellPadding = { top: 7, bottom: 7, left: 10, right: 10 };
      } else if (rowDef.kind === 'description') {
        data.cell.styles.fontSize = Math.max(7, bodyFs - 0.15);
        data.cell.styles.textColor = option.description.trim() ? C.inkSoft : C.muted;
        data.cell.styles.cellPadding = { top: 7.5, bottom: 7.5, left: 10, right: 10 };
      } else if (rowDef.kind === 'link') {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = Math.max(6.6, bodyFs - 0.3);
        data.cell.styles.textColor = option.link.trim() ? C.accent : C.muted;
      } else if (rowDef.kind === 'criterion' && rowDef.criterion) {
        const criterion = rowDef.criterion;
        const raw = option.values[criterion.id];
        const isBest = isBestCell(criterion, raw, bestByCriterion[criterion.id] ?? null);

        if (criterion.type === 'number') {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fontSize = bodyFs + 0.6;
          if (isBest) {
            data.cell.styles.fillColor = C.bestFill;
            data.cell.styles.textColor = C.sageDark;
          } else if (!textValue(raw).trim()) {
            data.cell.styles.textColor = C.muted;
          }
        } else if (criterion.type === 'rating') {
          if (isBest) data.cell.styles.fillColor = C.bestFill;
        } else if (criterion.type === 'text') {
          data.cell.styles.textColor = textValue(raw).trim() ? C.ink : C.muted;
        }
      }
    },
    didDrawCell: (data) => {
      if (data.section === 'head') {
        if (data.column.index === 0) {
          drawCorner(data);
        } else {
          const meta = headMeta[data.column.index - 1];
          if (meta) drawOptionHead(data, meta);
        }
        return;
      }
      if (data.section !== 'body' || data.column.index === 0) return;

      const rowDef = rowDefs[data.row.index];
      const option = items[data.column.index - 1];
      if (!rowDef || !option) return;

      if (rowDef.kind === 'link' && option.link.trim()) {
        pdf.link(data.cell.x, data.cell.y, data.cell.width, data.cell.height, {
          url: normalizeUrl(option.link),
        });
      }

      if (rowDef.kind === 'criterion' && rowDef.criterion) {
        const criterion = rowDef.criterion;
        const raw = option.values[criterion.id];
        const isBest = isBestCell(criterion, raw, bestByCriterion[criterion.id] ?? null);

        if (criterion.type === 'rating') {
          drawRating(data, raw);
          if (isBest && !compact) drawBestBadge(data);
        } else if (criterion.type === 'boolean') {
          drawBoolean(data, raw);
        } else if (criterion.type === 'number' && isBest && !compact) {
          drawBestBadge(data);
        }
      }
    },
  });

  const tableState = pdf as unknown as { lastAutoTable?: { finalY?: number } };
  const lastY = tableState.lastAutoTable?.finalY ?? tableStartY;

  /* ------------------------------ Decision notes ------------------------------ */

  const notesText = options.includeNotes ? doc.notes.replace(/\r\n/g, '\n').trim() : '';
  if (notesText) {
    const notesFs = isA3 ? 9.4 : 8.8;
    const notesLineH = notesFs * 1.42;
    const notesWidth = contentW - 36;

    const buildNoteLines = (): string[] => {
      pdf.setFont(SANS, 'normal');
      pdf.setFontSize(notesFs);
      const paragraphs = notesText
        .split(/\n+/)
        .map((paragraph) => paragraph.replace(/[ \t]+/g, ' ').trim())
        .filter(Boolean);
      const lines: string[] = [];
      paragraphs.forEach((paragraph, index) => {
        if (index > 0) lines.push('');
        lines.push(...(pdf.splitTextToSize(paragraph, notesWidth) as string[]));
      });
      return lines;
    };

    const lines = buildNoteLines();
    const maxY = pageH - 48;
    let cursorY = lastY + 20;
    let remaining = [...lines];
    let continued = false;

    const addContinuationPage = () => {
      pdf.addPage();
      drawLogo(pdf, margin, 22, 17);
      pdf.setFont(SERIF, 'normal');
      pdf.setFontSize(13.5);
      pdf.setTextColor(...C.ink);
      pdf.text('Compara', margin + 23, 35.3);
      pdf.setFont(SANS, 'normal');
      pdf.setFontSize(7.3);
      pdf.setTextColor(...C.muted);
      pdf.text(fitOneLine(pdf, title, contentW * 0.55), pageW - margin, 35, { align: 'right' });
      pdf.setDrawColor(...C.line);
      pdf.setLineWidth(0.6);
      pdf.line(margin, 45, pageW - margin, 45);
      cursorY = 64;
    };

    while (remaining.length > 0) {
      const available = maxY - cursorY;
      const fit =
        available >= 54 ? Math.floor((available - 54) / notesLineH) + 1 : available >= 28 ? 1 : 0;

      if (fit <= 0 || (fit < 2 && remaining.length > fit)) {
        addContinuationPage();
        continue;
      }

      const count = Math.min(remaining.length, fit);
      const chunk = remaining.slice(0, count);
      remaining = remaining.slice(count);

      const boxH = 42 + (chunk.length - 1) * notesLineH + 15;
      pdf.setFillColor(...C.notesFill);
      pdf.roundedRect(margin, cursorY, contentW, boxH, 11, 11, 'F');
      pdf.setFillColor(...C.accent);
      pdf.roundedRect(margin, cursorY, 3.4, boxH, 1.7, 1.7, 'F');

      pdf.setFont(SERIF, 'normal');
      pdf.setFontSize(isA3 ? 14 : 12.5);
      pdf.setTextColor(...C.ink);
      pdf.text(continued ? 'Decision notes (continued)' : 'Decision notes', margin + 19, cursorY + 23);

      pdf.setFont(SANS, 'normal');
      pdf.setFontSize(notesFs);
      pdf.setTextColor(...C.inkSoft);
      chunk.forEach((line, index) => {
        if (line) pdf.text(line, margin + 19, cursorY + 42 + index * notesLineH);
      });

      cursorY += boxH + 18;
      continued = true;
      if (remaining.length > 0) addContinuationPage();
    }
  }

  /* -------------------------------- Footnotes -------------------------------- */

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    const footerY = pageH - 27;
    pdf.setDrawColor(...C.line);
    pdf.setLineWidth(0.6);
    pdf.line(margin, footerY - 11, pageW - margin, footerY - 11);
    pdf.setFont(SANS, 'normal');
    pdf.setFontSize(7.2);
    pdf.setTextColor(...C.muted);
    pdf.text('Compara  ·  Side-by-side decisions', margin, footerY);
    pdf.text(fitOneLine(pdf, title, contentW * 0.45), pageW / 2, footerY, { align: 'center' });
    pdf.text(`Page ${page} of ${pageCount}`, pageW - margin, footerY, { align: 'right' });
  }

  const slugBase = slugify(title).replace(/-comparison$/, '') || 'untitled';
  const fileName = `${slugBase}-comparison.pdf`;
  const blob = pdf.output('blob');

  return { fileName, blob, pageCount };
}
