import type { CoverStyle, TextCover } from '../types';

/**
 * Text covers: a stand-in picture for options that have no photo.
 *
 * A cover is just a small description ({ text, from, to, angle, style }). The art
 * itself is generated as a self-contained SVG data URL, so the exact same picture
 * is used on the board, in the library thumbnails and in the exported PDF.
 * The lettering uses a plain system sans-serif (Arial / Helvetica) so it looks
 * like a poster and never gets confused with the app's own typefaces.
 */

export interface CoverPreset {
  id: string;
  name: string;
  from: string;
  to: string;
  /** CSS gradient angle in degrees (0 = to top, 90 = to right). */
  angle: number;
  style: CoverStyle;
}

export const COVER_PRESETS: CoverPreset[] = [
  { id: 'ember', name: 'Ember', from: '#f0653f', to: '#b7321b', angle: 135, style: 'linear' },
  { id: 'sunset', name: 'Sunset', from: '#ffc56e', to: '#e8613a', angle: 150, style: 'linear' },
  { id: 'rose', name: 'Rose', from: '#f6b0c3', to: '#a9436b', angle: 135, style: 'linear' },
  { id: 'lavender', name: 'Lavender', from: '#c9b8f2', to: '#6a58b0', angle: 140, style: 'linear' },
  { id: 'indigo', name: 'Indigo', from: '#3f55a3', to: '#141d45', angle: 150, style: 'linear' },
  { id: 'aegean', name: 'Aegean', from: '#7fd3ec', to: '#1e6e9c', angle: 135, style: 'linear' },
  { id: 'lagoon', name: 'Lagoon', from: '#24808a', to: '#0c2f3a', angle: 135, style: 'radial' },
  { id: 'spruce', name: 'Spruce', from: '#2f6a58', to: '#122e27', angle: 135, style: 'linear' },
  { id: 'meadow', name: 'Meadow', from: '#cfe59a', to: '#4f8a4c', angle: 130, style: 'linear' },
  { id: 'citrus', name: 'Citrus', from: '#ffe07a', to: '#f0952f', angle: 135, style: 'radial' },
  { id: 'sand', name: 'Sand', from: '#f8ead6', to: '#d9b68c', angle: 140, style: 'linear' },
  { id: 'clay', name: 'Clay', from: '#d98e6a', to: '#8a4a33', angle: 135, style: 'linear' },
  { id: 'sky', name: 'Sky', from: '#d6ecfa', to: '#7fb2de', angle: 140, style: 'linear' },
  { id: 'graphite', name: 'Graphite', from: '#4e4942', to: '#1a1714', angle: 135, style: 'radial' },
  { id: 'charcoal', name: 'Charcoal', from: '#2e2925', to: '#2e2925', angle: 0, style: 'solid' },
  { id: 'poppy', name: 'Poppy', from: '#d9482b', to: '#d9482b', angle: 0, style: 'solid' },
];

export const COVER_STYLES: { value: CoverStyle; label: string }[] = [
  { value: 'linear', label: 'Gradient' },
  { value: 'radial', label: 'Radial' },
  { value: 'solid', label: 'Solid' },
];

export const COVER_TEXT_MAX = 80;

/* --------------------------------- Normalising --------------------------------- */

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Accepts #rgb / #rrggbb and returns lowercase #rrggbb, or null when invalid. */
export function normalizeHex(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!HEX_RE.test(trimmed)) return null;
  const hex = trimmed.slice(1).toLowerCase();
  if (hex.length === 3) return `#${hex[0]}${hex[0]}${hex[1]}${hex[1]}${hex[2]}${hex[2]}`;
  return `#${hex}`;
}

function isCoverStyle(value: unknown): value is CoverStyle {
  return value === 'linear' || value === 'radial' || value === 'solid';
}

export function cleanCoverText(value: string): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, COVER_TEXT_MAX);
}

/** Validates a stored cover, filling gaps with safe defaults. */
export function normalizeCover(raw: unknown): TextCover | null {
  if (!raw || typeof raw !== 'object') return null;
  const source = raw as Partial<TextCover>;
  const fallback = COVER_PRESETS[0];
  const from = normalizeHex(source.from) ?? fallback.from;
  const to = normalizeHex(source.to) ?? from;
  const style = isCoverStyle(source.style) ? source.style : 'linear';
  const rawAngle =
    typeof source.angle === 'number' && Number.isFinite(source.angle) ? source.angle : fallback.angle;
  const angle = ((Math.round(rawAngle) % 360) + 360) % 360;
  const text = typeof source.text === 'string' ? cleanCoverText(source.text) : '';
  return { text, from, to, angle, style };
}

/* ---------------------------------- Choosing ---------------------------------- */

function randomAngle(): number {
  return Math.floor(Math.random() * 24) * 15;
}

/** A fresh cover from a random preset — used the first time a text cover is opened. */
export function randomCover(text = '', excludeId?: string | null): TextCover {
  const pool = excludeId ? COVER_PRESETS.filter((preset) => preset.id !== excludeId) : COVER_PRESETS;
  const preset = pool[Math.floor(Math.random() * pool.length)] ?? COVER_PRESETS[0];
  const angle = preset.style === 'linear' ? randomAngle() : preset.angle;
  return { text, from: preset.from, to: preset.to, angle, style: preset.style };
}

/** Keeps the text but picks a different preset and a new direction. */
export function shuffleCover(cover: TextCover): TextCover {
  return randomCover(cover.text, coverPresetId(cover));
}

/** The preset whose colours and style are currently in use, if any. */
export function coverPresetId(cover: TextCover): string | null {
  const from = normalizeHex(cover.from) ?? cover.from;
  const to = normalizeHex(cover.to) ?? cover.to;
  const preset = COVER_PRESETS.find(
    (item) => item.from === from && item.to === to && item.style === cover.style,
  );
  return preset ? preset.id : null;
}

/** The words that actually appear on a cover. */
export function coverText(cover: TextCover, fallbackName = ''): string {
  return cleanCoverText(cover.text) || cleanCoverText(fallbackName) || 'Option';
}

/** CSS background for swatches and the cover preview in the editor. */
export function backgroundCss(style: CoverStyle, from: string, to: string, angle: number): string {
  if (style === 'solid') return from;
  if (style === 'radial') return `radial-gradient(circle at 50% 45%, ${from} 0%, ${to} 100%)`;
  return `linear-gradient(${angle}deg, ${from}, ${to})`;
}

/* -------------------------------- SVG rendering -------------------------------- */

const W = 1280;
const H = 720;
const TEXT_MAX_WIDTH = 1040;
const TEXT_MAX_LINES = 3;
const MAX_FONT = 136;
const MIN_FONT = 44;
const INK_DARK = '#1c1815';
const INK_LIGHT = '#fffaf2';
const COVER_FONT = "Arial, 'Helvetica Neue', Helvetica, 'Liberation Sans', sans-serif";

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): Rgb {
  const value = parseInt(hex.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function linearChannel(channel: number): number {
  const s = channel / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b);
}

function contrast(a: number, b: number): number {
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Picks dark ink or warm white — whichever stays readable on every stop of the background. */
function coverInk(from: string, to: string, style: CoverStyle): string {
  const stops = style === 'solid' ? [from] : [from, to];
  const lums = stops.map((stop) => luminance(stop));
  const darkLum = luminance(INK_DARK);
  const lightLum = luminance(INK_LIGHT);
  const darkScore = Math.min(...lums.map((lum) => contrast(darkLum, lum)));
  const lightScore = Math.min(...lums.map((lum) => contrast(lightLum, lum)));
  return darkScore >= lightScore ? INK_DARK : INK_LIGHT;
}

/** Approximate advance width for Arial Bold — good enough for poster-sized wrapping. */
function charWidth(ch: string, size: number): number {
  const code = ch.codePointAt(0) ?? 0;
  if (code > 0x2e7f) return size;
  if (ch === ' ') return size * 0.28;
  if ("ilI.,:;'!|".includes(ch)) return size * 0.28;
  if ('fjrt()[]-'.includes(ch)) return size * 0.36;
  if ('mwMW@'.includes(ch)) return size * 0.9;
  if (ch === '&') return size * 0.72;
  if (ch === '%') return size * 0.86;
  if (code >= 65 && code <= 90) return size * 0.68;
  if (code >= 48 && code <= 57) return size * 0.56;
  return size * 0.55;
}

function measureText(text: string, size: number): number {
  let width = 0;
  for (const ch of text) width += charWidth(ch, size);
  return width;
}

function wrapCoverLines(text: string, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  const paragraphs = text.split(/\r?\n/);
  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measureText(candidate, size) <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current) lines.push(current);
      current = '';
      if (measureText(word, size) <= maxWidth) {
        current = word;
      } else {
        // A single word wider than the cover: break it across lines by character.
        let chunk = '';
        for (const ch of word) {
          if (chunk && measureText(chunk + ch, size) > maxWidth) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

interface CoverTextLayout {
  size: number;
  lines: string[];
  advance: number;
}

/** Largest font size at which the text fits in at most three lines. */
function layoutCoverText(text: string): CoverTextLayout {
  for (let size = MAX_FONT; size >= MIN_FONT; size -= 4) {
    const lines = wrapCoverLines(text, size, TEXT_MAX_WIDTH);
    const fits =
      lines.length > 0 &&
      lines.length <= TEXT_MAX_LINES &&
      lines.every((line) => measureText(line, size) <= TEXT_MAX_WIDTH);
    if (fits) return { size, lines, advance: size * 1.1 };
  }
  const all = wrapCoverLines(text, MIN_FONT, TEXT_MAX_WIDTH);
  const lines = all.slice(0, TEXT_MAX_LINES);
  if (all.length > TEXT_MAX_LINES && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 1 && measureText(`${last}…`, MIN_FONT) > TEXT_MAX_WIDTH) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last.replace(/[\s.,;:-]+$/, '')}…`;
  }
  if (lines.length === 0) lines.push('Option');
  return { size: MIN_FONT, lines, advance: MIN_FONT * 1.1 };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildCoverSvg(cover: TextCover, text: string): string {
  const from = normalizeHex(cover.from) ?? COVER_PRESETS[0].from;
  const to = normalizeHex(cover.to) ?? from;
  const style = isCoverStyle(cover.style) ? cover.style : 'linear';
  const angle = ((Math.round(cover.angle) % 360) + 360) % 360;
  const ink = coverInk(from, to, style);
  const { size, lines, advance } = layoutCoverText(text);

  const gradient =
    style === 'linear'
      ? `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="0" gradientTransform="rotate(${angle - 90} 0.5 0.5)"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`
      : style === 'radial'
        ? `<radialGradient id="bg" cx="0.5" cy="0.5" r="0.72"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></radialGradient>`
        : '';
  const background = style === 'solid' ? from : 'url(#bg)';

  const barW = Math.round(Math.max(56, Math.min(120, size * 0.56)));
  const barH = Math.max(7, Math.round(size * 0.08));
  const gap = Math.round(size * 0.34);
  const textBlockH = (lines.length - 1) * advance + size;
  const totalH = barH + gap + textBlockH;
  const top = Math.round((H - totalH) / 2);
  const barX = (W - barW) / 2;
  const firstBaseline = top + barH + gap + size * 0.76;
  const letterSpacing = (-size * 0.018).toFixed(2);

  const textEls = lines
    .map(
      (line, index) =>
        `<text x="${W / 2}" y="${(firstBaseline + index * advance).toFixed(1)}">${escapeXml(line)}</text>`,
    )
    .join('');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
    `<defs>${gradient}</defs>`,
    `<rect width="${W}" height="${H}" fill="${background}"/>`,
    `<circle cx="1108" cy="64" r="248" fill="${ink}" opacity="0.09"/>`,
    `<circle cx="118" cy="676" r="216" fill="${ink}" opacity="0.07"/>`,
    `<circle cx="1150" cy="618" r="112" fill="none" stroke="${ink}" stroke-width="3" opacity="0.22"/>`,
    `<rect x="28" y="28" width="${W - 56}" height="${H - 56}" rx="36" fill="none" stroke="${ink}" stroke-width="2.5" opacity="0.18"/>`,
    `<rect x="${barX}" y="${top}" width="${barW}" height="${barH}" rx="${(barH / 2).toFixed(1)}" fill="${ink}" opacity="0.7"/>`,
    `<g font-family="${COVER_FONT}" font-weight="700" font-size="${size}" fill="${ink}" text-anchor="middle" letter-spacing="${letterSpacing}">${textEls}</g>`,
    '</svg>',
  ].join('');
}

const artCache = new Map<string, string>();

/** Data URL of the generated cover art, cached per design. */
export function coverArtUrl(cover: TextCover, fallbackName = ''): string {
  const text = coverText(cover, fallbackName);
  const from = normalizeHex(cover.from) ?? cover.from;
  const to = normalizeHex(cover.to) ?? cover.to;
  const key = `${cover.style}|${from}|${to}|${Math.round(cover.angle)}|${text}`;
  const cached = artCache.get(key);
  if (cached) return cached;
  const svg = buildCoverSvg(cover, text);
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  if (artCache.size >= 200) artCache.clear();
  artCache.set(key, url);
  return url;
}
