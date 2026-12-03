import type { Tool, DeserializeResult } from '@itsjust/core';
import toolConfig from './tool.config';
import {
  DEFAULT_STATE,
  LIMITS,
  SHAPE_TYPES,
  clampState,
  isShapeType,
  isHexColor,
  summaryText,
  type ToolState,
} from './types';
import { shapeArea } from './geometry';

/** Serialize tool state into a compact JSON string for share/import. */
export function serializeState(state: ToolState): string {
  return JSON.stringify(state);
}

/** Validate and recover tool state from an arbitrary payload. */
export function deserializeState(data: unknown): DeserializeResult<ToolState> {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return {
      success: false,
      error: 'Invalid data format: expected shape generator state object',
    };
  }
  return { success: true, data: clampState(data as Partial<ToolState>) };
}

/** True when a serialized string round-trips back to the same state. */
export function roundTrips(state: ToolState): boolean {
  try {
    const restored = deserializeState(JSON.parse(serializeState(state)));
    return restored.success && JSON.stringify(restored.data) === JSON.stringify(state);
  } catch {
    return false;
  }
}

export { summaryText };
export { SHAPE_TYPES };

// ─── Keyboard shortcuts ──────────────────────────────────────────────────────
// The pure decision function. Every key advertised in the Sidebar/shortcuts
// dialog is handled here; the React component (tool-client.tsx) is a thin
// adapter that wires a real keydown listener to this function.

export type ShortcutAction =
  | { type: 'shape'; shape: ToolState['shape'] }
  | { type: 'strokeWidth'; delta: number }
  | { type: 'fillOpacity'; delta: number }
  | { type: 'randomize' }
  | { type: 'remove' };

/**
 * Map a keyboard event to a shortcut action, or null when the key should be
 * ignored (modifier combos, typing context, unbound keys).
 */
export function shortcutAction(
  event: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>
): ShortcutAction | null {
  if (event.metaKey || event.ctrlKey || event.altKey) return null;
  switch (event.key) {
    case 'c':
    case 'C':
      return { type: 'shape', shape: 'circle' };
    case 's':
    case 'S':
      return { type: 'shape', shape: 'square' };
    case 't':
    case 'T':
      return { type: 'shape', shape: 'triangle' };
    case 'n':
    case 'N':
      return { type: 'shape', shape: 'star' };
    case 'x':
    case 'X':
      return { type: 'shape', shape: 'hexagon' };
    case 'v':
    case 'V':
      return { type: 'shape', shape: 'pentagon' };
    case '[':
      return { type: 'strokeWidth', delta: -1 };
    case ']':
      return { type: 'strokeWidth', delta: 1 };
    case ',':
      return { type: 'fillOpacity', delta: -0.05 };
    case '.':
      return { type: 'fillOpacity', delta: 0.05 };
    case 'r':
    case 'R':
      return { type: 'randomize' };
    case 'Delete':
    case 'Backspace':
      return { type: 'remove' };
    default:
      return null;
  }
}

const RAMP = [0, 32, 64, 96, 128, 160, 192, 224, 255];

function randomHex(): string {
  const channel = () =>
    (RAMP[Math.floor(Math.random() * RAMP.length)] ?? 0).toString(16).padStart(2, '0');
  return `#${channel()}${channel()}${channel()}`;
}

/** Produce a fresh random state (shape, size, colors, stroke, opacity). */
export function randomState(): ToolState {
  return clampState({
    shape: SHAPE_TYPES[Math.floor(Math.random() * SHAPE_TYPES.length)],
    size: Math.round(LIMITS.size.min + Math.random() * (LIMITS.size.max - LIMITS.size.min)),
    strokeWidth: Math.round(Math.random() * LIMITS.strokeWidth.max),
    fillOpacity: Math.round((0.4 + Math.random() * 0.6) * 20) / 20,
    fillColor: randomHex(),
    strokeColor: randomHex(),
  });
}

/** Apply a shortcut action to a state, returning the next state. */
export function applyShortcut(state: ToolState, action: ShortcutAction): ToolState {
  const current = clampState(state);
  switch (action.type) {
    case 'shape':
      return { ...current, shape: action.shape, isEmpty: false };
    case 'strokeWidth':
      return {
        ...current,
        strokeWidth: clampState({
          strokeWidth: current.strokeWidth + action.delta,
        }).strokeWidth,
      };
    case 'fillOpacity':
      return {
        ...current,
        fillOpacity: clampState({
          fillOpacity: current.fillOpacity + action.delta,
        }).fillOpacity,
      };
    case 'randomize':
      return { ...randomState(), isEmpty: false };
    case 'remove':
      return { ...current, isEmpty: true };
  }
}

export const shapeGeneratorTool: Tool<ToolState> = {
  id: toolConfig.id,
  name: toolConfig.name,
  version: toolConfig.version,
  config: toolConfig,
  initialState: { ...DEFAULT_STATE },
  serialize: serializeState,
  deserialize: deserializeState,
  exporters: [
    { format: 'png', loader: () => import('./exporters/png') },
    { format: 'jpeg', loader: () => import('./exporters/jpeg') },
    { format: 'webp', loader: () => import('./exporters/webp') },
    { format: 'pdf', loader: () => import('./exporters/pdf') },
  ],
};

export { shapeArea };
export { isShapeType, isHexColor };
