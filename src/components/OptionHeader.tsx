import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, DragEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ImagePlus,
  Link2,
  Loader2,
  MoreHorizontal,
  Palette,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AutoTextarea } from './AutoTextarea';
import { FloatingMenu } from './FloatingMenu';
import type { MenuAnchor, MenuItemDef } from './FloatingMenu';
import { MediaDialog } from './MediaDialog';
import type { MediaTab } from './MediaDialog';
import { CURRENCIES } from '../constants';
import type { OptionItem } from '../types';
import { coverArtUrl, coverText } from '../lib/cover';
import { normalizeUrl, prettyUrl } from '../lib/format';
import { processImageFile } from '../lib/images';

interface OptionHeaderProps {
  option: OptionItem;
  index: number;
  accentColor: string;
  accentSoft: string;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  onUpdate: (patch: Partial<OptionItem>) => void;
  onMove: (direction: -1 | 1) => void;
  onRequestRemove: () => void;
}

export function OptionHeader({
  option,
  index,
  accentColor,
  accentSoft,
  canMoveLeft,
  canMoveRight,
  onUpdate,
  onMove,
  onRequestRemove,
}: OptionHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  const [processing, setProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mediaDialog, setMediaDialog] = useState<MediaTab | null>(null);

  const closeMenu = useCallback(() => setMenuAnchor(null), []);

  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(null), 4500);
    return () => window.clearTimeout(timer);
  }, [error]);

  const openMediaDialog = () => {
    if (processing) return;
    setMenuAnchor(null);
    setMediaDialog(hasPhoto ? 'upload' : hasCover ? 'cover' : 'upload');
  };

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      const dataUrl = await processImageFile(file);
      onUpdate({ image: dataUrl });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not use that image. Try another one.');
    } finally {
      setProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFile(event.target.files?.[0]);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const initial = option.name.trim().charAt(0).toUpperCase();
  const hasPhoto = Boolean(option.image);
  // A text cover only shows when there is no photo; a hidden cover comes back if the photo is removed.
  const coverUrl = !hasPhoto && option.cover ? coverArtUrl(option.cover, option.name) : null;
  const hasCover = Boolean(coverUrl);
  const hasMedia = hasPhoto || hasCover;
  const optionLabel = option.name.trim() || `option ${index + 1}`;
  const linkHref = normalizeUrl(option.link);
  const hasLink = linkHref.length > 0;
  const currencyList: string[] = (CURRENCIES as readonly string[]).includes(option.currency)
    ? [...CURRENCIES]
    : [option.currency, ...CURRENCIES];

  const items: MenuItemDef[] = [
    hasPhoto
      ? {
          label: 'Change photo',
          icon: <ImagePlus size={16} aria-hidden="true" />,
          onClick: () => setMediaDialog('upload'),
          disabled: processing,
        }
      : hasCover
        ? {
            label: 'Edit text cover',
            icon: <Palette size={16} aria-hidden="true" />,
            onClick: () => setMediaDialog('cover'),
          }
        : {
            label: 'Add photo or cover',
            icon: <ImagePlus size={16} aria-hidden="true" />,
            onClick: () => setMediaDialog('upload'),
            disabled: processing,
          },
    ...(hasPhoto
      ? [
          {
            label: 'Remove photo',
            icon: <X size={16} aria-hidden="true" />,
            onClick: () => onUpdate({ image: null }),
          },
        ]
      : []),
    ...(hasCover
      ? [
          {
            label: 'Remove cover',
            icon: <X size={16} aria-hidden="true" />,
            onClick: () => onUpdate({ cover: null }),
          },
        ]
      : []),
    {
      label: 'Move left',
      icon: <ArrowLeft size={16} aria-hidden="true" />,
      onClick: () => onMove(-1),
      disabled: !canMoveLeft,
      separatorBefore: true,
    },
    {
      label: 'Move right',
      icon: <ArrowRight size={16} aria-hidden="true" />,
      onClick: () => onMove(1),
      disabled: !canMoveRight,
    },
    {
      label: 'Remove option',
      icon: <Trash2 size={16} aria-hidden="true" />,
      onClick: onRequestRemove,
      tone: 'danger',
      separatorBefore: true,
    },
  ];

  const mediaStyle = {
    '--accent': accentColor,
    '--accent-soft': accentSoft,
  } as CSSProperties;

  return (
    <div className="option-head" style={mediaStyle}>
      <div
        className={[
          'option-media',
          hasMedia ? 'has-image' : 'is-empty',
          hasCover ? 'has-cover' : '',
          dragOver ? 'is-dragover' : '',
          processing ? 'is-processing' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={(event) => {
          if (hasMedia || processing) return;
          if ((event.target as HTMLElement).closest('button')) return;
          setMediaDialog('upload');
        }}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragOver(true);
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
        {hasPhoto ? (
          <img
            className="option-photo"
            src={option.image ?? undefined}
            alt={option.name.trim() || `Option ${index + 1}`}
            draggable={false}
          />
        ) : hasCover && coverUrl ? (
          <img
            className="option-photo option-cover-art"
            src={coverUrl}
            alt={`${coverText(option.cover!, option.name)} — text cover`}
            draggable={false}
          />
        ) : (
          <div className="media-fallback" aria-hidden="true">
            <span className="fallback-orb fallback-orb-a" />
            <span className="fallback-orb fallback-orb-b" />
            {initial ? (
              <span className="fallback-initial">{initial}</span>
            ) : (
              <ImagePlus className="fallback-icon" size={40} strokeWidth={1.4} />
            )}
            <span className="fallback-caption">
              {initial ? 'Add a photo or design a cover' : 'Add a photo or text cover to bring this option to life'}
            </span>
          </div>
        )}

        <button
          type="button"
          className="media-icon-btn media-menu-btn"
          aria-label={`More actions for ${optionLabel}`}
          aria-haspopup="menu"
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            setMenuAnchor({ top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right });
          }}
        >
          <MoreHorizontal size={18} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="media-upload-btn"
          onClick={openMediaDialog}
          disabled={processing}
          aria-haspopup="dialog"
          aria-label={
            hasPhoto
              ? `Change photo for ${optionLabel}`
              : hasCover
                ? `Edit text cover for ${optionLabel}`
                : `Add a photo, image link or text cover for ${optionLabel}`
          }
        >
          {hasPhoto ? (
            <ImagePlus size={14} aria-hidden="true" />
          ) : hasCover ? (
            <Palette size={14} aria-hidden="true" />
          ) : (
            <ImagePlus size={14} aria-hidden="true" />
          )}
          {hasPhoto ? 'Change photo' : hasCover ? 'Edit cover' : 'Add image'}
        </button>

        {dragOver && (
          <div className="media-overlay media-drop">
            <Upload size={22} aria-hidden="true" />
            <span>Drop to upload</span>
          </div>
        )}

        {processing && (
          <div className="media-overlay media-working" role="status">
            <Loader2 size={22} className="spin" aria-hidden="true" />
            <span>Optimizing photo…</span>
          </div>
        )}

        {error && (
          <div className="media-error" role="alert">
            {error}
          </div>
        )}

        <input
          ref={fileInputRef}
          className="visually-hidden"
          type="file"
          accept="image/*"
          tabIndex={-1}
          aria-hidden="true"
          onClick={(event) => event.stopPropagation()}
          onChange={handleInputChange}
        />
      </div>

      <div className="option-kicker">
        <span className="option-number" style={{ color: accentColor }}>
          {String(index + 1).padStart(2, '0')}
        </span>
        <span className="kicker-rule" aria-hidden="true" />
        <input
          className="tagline-input"
          value={option.tagline}
          placeholder="Short descriptor"
          aria-label={`Short descriptor for ${option.name.trim() || `option ${index + 1}`}`}
          maxLength={48}
          onChange={(event) => onUpdate({ tagline: event.target.value })}
        />
      </div>

      <AutoTextarea
        className="option-name"
        value={option.name}
        placeholder="Option name"
        aria-label={`Name of option ${index + 1}`}
        maxLength={70}
        data-focus-id={`opt-name-${option.id}`}
        onChange={(event) => onUpdate({ name: event.target.value })}
      />

      <div className="price-line" title="Price and billing period">
        <select
          className="currency-select"
          value={option.currency}
          aria-label={`Currency for ${option.name.trim() || `option ${index + 1}`}`}
          style={{ width: `calc(${Math.max(1.1, option.currency.length + 0.22)}ch + 4px)` }}
          onChange={(event) => onUpdate({ currency: event.target.value })}
        >
          {currencyList.map((currency) => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </select>
        <input
          className="price-amount"
          value={option.price}
          placeholder="Custom"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          aria-label={`Price for ${option.name.trim() || `option ${index + 1}`}`}
          style={{ width: `calc(${Math.max(option.price.length, 5.8)}ch + 6px)` }}
          onChange={(event) => {
            const next = event.target.value.replace(/[^\d.,\s]/g, '').slice(0, 12);
            onUpdate({ price: next });
          }}
        />
        <span className="price-slash" aria-hidden="true">
          /
        </span>
        <input
          className="price-unit"
          value={option.billing}
          placeholder="per month"
          aria-label={`Billing period for ${option.name.trim() || `option ${index + 1}`}`}
          maxLength={32}
          onChange={(event) => onUpdate({ billing: event.target.value })}
        />
      </div>

      <div className={`option-link${hasLink ? ' has-link' : ''}`}>
        <Link2 size={15} className="link-icon" aria-hidden="true" />
        <input
          className="option-link-input"
          value={option.link}
          placeholder="Add website link"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          aria-label={`Website link for ${option.name.trim() || `option ${index + 1}`}`}
          onChange={(event) => onUpdate({ link: event.target.value })}
          onBlur={(event) => {
            const raw = event.target.value.trim();
            if (raw && !/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
              onUpdate({ link: `https://${raw}` });
            }
          }}
        />
        {hasLink && (
          <a
            className="link-open"
            href={linkHref}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`Open ${prettyUrl(option.link)} in a new tab`}
            title={prettyUrl(option.link)}
            onClick={(event) => event.stopPropagation()}
          >
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        )}
      </div>

      {menuAnchor && <FloatingMenu anchor={menuAnchor} items={items} onClose={closeMenu} label="Option actions" />}

      {mediaDialog && (
        <MediaDialog
          option={option}
          initialTab={mediaDialog}
          onClose={() => setMediaDialog(null)}
          onApply={(patch) => {
            onUpdate(patch);
            setMediaDialog(null);
          }}
        />
      )}
    </div>
  );
}
