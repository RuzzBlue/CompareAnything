import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, DragEvent, KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Check, ImagePlus, Link2, Loader2, Palette, Shuffle, Type, Upload, X } from 'lucide-react';
import type { CoverStyle, OptionItem, TextCover } from '../types';
import {
  backgroundCss,
  cleanCoverText,
  COVER_PRESETS,
  COVER_STYLES,
  COVER_TEXT_MAX,
  coverArtUrl,
  coverPresetId,
  coverText,
  randomCover,
  shuffleCover,
} from '../lib/cover';
import type { CoverPreset } from '../lib/cover';
import { processImageFile, processImageUrl } from '../lib/images';

export type MediaTab = 'upload' | 'url' | 'cover';

interface MediaDialogProps {
  option: OptionItem;
  initialTab: MediaTab;
  onClose: () => void;
  onApply: (patch: Partial<OptionItem>) => void;
}

const TABS: { id: MediaTab; label: string; icon: ReactNode }[] = [
  { id: 'upload', label: 'Upload', icon: <Upload size={15} aria-hidden="true" /> },
  { id: 'url', label: 'From URL', icon: <Link2 size={15} aria-hidden="true" /> },
  { id: 'cover', label: 'Text cover', icon: <Type size={15} aria-hidden="true" /> },
];

/**
 * One place to give an option a picture: upload a file, pull one in from a link,
 * or design a text cover. Rendered in a portal above the board.
 */
export function MediaDialog({ option, initialTab, onClose, onApply }: MediaDialogProps) {
  const [tab, setTab] = useState<MediaTab>(initialTab);
  const [draft, setDraft] = useState<TextCover>(() => option.cover ?? randomCover(option.name.trim()));
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [url, setUrl] = useState('');
  const [urlBusy, setUrlBusy] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const busy = uploading || urlBusy;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  // Lock the page behind the dialog, move focus in, and hand it back on close.
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => dialogRef.current?.focus(), 50);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busyRef.current) onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleFile = async (file: File | undefined | null) => {
    if (!file || uploading) return;
    setUploadError(null);
    setUploading(true);
    try {
      const dataUrl = await processImageFile(file);
      onApply({ image: dataUrl });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'We could not use that image. Try another one.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    if (uploading) return;
    const file = event.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const applyUrl = async () => {
    if (busy) return;
    const trimmed = url.trim();
    if (!trimmed) {
      setUrlError('Paste the address of an image first.');
      return;
    }
    setUrlError(null);
    setUrlBusy(true);
    try {
      const dataUrl = await processImageUrl(trimmed);
      onApply({ image: dataUrl });
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : 'We couldn’t load an image from that link.');
    } finally {
      setUrlBusy(false);
    }
  };

  const name = option.name.trim();
  const previewUrl = coverArtUrl(draft, name);
  const previewText = coverText(draft, name);
  const activePreset = coverPresetId(draft);

  const pickPreset = (preset: CoverPreset) => {
    setDraft((current) => ({
      ...current,
      from: preset.from,
      to: preset.to,
      angle: preset.angle,
      style: preset.style,
    }));
  };

  const setStyle = (style: CoverStyle) => {
    setDraft((current) => ({ ...current, style }));
  };

  const saveCover = () => {
    onApply({ image: null, cover: { ...draft, text: cleanCoverText(draft.text) } });
  };

  const handleTabKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const index = TABS.findIndex((item) => item.id === tab);
    const step = event.key === 'ArrowRight' ? 1 : TABS.length - 1;
    const next = TABS[(index + step) % TABS.length];
    setTab(next.id);
    window.requestAnimationFrame(() => document.getElementById(`media-tab-${next.id}`)?.focus());
  };

  const dropzoneClass = ['media-dropzone', dragOver ? 'is-dragover' : '', uploading ? 'is-busy' : '']
    .filter(Boolean)
    .join(' ');

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="media-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="media-title"
        tabIndex={-1}
      >
        <header className="media-head">
          <button
            type="button"
            className="media-close"
            onClick={onClose}
            disabled={busy}
            aria-label="Close image dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
          <p className="eyebrow eyebrow-small">
            <span className="eyebrow-line" aria-hidden="true" />
            Option image
          </p>
          <h2 id="media-title" className="media-title">
            {name ? (
              <>
                Image for <em>{name}</em>
              </>
            ) : (
              'Add an image'
            )}
          </h2>
          <p className="media-sub">
            Upload a picture, paste an image link, or turn the name into a designed cover — no photo needed.
          </p>
        </header>

        <div className="media-tabs" role="tablist" aria-label="Image source" onKeyDown={handleTabKeys}>
          {TABS.map((item) => (
            <button
              key={item.id}
              id={`media-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              aria-controls={`media-panel-${item.id}`}
              tabIndex={tab === item.id ? 0 : -1}
              className={`media-tab${tab === item.id ? ' is-active' : ''}`}
              disabled={busy}
              onClick={() => setTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="media-body">
          {tab === 'upload' && (
            <div
              className="media-panel"
              id="media-panel-upload"
              role="tabpanel"
              aria-labelledby="media-tab-upload"
            >
              <div
                className={dropzoneClass}
                role="button"
                tabIndex={0}
                aria-label="Choose an image file to upload"
                aria-disabled={uploading || undefined}
                onClick={() => {
                  if (!uploading) fileRef.current?.click();
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    if (!uploading) fileRef.current?.click();
                  }
                }}
                onDragEnter={(event) => {
                  event.preventDefault();
                  if (!uploading) setDragOver(true);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = 'copy';
                }}
                onDragLeave={(event) => {
                  if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
                  setDragOver(false);
                }}
                onDrop={handleDrop}
              >
                <span className="dropzone-icon" aria-hidden="true">
                  {uploading ? <Loader2 size={26} className="spin" /> : <Upload size={24} />}
                </span>
                <span className="dropzone-title">
                  {uploading ? 'Preparing your photo…' : 'Choose an image, or drop it here'}
                </span>
                <span className="dropzone-hint">
                  JPG, PNG, WebP or GIF · up to 15 MB. It’s cropped to 16:9 and saved with this comparison.
                </span>
                <span className="btn btn-dark dropzone-btn" aria-hidden="true">
                  <ImagePlus size={16} />
                  {option.image ? 'Choose a different photo' : 'Choose image'}
                </span>
                <input
                  ref={fileRef}
                  className="visually-hidden"
                  type="file"
                  accept="image/*"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={(event) => event.stopPropagation()}
                  onChange={(event) => {
                    void handleFile(event.target.files?.[0]);
                  }}
                />
              </div>
              {uploadError && (
                <p className="media-inline-error" role="alert">
                  <AlertCircle size={15} aria-hidden="true" />
                  <span>{uploadError}</span>
                </p>
              )}
            </div>
          )}

          {tab === 'url' && (
            <form
              className="media-panel"
              id="media-panel-url"
              role="tabpanel"
              aria-labelledby="media-tab-url"
              onSubmit={(event) => {
                event.preventDefault();
                void applyUrl();
              }}
            >
              <label className="field-label" htmlFor="media-url">
                Image address
              </label>
              <div className={`url-row${urlError ? ' has-error' : ''}`}>
                <span className="url-icon" aria-hidden="true">
                  <Link2 size={16} />
                </span>
                <input
                  id="media-url"
                  type="text"
                  inputMode="url"
                  value={url}
                  placeholder="https://example.com/photo.jpg"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  disabled={urlBusy}
                  aria-invalid={urlError ? true : undefined}
                  aria-describedby="media-url-help"
                  onChange={(event) => {
                    setUrl(event.target.value);
                    if (urlError) setUrlError(null);
                  }}
                />
                <button type="submit" className="btn btn-dark url-submit" disabled={urlBusy || !url.trim()}>
                  {urlBusy ? (
                    <Loader2 size={15} className="spin" aria-hidden="true" />
                  ) : (
                    <ImagePlus size={15} aria-hidden="true" />
                  )}
                  <span>{urlBusy ? 'Loading…' : 'Use image'}</span>
                </button>
              </div>
              {urlError ? (
                <p className="media-inline-error" id="media-url-help" role="alert">
                  <AlertCircle size={15} aria-hidden="true" />
                  <span>{urlError}</span>
                </p>
              ) : (
                <p className="media-help" id="media-url-help">
                  Paste a direct link to a JPG, PNG, WebP or GIF. We fetch it, crop it to 16:9 and keep a copy with
                  this comparison, so it still appears in PDFs and offline. If a site blocks outside use of its
                  images, save the picture and upload the file instead.
                </p>
              )}
            </form>
          )}

          {tab === 'cover' && (
            <div
              className="media-panel"
              id="media-panel-cover"
              role="tabpanel"
              aria-labelledby="media-tab-cover"
            >
              <div className="cover-studio">
                <div className="cover-top">
                  <div className="cover-preview-wrap">
                    <div className="cover-preview">
                      <img src={previewUrl} alt={`Cover preview: ${previewText}`} draggable={false} />
                    </div>
                    <span className="cover-preview-caption">Live preview</span>
                  </div>

                  <div className="cover-fields">
                    <label className="cover-field">
                      <span className="field-label">Text on the cover</span>
                      <input
                        className="cover-text-input"
                        type="text"
                        value={draft.text}
                        maxLength={COVER_TEXT_MAX}
                        placeholder={name || 'Type the words to show'}
                        autoComplete="off"
                        spellCheck={false}
                        onChange={(event) =>
                          setDraft((current) => ({ ...current, text: event.target.value }))
                        }
                      />
                    </label>

                    <div className="cover-field">
                      <span className="field-label" id="cover-style-label">
                        Background style
                      </span>
                      <div className="cover-segmented" role="radiogroup" aria-labelledby="cover-style-label">
                        {COVER_STYLES.map((item) => (
                          <button
                            key={item.value}
                            type="button"
                            role="radio"
                            aria-checked={draft.style === item.value}
                            className={`cover-seg${draft.style === item.value ? ' is-active' : ''}`}
                            onClick={() => setStyle(item.value)}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="cover-field">
                      <span className="field-label">{draft.style === 'solid' ? 'Colour' : 'Colours'}</span>
                      <div className="cover-colors">
                        <label
                          className="cover-color"
                          title={draft.style === 'solid' ? 'Pick a background colour' : 'Pick the first colour'}
                        >
                          <input
                            type="color"
                            value={draft.from}
                            aria-label={draft.style === 'solid' ? 'Background colour' : 'First gradient colour'}
                            onChange={(event) =>
                              setDraft((current) => ({ ...current, from: event.target.value }))
                            }
                          />
                          <span className="cover-color-copy">
                            <span>{draft.style === 'solid' ? 'Fill' : 'From'}</span>
                            <code>{draft.from.toUpperCase()}</code>
                          </span>
                        </label>
                        {draft.style !== 'solid' && (
                          <label className="cover-color" title="Pick the second colour">
                            <input
                              type="color"
                              value={draft.to}
                              aria-label="Second gradient colour"
                              onChange={(event) =>
                                setDraft((current) => ({ ...current, to: event.target.value }))
                              }
                            />
                            <span className="cover-color-copy">
                              <span>To</span>
                              <code>{draft.to.toUpperCase()}</code>
                            </span>
                          </label>
                        )}
                      </div>
                    </div>

                    {draft.style === 'linear' && (
                      <label className="cover-field cover-angle" htmlFor="cover-angle">
                        <span className="field-label cover-angle-head">
                          Direction
                          <span className="cover-angle-value">{draft.angle}°</span>
                        </span>
                        <input
                          id="cover-angle"
                          className="cover-range"
                          type="range"
                          min={0}
                          max={360}
                          step={5}
                          value={draft.angle}
                          style={{ background: `linear-gradient(90deg, ${draft.from}, ${draft.to})` }}
                          onChange={(event) =>
                            setDraft((current) => ({ ...current, angle: Number(event.target.value) }))
                          }
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div className="cover-presets">
                  <div className="cover-presets-head">
                    <span className="field-label">Palettes</span>
                    <button
                      type="button"
                      className="cover-shuffle"
                      onClick={() => setDraft((current) => shuffleCover(current))}
                    >
                      <Shuffle size={13} aria-hidden="true" />
                      Shuffle
                    </button>
                  </div>
                  <div className="cover-swatches" role="group" aria-label="Background presets">
                    {COVER_PRESETS.map((preset) => {
                      const active = activePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          className={`cover-swatch${active ? ' is-active' : ''}`}
                          style={
                            {
                              background: backgroundCss(preset.style, preset.from, preset.to, preset.angle),
                            } as CSSProperties
                          }
                          title={preset.name}
                          aria-label={`${preset.name} background`}
                          aria-pressed={active}
                          onClick={() => pickPreset(preset)}
                        >
                          {active && <Check size={17} strokeWidth={3.2} aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {option.image && (
                <p className="cover-replace-note">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>Saving this cover replaces the current photo. You can add a new photo any time.</span>
                </p>
              )}
            </div>
          )}
        </div>

        <footer className="media-foot">
          <span className="media-foot-hint">
            {tab === 'cover'
              ? 'Set in a clean system font (Arial / Helvetica) — it prints in your PDF too.'
              : 'Images stay in this browser — nothing is uploaded to a server.'}
          </span>
          <div className="media-foot-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            {tab === 'cover' && (
              <button type="button" className="btn btn-primary" onClick={saveCover}>
                {option.cover && !option.image ? (
                  <Check size={16} aria-hidden="true" />
                ) : (
                  <Palette size={16} aria-hidden="true" />
                )}
                {option.cover && !option.image ? 'Update cover' : 'Save cover'}
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
