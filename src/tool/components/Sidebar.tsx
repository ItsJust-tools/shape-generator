'use client';

import React from 'react';
import { renderSvg, shapeArea } from '../geometry';
import { SHAPE_LABELS, type ToolState } from '../types';

interface SidebarProps {
  state: ToolState;
  isEmpty: boolean;
  onCopySvg: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ state, isEmpty, onCopySvg }) => {
  const svg = renderSvg(state);
  const area = isEmpty ? 0 : shapeArea(state);

  return (
    <div className="h-full space-y-6 overflow-y-auto p-4 text-sm" data-testid="shape-sidebar">
      <section aria-labelledby="sidebar-current">
        <h3
          id="sidebar-current"
          className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
        >
          Current shape
        </h3>
        <dl className="space-y-1 text-xs" data-testid="sidebar-summary">
          <div className="flex justify-between gap-2">
            <dt className="text-gray-500 dark:text-gray-400">Type</dt>
            <dd className="font-medium text-gray-800 dark:text-gray-200">
              {isEmpty ? '—' : SHAPE_LABELS[state.shape]}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-gray-500 dark:text-gray-400">Size</dt>
            <dd className="font-medium text-gray-800 dark:text-gray-200">
              {state.size} × {state.size} px
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-gray-500 dark:text-gray-400">Stroke</dt>
            <dd className="font-medium text-gray-800 dark:text-gray-200">
              {state.strokeWidth > 0 ? `${state.strokeWidth}px` : 'none'}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-gray-500 dark:text-gray-400">Fill</dt>
            <dd className="font-medium text-gray-800 dark:text-gray-200">
              {state.fillColor} @ {Math.round(state.fillOpacity * 100)}%
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-gray-500 dark:text-gray-400">Area</dt>
            <dd className="font-medium text-gray-800 dark:text-gray-200" data-testid="sidebar-area">
              {isEmpty ? '—' : `${Math.round(area).toLocaleString()} px²`}
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="sidebar-export">
        <h3
          id="sidebar-export"
          className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
        >
          Export & share
        </h3>
        <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
          <li>Use the Export menu in the header for PNG, JPEG, WebP, PDF or JSON.</li>
          <li>Use Share to get a URL that restores this exact shape.</li>
          <li>
            Import a previously shared <code>.itsjust.json</code> file any time.
          </li>
        </ul>
        <button
          type="button"
          onClick={onCopySvg}
          data-testid="sidebar-copy-svg"
          className="mt-3 min-h-[44px] w-full rounded-lg border border-teal-700 bg-teal-700 px-3 py-2 text-xs font-medium text-white hover:bg-teal-800 dark:border-teal-600 dark:bg-teal-700 dark:hover:bg-teal-600"
        >
          Copy SVG markup
        </button>
      </section>

      <section aria-labelledby="sidebar-shortcuts">
        <h3
          id="sidebar-shortcuts"
          className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
        >
          Keyboard shortcuts
        </h3>
        <ul
          className="space-y-1 text-xs text-gray-600 dark:text-gray-300"
          data-testid="sidebar-shortcuts-list"
        >
          <li>
            <kbd>C</kbd> Circle · <kbd>S</kbd> Square · <kbd>T</kbd> Triangle
          </li>
          <li>
            <kbd>V</kbd> Pentagon · <kbd>X</kbd> Hexagon · <kbd>N</kbd> Star
          </li>
          <li>
            <kbd>[</kbd> / <kbd>]</kbd> stroke width · <kbd>,</kbd> / <kbd>.</kbd> fill opacity
          </li>
          <li>
            <kbd>R</kbd> Randomize · <kbd>Delete</kbd> remove shape
          </li>
          <li>
            <kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Ctrl</kbd>+<kbd>Y</kbd> undo / redo
          </li>
        </ul>
      </section>

      <section aria-labelledby="svg-preview">
        <h3
          id="svg-preview"
          className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
        >
          SVG source
        </h3>
        <pre
          className="max-h-48 overflow-auto rounded-lg border border-gray-200 bg-gray-50 p-2 text-[10px] leading-relaxed text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
          data-testid="svg-source"
        >
          {svg}
        </pre>
      </section>

      <p className="text-xs text-gray-500 dark:text-gray-400">
        100% client-side — shapes are generated in your browser and never uploaded.
      </p>
    </div>
  );
};
