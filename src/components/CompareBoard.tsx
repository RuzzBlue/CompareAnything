import type { CSSProperties } from 'react';
import { FileText, LayoutGrid, Plus } from 'lucide-react';
import { OptionHeader } from './OptionHeader';
import { CriteriaRow } from './CriteriaRow';
import { AddCriterionBar } from './AddCriterionBar';
import { AutoTextarea } from './AutoTextarea';
import { accentForIndex } from '../constants';
import type { ComparisonDoc, Criterion, CriterionType, CriterionValue, OptionItem } from '../types';
import { computeBestValue } from '../lib/format';

interface CompareBoardProps {
  doc: ComparisonDoc;
  onUpdateOption: (id: string, patch: Partial<OptionItem>) => void;
  onRequestRemoveOption: (id: string) => void;
  onMoveOption: (id: string, direction: -1 | 1) => void;
  onSetValue: (optionId: string, criterionId: string, value: CriterionValue) => void;
  onUpdateCriterion: (id: string, patch: Partial<Criterion>) => void;
  onRequestRemoveCriterion: (id: string) => void;
  onMoveCriterion: (id: string, direction: -1 | 1) => void;
  onAddCriterion: (name: string, type: CriterionType) => void;
  onAddOption: () => void;
}

export function CompareBoard({
  doc,
  onUpdateOption,
  onRequestRemoveOption,
  onMoveOption,
  onSetValue,
  onUpdateCriterion,
  onRequestRemoveCriterion,
  onMoveCriterion,
  onAddCriterion,
  onAddOption,
}: CompareBoardProps) {
  const { options, criteria } = doc;

  const innerStyle = {
    '--cols': Math.max(options.length, 1),
  } as CSSProperties;

  return (
    <section className="board-section" aria-label="Comparison board">
      <div className="board-topline">
        <div className="board-topline-left">
          <span className="board-label">
            <LayoutGrid size={15} aria-hidden="true" />
            Comparison board
          </span>
          <span className="board-hint">Click any field to edit. Changes save as you type.</span>
        </div>
        <button type="button" className="btn btn-add-option" onClick={onAddOption}>
          <Plus size={16} aria-hidden="true" />
          Add option
        </button>
      </div>

      <div className="board-shell">
        <div className="board-scroll" role="table" aria-label={`${doc.title.trim() || 'Untitled'} comparison table`}>
          <div className="board-inner" style={innerStyle}>
            <div className="board-row board-head" role="row">
              <div className="label-cell corner-cell" role="columnheader">
                <div className="corner-seal" aria-hidden="true">
                  VS
                </div>
                <div className="corner-foot">
                  <span className="corner-eyebrow">Compare</span>
                  <p className="corner-title">
                    What matters
                    <br />
                    <em>most.</em>
                  </p>
                </div>
              </div>

              {options.map((option, index) => {
                const accent = accentForIndex(index);
                return (
                  <OptionHeader
                    key={option.id}
                    option={option}
                    index={index}
                    accentColor={accent.color}
                    accentSoft={accent.soft}
                    canMoveLeft={index > 0}
                    canMoveRight={index < options.length - 1}
                    onUpdate={(patch) => onUpdateOption(option.id, patch)}
                    onMove={(direction) => onMoveOption(option.id, direction)}
                    onRequestRemove={() => onRequestRemoveOption(option.id)}
                  />
                );
              })}
            </div>

            <div className="board-row description-row" role="row">
              <div className="label-cell static-label" role="rowheader">
                <div className="criterion-top">
                  <span className="type-pill">
                    <FileText size={12} aria-hidden="true" />
                    Overview
                  </span>
                </div>
                <div className="criterion-name static-name">Description</div>
              </div>

              {options.map((option, index) => (
                <div key={option.id} className="value-cell value-cell-text value-description" role="cell">
                  <AutoTextarea
                    className="cell-textarea description-textarea"
                    value={option.description}
                    placeholder="Describe this option — what it is, who it's for, what's included…"
                    aria-label={`Description for ${option.name.trim() || `option ${index + 1}`}`}
                    maxLength={900}
                    onChange={(event) => onUpdateOption(option.id, { description: event.target.value })}
                  />
                </div>
              ))}
            </div>

            {criteria.map((criterion, index) => (
              <CriteriaRow
                key={criterion.id}
                criterion={criterion}
                criterionIndex={index}
                criteriaCount={criteria.length}
                options={options}
                best={computeBestValue(criterion, options)}
                onSetValue={(optionId, value) => onSetValue(optionId, criterion.id, value)}
                onUpdate={(patch) => onUpdateCriterion(criterion.id, patch)}
                onMove={(direction) => onMoveCriterion(criterion.id, direction)}
                onRequestRemove={() => onRequestRemoveCriterion(criterion.id)}
              />
            ))}
          </div>
        </div>

        <AddCriterionBar onAdd={onAddCriterion} />
      </div>
    </section>
  );
}
