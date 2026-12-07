'use client';

import { FILTER_OPTIONS, FilterId } from '../data/templates';

interface FilterBarProps {
  value: FilterId;
  onChange: (filter: FilterId) => void;
  disabled?: boolean;
}

export function FilterBar({ value, onChange, disabled = false }: FilterBarProps) {
  return (
    <div className="filter-bar" role="group" aria-label="Pilih filter kamera">
      <span className="filter-bar__label">Filter:</span>
      <div className="filter-bar__chips">
        {FILTER_OPTIONS.map((opt) => {
          const isSelected = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              className={`chip-btn ${isSelected ? 'chip-btn--active' : ''}`}
              onClick={() => onChange(opt.id)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
