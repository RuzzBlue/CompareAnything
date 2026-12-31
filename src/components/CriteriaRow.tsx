import { useCallback, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Hash,
  MoreHorizontal,
  Sparkles,
  Star,
  Trash2,
  TrendingDown,
  TrendingUp,
  Type,
  X,
} from 'lucide-react';
import { AutoTextarea } from './AutoTextarea';
import { FloatingMenu } from './FloatingMenu';
import type { MenuAnchor, MenuItemDef } from './FloatingMenu';
import { StarRating } from './StarRating';
import { CRITERION_TYPE_LABEL } from '../constants';
import type { Criterion, CriterionValue, OptionItem } from '../types';
import { isBestCell, parseNumericValue } from '../lib/format';

interface CriteriaRowProps {
  criterion: Criterion;
  criterionIndex: number;
  criteriaCount: number;
  options: OptionItem[];
  best: number | null;
  onSetValue: (optionId: string, value: CriterionValue) => void;
  onUpdate: (patch: Partial<Criterion>) => void;
  onMove: (direction: -1 | 1) => void;
  onRequestRemove: () => void;
}

function TypeIcon({ type }: { type: Criterion['type'] }) {
  if (type === 'number') return <Hash size={12} strokeWidth={2.4} aria-hidden="true" />;
  if (type === 'rating') return <Star size={12} strokeWidth={2.2} aria-hidden="true" />;
  if (type === 'boolean') return <Check size={13} strokeWidth={2.8} aria-hidden="true" />;
  return <Type size={13} strokeWidth={2.2} aria-hidden="true" />;
}

function BestBadge() {
  return (
    <span className="best-badge">
      <Sparkles size={11} aria-hidden="true" />
      Best
    </span>
  );
}

export function CriteriaRow({
  criterion,
  criterionIndex,
  criteriaCount,
  options,
  best,
  onSetValue,
  onUpdate,
  onMove,
  onRequestRemove,
}: CriteriaRowProps) {
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => setMenuAnchor(null), []);

  const openMenu = () => {
    const button = menuButtonRef.current;
    if (!button) return;
    const rect = button.getBoundingClientRect();
    setMenuAnchor({ top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right });
  };

  const items: MenuItemDef[] = [
    ...(criterion.type === 'number'
      ? [
          {
            label: criterion.higherIsBetter ? 'Lower is better' : 'Higher is better',
            icon: criterion.higherIsBetter ? (
              <TrendingDown size={16} aria-hidden="true" />
            ) : (
              <TrendingUp size={16} aria-hidden="true" />
            ),
            onClick: () => onUpdate({ higherIsBetter: !criterion.higherIsBetter }),
          },
          {
            label: 'Move up',
            icon: <ArrowUp size={16} aria-hidden="true" />,
            onClick: () => onMove(-1),
            disabled: criterionIndex === 0,
            separatorBefore: true,
          },
        ]
      : [
          {
            label: 'Move up',
            icon: <ArrowUp size={16} aria-hidden="true" />,
            onClick: () => onMove(-1),
            disabled: criterionIndex === 0,
          },
        ]),
    {
      label: 'Move down',
      icon: <ArrowDown size={16} aria-hidden="true" />,
      onClick: () => onMove(1),
      disabled: criterionIndex === criteriaCount - 1,
    },
    {
      label: 'Remove characteristic',
      icon: <Trash2 size={16} aria-hidden="true" />,
      onClick: onRequestRemove,
      tone: 'danger',
      separatorBefore: true,
    },
  ];

  const isAlt = (criterionIndex + 1) % 2 === 1;

  return (
    <div className={`board-row criteria-row${isAlt ? ' is-alt' : ''}`} role="row">
      <div className="label-cell criterion-label" role="rowheader">
        <div className="criterion-top">
          <span className="type-pill">
            <TypeIcon type={criterion.type} />
            {CRITERION_TYPE_LABEL[criterion.type]}
          </span>
          <button
            ref={menuButtonRef}
            type="button"
            className="icon-btn label-menu-btn"
            aria-label={`Actions for ${criterion.name.trim() || 'characteristic'}`}
            aria-haspopup="menu"
            onClick={openMenu}
          >
            <MoreHorizontal size={17} aria-hidden="true" />
          </button>
        </div>

        <AutoTextarea
          className="criterion-name"
          value={criterion.name}
          placeholder="Characteristic name"
          aria-label="Characteristic name"
          maxLength={64}
          onChange={(event) => onUpdate({ name: event.target.value })}
        />

        {criterion.type === 'number' && (
          <label className="criterion-unit">
            <span>Unit</span>
            <input
              value={criterion.unit}
              placeholder="optional"
              aria-label={`Unit for ${criterion.name.trim() || 'characteristic'}`}
              maxLength={14}
              onChange={(event) => onUpdate({ unit: event.target.value })}
            />
          </label>
        )}
      </div>

      {options.map((option, optionIndex) => {
        const raw = option.values[criterion.id];
        const optionLabel = option.name.trim() || `option ${optionIndex + 1}`;
        const fieldLabel = `${criterion.name.trim() || 'Characteristic'} for ${optionLabel}`;
        const isBest = isBestCell(criterion, raw, best);

        if (criterion.type === 'text') {
          const text =
            typeof raw === 'string'
              ? raw
              : raw === null || raw === undefined || typeof raw === 'boolean'
                ? ''
                : String(raw);
          return (
            <div key={option.id} className="value-cell value-cell-text" role="cell">
              <AutoTextarea
                className="cell-textarea"
                value={text}
                placeholder="Add a note…"
                aria-label={fieldLabel}
                maxLength={500}
                onChange={(event) => onSetValue(option.id, event.target.value)}
              />
            </div>
          );
        }

        if (criterion.type === 'number') {
          const text =
            typeof raw === 'string' ? raw : typeof raw === 'number' && Number.isFinite(raw) ? String(raw) : '';
          return (
            <div key={option.id} className={`value-cell value-cell-number${isBest ? ' is-best' : ''}`} role="cell">
              <div className="number-line">
                <input
                  className="number-input"
                  value={text}
                  placeholder="—"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  aria-label={fieldLabel}
                  style={{ width: `calc(${Math.max(text.length, 1.6)}ch + 4px)` }}
                  onChange={(event) => {
                    const next = event.target.value.replace(/[^0-9.,\-\s]/g, '').slice(0, 16);
                    onSetValue(option.id, next === '' ? null : next);
                  }}
                />
                {criterion.unit.trim() && <span className="number-unit">{criterion.unit.trim()}</span>}
                {isBest && <BestBadge />}
              </div>
            </div>
          );
        }

        if (criterion.type === 'rating') {
          const numeric = parseNumericValue(raw, 1);
          const rating = numeric === null ? 0 : Math.max(0, Math.min(5, Math.round(numeric)));
          return (
            <div key={option.id} className={`value-cell value-cell-rating${isBest ? ' is-best' : ''}`} role="cell">
              <div className="rating-line">
                <StarRating value={rating} label={fieldLabel} onChange={(next) => onSetValue(option.id, next === 0 ? null : next)} />
                {rating > 0 ? (
                  <span className="rating-score">{rating}/5</span>
                ) : (
                  <span className="rating-score is-muted">Not rated</span>
                )}
                {isBest && <BestBadge />}
              </div>
            </div>
          );
        }

        const bool = raw === true ? true : raw === false ? false : null;
        return (
          <div key={option.id} className="value-cell value-cell-boolean" role="cell">
            <div className="bool-group" role="group" aria-label={fieldLabel}>
              <button
                type="button"
                className={`bool-btn bool-yes${bool === true ? ' is-active' : ''}`}
                aria-pressed={bool === true}
                onClick={() => onSetValue(option.id, bool === true ? null : true)}
                title={bool === true ? 'Click again to clear' : 'Yes'}
              >
                <Check size={13} strokeWidth={2.8} aria-hidden="true" />
                Yes
              </button>
              <button
                type="button"
                className={`bool-btn bool-no${bool === false ? ' is-active' : ''}`}
                aria-pressed={bool === false}
                onClick={() => onSetValue(option.id, bool === false ? null : false)}
                title={bool === false ? 'Click again to clear' : 'No'}
              >
                <X size={13} strokeWidth={2.6} aria-hidden="true" />
                No
              </button>
            </div>
          </div>
        );
      })}

      {menuAnchor && <FloatingMenu anchor={menuAnchor} items={items} onClose={closeMenu} label="Characteristic actions" />}
    </div>
  );
}
