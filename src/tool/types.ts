export type ShapeType = 'circle' | 'square' | 'triangle' | 'pentagon' | 'hexagon' | 'star';

export const SHAPE_TYPES: readonly ShapeType[] = [
  'circle',
  'square',
  'triangle',
  'pentagon',
  'hexagon',
  'star',
];

export const SHAPE_LABELS: Record<ShapeType, string> = {
  circle: 'Circle',
  square: 'Square',
  triangle: 'Triangle',
  pentagon: 'Pentagon',
  hexagon: 'Hexagon',
  star: 'Star',
};

export interface ToolState {
  /** Currently generated shape. */
  shape: ShapeType;
  /** Canvas edge length in px. */
  size: number;
  /** Stroke width in px (0 disables the outline). */
  strokeWidth: number;
  /** Fill opacity 0–1. */
  fillOpacity: number;
  /** Fill color as #rrggbb. */
  fillColor: string;
  /** Stroke color as #rrggbb. */
  strokeColor: string;
  /** True when the user removed the shape from the canvas. */
  isEmpty: boolean;
}

export const DEFAULT_STATE: ToolState = {
  shape: 'circle',
  size: 320,
  strokeWidth: 4,
  fillOpacity: 0.85,
  fillColor: '#10b981',
  strokeColor: '#047857',
  isEmpty: false,
};

export const LIMITS = {
  size: { min: 48, max: 800 },
  strokeWidth: { min: 0, max: 40 },
  fillOpacity: { min: 0, max: 1 },
} as const;

/** True when `value` is one of the supported shape types. */
export function isShapeType(value: unknown): value is ShapeType {
  return typeof value === 'string' && (SHAPE_TYPES as readonly string[]).includes(value);
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

/** True for a 6-digit hex color such as #10b981. */
export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_RE.test(value);
}

/** Clamp a finite number into [min, max]; falls back to `fallback` otherwise. */
export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (value === null || value === undefined) return fallback;
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/**
 * Clamp an arbitrary value into a valid ToolState.
 *
 * Every numeric field is clamped into its safe range and every color is
 * repaired to a valid hex string, so callers can never produce a broken
 * shape. This is the single place where error prevention lives.
 */
export function clampState(value: Partial<ToolState> | null | undefined): ToolState {
  const v = value ?? {};
  return {
    shape: isShapeType(v.shape) ? v.shape : DEFAULT_STATE.shape,
    size: clampNumber(v.size, LIMITS.size.min, LIMITS.size.max, DEFAULT_STATE.size),
    strokeWidth: clampNumber(
      v.strokeWidth,
      LIMITS.strokeWidth.min,
      LIMITS.strokeWidth.max,
      DEFAULT_STATE.strokeWidth
    ),
    fillOpacity: clampNumber(
      v.fillOpacity,
      LIMITS.fillOpacity.min,
      LIMITS.fillOpacity.max,
      DEFAULT_STATE.fillOpacity
    ),
    fillColor: isHexColor(v.fillColor) ? v.fillColor : DEFAULT_STATE.fillColor,
    strokeColor: isHexColor(v.strokeColor) ? v.strokeColor : DEFAULT_STATE.strokeColor,
    isEmpty: typeof v.isEmpty === 'boolean' ? v.isEmpty : DEFAULT_STATE.isEmpty,
  };
}

/** Short one-line summary used by the status bar and copy actions. */
export function summaryText(state: ToolState): string {
  if (state.isEmpty) return 'No shape — pick one in the toolbar';
  return `${SHAPE_LABELS[state.shape]} · ${state.size}px · stroke ${state.strokeWidth}px`;
}
