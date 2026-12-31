import { AutoTextarea } from './AutoTextarea';
import type { ComparisonDoc } from '../types';
import { formatLongDate, getPriceSummary, padTwo } from '../lib/format';

interface IntroProps {
  doc: ComparisonDoc;
  onPatch: (patch: Partial<ComparisonDoc>) => void;
}

export function Intro({ doc, onPatch }: IntroProps) {
  const price = getPriceSummary(doc.options);

  return (
    <section className="intro" aria-label="Comparison details">
      <div className="intro-copy">
        <p className="eyebrow">
          <span className="eyebrow-line" aria-hidden="true" />
          Side-by-side decision
        </p>

        <AutoTextarea
          className="doc-title"
          value={doc.title}
          placeholder="Name your comparison"
          aria-label="Comparison title"
          maxLength={90}
          onChange={(event) => onPatch({ title: event.target.value })}
        />

        <AutoTextarea
          className="doc-subtitle"
          value={doc.subtitle}
          placeholder="Add a sentence about what you're deciding and why it matters…"
          aria-label="Comparison summary"
          maxLength={260}
          onChange={(event) => onPatch({ subtitle: event.target.value })}
        />

        <div className="intro-meta">
          <label className="meta-field">
            <span className="meta-label">Prepared for</span>
            <input
              className="meta-input"
              value={doc.company}
              placeholder="Company name"
              aria-label="Company or team name"
              maxLength={60}
              onChange={(event) => onPatch({ company: event.target.value })}
            />
          </label>
          <span className="meta-dot" aria-hidden="true" />
          <span className="meta-date">{formatLongDate()}</span>
        </div>
      </div>

      <aside className="intro-stats" aria-label="At a glance">
        <div className="stat">
          <span className="stat-value">{padTwo(doc.options.length)}</span>
          <span className="stat-label">Options</span>
        </div>
        <div className="stat">
          <span className="stat-value">{padTwo(doc.criteria.length)}</span>
          <span className="stat-label">Characteristics</span>
        </div>
        <div className="stat stat-price" title={price.note}>
          <span className={`stat-value${price.value.length > 4 ? ' is-text' : ''}`}>{price.value}</span>
          <span className="stat-label">{price.label}</span>
        </div>
      </aside>
    </section>
  );
}
