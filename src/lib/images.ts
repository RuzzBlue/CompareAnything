export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('We could not read that image. Try a JPG, PNG or WebP file.'));
    img.src = src;
  });
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not prepare this image.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return [canvas, ctx];
}

/** Cover-crops an image to the requested aspect ratio and returns a JPEG data URL. */
async function cropToJpeg(src: string, aspect: number, outWidth: number, quality: number): Promise<string> {
  const img = await loadImage(src);
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!naturalW || !naturalH) throw new Error('That image appears to be empty.');

  const targetW = Math.max(32, Math.min(outWidth, naturalW));
  const targetH = Math.max(1, Math.round(targetW / aspect));
  const [canvas, ctx] = makeCanvas(targetW, targetH);

  const sourceAspect = naturalW / naturalH;
  let sx = 0;
  let sy = 0;
  let sw = naturalW;
  let sh = naturalH;

  if (sourceAspect > aspect) {
    sw = naturalH * aspect;
    sx = (naturalW - sw) / 2;
  } else {
    sh = naturalW / aspect;
    sy = (naturalH - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', quality);
}

/** Validates and compresses an uploaded photo so it stores neatly in IndexedDB. */
export async function processImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file — JPG, PNG, WebP or GIF.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('That image is over 15 MB. Try a smaller version.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    return await cropToJpeg(objectUrl, 16 / 9, 1280, 0.86);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Cleans up a pasted image address. Accepts http(s) links, image data URLs and
 * bare domains like `example.com/photo.jpg`; rejects anything else.
 */
export function normalizeImageUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^data:image\/[a-z0-9.+-]+[;,]/i.test(trimmed)) return trimmed;
  if (/^https?:\/\/\S+$/i.test(trimmed)) return trimmed;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return null; // e.g. javascript:, file:, ftp:
  if (/\s/.test(trimmed)) return null;
  if (/^[^\s/]+\.[^\s/]{2,}(\/|$|\?)/.test(trimmed)) return `https://${trimmed}`;
  return null;
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

const URL_LOAD_ERROR =
  'We couldn’t load an image from that link. Check the address, or save the picture and upload the file instead.';
const URL_TIMEOUT_ERROR =
  'That link took too long to respond. Check the address, or save the picture and upload the file instead.';

/**
 * Fetches an image from a web address and stores a compressed 16:9 copy as a
 * data URL, so the comparison keeps working offline and inside the PDF.
 * Sites that block cross-origin use will fail here — uploading the file always works.
 */
export async function processImageUrl(raw: string): Promise<string> {
  const url = normalizeImageUrl(raw);
  if (!url) {
    throw new Error('That doesn’t look like an image link. Paste a full address beginning with https://');
  }
  let jpeg: string;
  try {
    jpeg = await withTimeout(cropToJpeg(url, 16 / 9, 1280, 0.86), 25000, URL_TIMEOUT_ERROR);
  } catch (error) {
    if (error instanceof Error && error.message === URL_TIMEOUT_ERROR) throw error;
    throw new Error(URL_LOAD_ERROR);
  }
  return jpeg;
}

/** Rasterizes any stored image (including demo SVGs and text covers) to a right-sized JPEG for the PDF. */
export async function toPdfJpeg(src: string, aspect: number, outWidth = 680): Promise<string> {
  return cropToJpeg(src, aspect, outWidth, 0.86);
}
