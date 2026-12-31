import { useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange: (value: number) => void;
  label?: string;
}

export function StarRating({ value, onChange, label = 'Rating out of 5' }: StarRatingProps) {
  const [preview, setPreview] = useState(0);
  const shown = preview || value;

  return (
    <div
      className="star-rating"
      role="group"
      aria-label={label}
      onMouseLeave={() => setPreview(0)}
      title="Click the same star again to clear"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`star-btn${star <= shown ? ' is-filled' : ''}`}
          aria-label={`${star} star${star === 1 ? '' : 's'}`}
          aria-pressed={value === star}
          onMouseEnter={() => setPreview(star)}
          onFocus={() => setPreview(star)}
          onBlur={() => setPreview(0)}
          onClick={() => onChange(value === star ? 0 : star)}
        >
          <Star size={19} strokeWidth={1.9} fill={star <= shown ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
