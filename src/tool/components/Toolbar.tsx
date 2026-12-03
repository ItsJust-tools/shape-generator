'use client';

import React from 'react';
import { SHAPE_LABELS, SHAPE_TYPES, type ShapeType, type ToolState } from '../types';

interface ToolbarProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
  onRandomize: () => void;
  onClear: () => void;
  onCopy: () => void;
  onRemove: () => void;
  isEmpty: boolean;
}

const btn =
  'min-h-[44px] rounded-lg border px-3 py-2 text-xs font-medium border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800';

export const Toolbar: React.FC<ToolbarProps> = ({
  state,
  onChange,
  onRandomize,
  onClear,
  onCopy,
  onRemove,
  isEmpty,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Generate shape">
        {SHAPE_TYPES.map((shape: ShapeType) => (
          <button
            key={shape}
            type="button"
            onClick={() => onChange({ ...state, shape })}
            data-testid={`toolbar-shape-${shape}`}
            aria-label={`Generate ${SHAPE_LABELS[shape].toLowerCase()}`}
            title={`Generate ${SHAPE_LABELS[shape].toLowerCase()}`}
            className={btn}
          >
            {SHAPE_LABELS[shape]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={onRandomize}
          data-testid="btn-randomize"
          aria-label="Randomize shape"
          title="Randomize (R)"
          className={btn}
        >
          Random
        </button>
        <button
          type="button"
          onClick={onCopy}
          data-testid="btn-copy-svg"
          aria-label="Copy SVG markup to clipboard"
          title="Copy SVG to clipboard"
          className={`${btn} border-teal-700 bg-teal-700 text-white hover:bg-teal-800 dark:border-teal-600 dark:bg-teal-700 dark:hover:bg-teal-600`}
        >
          Copy SVG
        </button>
        <button
          type="button"
          onClick={onRemove}
          disabled={isEmpty}
          data-testid="btn-remove"
          aria-label="Remove shape"
          title="Remove shape (Delete)"
          className={`${btn} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          Remove
        </button>
        <button
          type="button"
          onClick={onClear}
          data-testid="btn-reset"
          aria-label="Reset to defaults"
          title="Reset to defaults"
          className={btn}
        >
          Reset
        </button>
      </div>
    </div>
  );
};
