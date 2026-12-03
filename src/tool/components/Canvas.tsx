'use client';

import React from 'react';
import { hexToRgba, shapePath } from '../geometry';
import { LIMITS, SHAPE_LABELS, SHAPE_TYPES, type ShapeType, type ToolState } from '../types';

interface CanvasProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
  /** True when the user removed the shape; the empty state is shown. */
  isEmpty?: boolean;
}

/**
 * Full-space, responsive preview canvas.
 *
 * The SVG shape is rendered into a square that grows with the available
 * viewport (capped at the configured size), so the canvas uses the available
 * space instead of a fixed narrow column.
 */
export const Canvas: React.FC<CanvasProps> = ({ state, onChange, isEmpty = false }) => {
  const update = (patch: Partial<ToolState>) => onChange({ ...state, ...patch });

  const fillColor = hexToRgba(state.fillColor, state.fillOpacity);
  const hasStroke = state.strokeWidth > 0;

  return (
    <div
      className="flex h-full min-h-0 w-full flex-col items-center justify-center gap-6 overflow-auto p-4 sm:p-6"
      data-testid="shape-canvas"
    >
      <div
        className="flex w-full flex-1 flex-col items-center justify-center gap-6"
        data-testid="canvas-stage"
      >
        {isEmpty ? (
          <div
            className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-gray-300 px-8 py-16 text-center dark:border-gray-600"
            role="status"
            data-testid="canvas-empty"
          >
            <span className="text-3xl" aria-hidden="true">
              ⬢
            </span>
            <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
              No shape generated yet
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Pick a shape in the toolbar or press C, S, T, N, X or V
            </span>
          </div>
        ) : (
          <svg
            width={state.size}
            height={state.size}
            viewBox={`0 0 ${state.size} ${state.size}`}
            role="img"
            aria-label={`${SHAPE_LABELS[state.shape]} shape preview`}
            data-testid="shape-preview"
            className="max-h-[70vh] max-w-full"
            style={{ width: 'auto', height: 'auto' }}
          >
            <path
              d={shapePath(state)}
              fill={fillColor}
              stroke={hasStroke ? state.strokeColor : 'none'}
              strokeWidth={hasStroke ? state.strokeWidth : 0}
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>

      <div className="w-full" role="group" aria-label="Shape controls" data-testid="shape-controls">
        <div
          className="mb-4 flex flex-wrap justify-center gap-2"
          role="tablist"
          aria-label="Shape type"
          data-testid="shape-tabs"
        >
          {SHAPE_TYPES.map((shape: ShapeType) => (
            <button
              key={shape}
              type="button"
              role="tab"
              aria-selected={state.shape === shape}
              data-testid={`shape-tab-${shape}`}
              onClick={() => update({ shape })}
              className={`min-h-[44px] rounded-lg border px-4 py-2 text-sm font-medium ${
                state.shape === shape
                  ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-900/40 dark:text-teal-100'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800'
              }`}
            >
              {SHAPE_LABELS[shape]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
            Size — {state.size}px
            <input
              type="range"
              min={LIMITS.size.min}
              max={LIMITS.size.max}
              step={8}
              value={state.size}
              onChange={(e) => update({ size: Number(e.target.value) })}
              data-testid="input-size"
              aria-label="Size in pixels"
              className="mt-2 h-11 w-full cursor-pointer"
            />
          </label>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
            Stroke width — {state.strokeWidth}px
            <input
              type="range"
              min={LIMITS.strokeWidth.min}
              max={LIMITS.strokeWidth.max}
              step={1}
              value={state.strokeWidth}
              onChange={(e) => update({ strokeWidth: Number(e.target.value) })}
              data-testid="input-stroke"
              aria-label="Stroke width in pixels"
              className="mt-2 h-11 w-full cursor-pointer"
            />
          </label>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
            Fill opacity — {Math.round(state.fillOpacity * 100)}%
            <input
              type="range"
              min={LIMITS.fillOpacity.min}
              max={LIMITS.fillOpacity.max}
              step={0.05}
              value={state.fillOpacity}
              onChange={(e) => update({ fillOpacity: Number(e.target.value) })}
              data-testid="input-opacity"
              aria-label="Fill opacity"
              className="mt-2 h-11 w-full cursor-pointer"
            />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
              Fill color
              <input
                type="color"
                value={state.fillColor}
                onChange={(e) => update({ fillColor: e.target.value })}
                data-testid="input-fill-color"
                aria-label="Fill color"
                className="mt-2 h-11 w-full cursor-pointer rounded-md border border-gray-300 bg-white p-1 dark:border-gray-700 dark:bg-gray-800"
              />
            </label>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
              Stroke color
              <input
                type="color"
                value={state.strokeColor}
                onChange={(e) => update({ strokeColor: e.target.value })}
                data-testid="input-stroke-color"
                aria-label="Stroke color"
                className="mt-2 h-11 w-full cursor-pointer rounded-md border border-gray-300 bg-white p-1 dark:border-gray-700 dark:bg-gray-800"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
