import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Check, ChevronDown, Hash, Plus, Sparkles, Star, Type } from 'lucide-react';
import type { CriterionType } from '../types';

interface AddCriterionBarProps {
  onAdd: (name: string, type: CriterionType) => void;
}

const TYPE_OPTIONS: { value: CriterionType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'rating', label: 'Rating (1–5)' },
  { value: 'boolean', label: 'Yes / No' },
];

function TypeIcon({ type }: { type: CriterionType }) {
  if (type === 'number') return <Hash size={14} strokeWidth={2.4} aria-hidden="true" />;
  if (type === 'rating') return <Star size={14} strokeWidth={2.2} aria-hidden="true" />;
  if (type === 'boolean') return <Check size={15} strokeWidth={2.8} aria-hidden="true" />;
  return <Type size={15} strokeWidth={2.2} aria-hidden="true" />;
}

export function AddCriterionBar({ onAdd }: AddCriterionBarProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<CriterionType>('text');
  const [invalid, setInvalid] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!invalid) return;
    const timer = window.setTimeout(() => setInvalid(false), 2200);
    return () => window.clearTimeout(timer);
  }, [invalid]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setInvalid(false);
      window.requestAnimationFrame(() => setInvalid(true));
      inputRef.current?.focus();
      return;
    }
    onAdd(trimmed, type);
    setName('');
    inputRef.current?.focus();
  };

  return (
    <form className="add-criterion-bar" onSubmit={handleSubmit} aria-label="Add a characteristic">
      <div className="add-criterion-title">
        <span className="add-title-icon">
          <Sparkles size={15} aria-hidden="true" />
        </span>
        <span>Add characteristic</span>
      </div>

      <div className="add-fields">
        <div className="add-name-wrap">
          <input
            ref={inputRef}
            className={`add-name-input${invalid ? ' is-invalid' : ''}`}
            value={name}
            placeholder="e.g. Onboarding time, Integrations, SOC 2…"
            aria-label="Characteristic name"
            aria-invalid={invalid}
            maxLength={64}
            onChange={(event) => {
              setName(event.target.value);
              if (invalid) setInvalid(false);
            }}
          />
          {invalid && (
            <span className="add-hint-bubble" role="alert">
              Give it a name first
            </span>
          )}
        </div>

        <div className="type-select-wrap">
          <span className="type-select-icon">
            <TypeIcon type={type} />
          </span>
          <select
            className="add-type-select"
            value={type}
            aria-label="Characteristic type"
            onChange={(event) => setType(event.target.value as CriterionType)}
          >
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="type-select-chevron" aria-hidden="true" />
        </div>

        <button type="submit" className="btn btn-dark add-submit">
          <Plus size={16} aria-hidden="true" />
          Add
        </button>
      </div>
    </form>
  );
}
