import { describe, it, expect } from 'vitest';
import {
  DEFAULT_STATE,
  LIMITS,
  SHAPE_TYPES,
  SHAPE_LABELS,
  isShapeType,
  isHexColor,
  clampNumber,
  clampState,
  summaryText,
  type ToolState,
} from '@/tool/types';
import {
  hexToRgba,
  regularPolygonPoints,
  shapePath,
  renderSvg,
  shapeArea,
  shapeBBox,
} from '@/tool/geometry';
import {
  shapeGeneratorTool,
  serializeState,
  deserializeState,
  roundTrips,
  shortcutAction,
  applyShortcut,
  randomState,
} from '@/tool/tool-definition';

const state = (patch: Partial<ToolState> = {}): ToolState => ({ ...DEFAULT_STATE, ...patch });

describe('types: isShapeType', () => {
  it('accepts every supported shape type', () => {
    for (const shape of SHAPE_TYPES) {
      expect(isShapeType(shape)).toBe(true);
    }
  });

  it('rejects unknown shapes and non-strings', () => {
    expect(isShapeType('blob')).toBe(false);
    expect(isShapeType('')).toBe(false);
    expect(isShapeType(42)).toBe(false);
    expect(isShapeType(null)).toBe(false);
    expect(isShapeType(undefined)).toBe(false);
  });
});

describe('types: isHexColor', () => {
  it('accepts valid 6-digit hex colors', () => {
    expect(isHexColor('#10b981')).toBe(true);
    expect(isHexColor('#ABCDEF')).toBe(true);
    expect(isHexColor('#000000')).toBe(true);
  });

  it('rejects malformed colors', () => {
    expect(isHexColor('#10b98')).toBe(false);
    expect(isHexColor('#10b9812')).toBe(false);
    expect(isHexColor('10b981')).toBe(false);
    expect(isHexColor('#GGGGGG')).toBe(false);
    expect(isHexColor('red')).toBe(false);
    expect(isHexColor('')).toBe(false);
    expect(isHexColor(123)).toBe(false);
  });
});

describe('types: clampNumber', () => {
  it('clamps into range', () => {
    expect(clampNumber(10, 0, 5, 0)).toBe(5);
    expect(clampNumber(-10, 0, 5, 0)).toBe(0);
    expect(clampNumber(3, 0, 5, 0)).toBe(3);
  });

  it('falls back for non-finite input', () => {
    expect(clampNumber(NaN, 0, 5, 7)).toBe(7);
    expect(clampNumber(Infinity, 0, 5, 7)).toBe(7);
    expect(clampNumber(null, 0, 5, 7)).toBe(7);
    expect(clampNumber('abc', 0, 5, 7)).toBe(7);
    expect(clampNumber(undefined, 0, 5, 7)).toBe(7);
  });

  it('coerces numeric strings', () => {
    expect(clampNumber('2', 0, 5, 7)).toBe(2);
  });
});

describe('types: clampState', () => {
  it('returns a valid state from a valid partial', () => {
    const s = clampState({ shape: 'star', size: 64 });
    expect(s).toEqual({ ...DEFAULT_STATE, shape: 'star', size: 64 });
  });

  it('repairs invalid values to defaults', () => {
    const invalid = {
      shape: 'blob',
      size: 99999,
      strokeWidth: -5,
      fillOpacity: 2,
      fillColor: 'red',
      strokeColor: 42,
      isEmpty: 'yes',
    } as unknown as Partial<ToolState>;
    const s = clampState(invalid);
    expect(s.shape).toBe(DEFAULT_STATE.shape);
    expect(s.size).toBe(LIMITS.size.max);
    expect(s.strokeWidth).toBe(LIMITS.strokeWidth.min);
    expect(s.fillOpacity).toBe(LIMITS.fillOpacity.max);
    expect(s.fillColor).toBe(DEFAULT_STATE.fillColor);
    expect(s.strokeColor).toBe(DEFAULT_STATE.strokeColor);
    expect(s.isEmpty).toBe(false);
  });

  it('accepts valid values at the boundaries', () => {
    const s = clampState({
      shape: 'circle',
      size: LIMITS.size.min,
      strokeWidth: LIMITS.strokeWidth.max,
      fillOpacity: 0,
      fillColor: '#000000',
      strokeColor: '#ffffff',
      isEmpty: true,
    });
    expect(s.size).toBe(48);
    expect(s.strokeWidth).toBe(40);
    expect(s.fillOpacity).toBe(0);
    expect(s.fillColor).toBe('#000000');
    expect(s.strokeColor).toBe('#ffffff');
    expect(s.isEmpty).toBe(true);
  });

  it('handles null and undefined input', () => {
    expect(clampState(null)).toEqual(DEFAULT_STATE);
    expect(clampState(undefined)).toEqual(DEFAULT_STATE);
    expect(clampState({})).toEqual(DEFAULT_STATE);
  });
});

describe('types: summaryText', () => {
  it('describes the active shape', () => {
    expect(summaryText(state())).toContain(SHAPE_LABELS.circle);
    expect(summaryText(state())).toContain('320px');
    expect(summaryText(state({ shape: 'star', size: 100, strokeWidth: 2 }))).toContain('Star');
  });

  it('reflects the empty state', () => {
    expect(summaryText(state({ isEmpty: true }))).toContain('No shape');
  });
});

describe('geometry: hexToRgba', () => {
  it('converts hex to rgba with alpha', () => {
    expect(hexToRgba('#10b981', 1)).toBe('rgba(16, 185, 129, 1)');
    expect(hexToRgba('#10b981', 0.5)).toBe('rgba(16, 185, 129, 0.5)');
    expect(hexToRgba('#000000', 0)).toBe('rgba(0, 0, 0, 0)');
  });

  it('clamps alpha and repairs invalid hex', () => {
    expect(hexToRgba('#10b981', 5)).toBe('rgba(16, 185, 129, 1)');
    expect(hexToRgba('#10b981', -5)).toBe('rgba(16, 185, 129, 0)');
    expect(hexToRgba('nope', 1)).toBe('rgba(0, 0, 0, 1)');
  });
});

describe('geometry: regularPolygonPoints', () => {
  it('produces the right number of points', () => {
    expect(regularPolygonPoints(100, 3).split(' ').length).toBe(3);
    expect(regularPolygonPoints(100, 5).split(' ').length).toBe(5);
    expect(regularPolygonPoints(100, 6).split(' ').length).toBe(6);
  });

  it('keeps every point inside the canvas', () => {
    const pts = regularPolygonPoints(100, 6)
      .split(' ')
      .map((p) => p.split(',').map(Number));
    for (const [x, y] of pts) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(100);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(100);
    }
  });
});

describe('geometry: shapePath', () => {
  it('returns a closed path for every shape', () => {
    for (const shape of SHAPE_TYPES) {
      const d = shapePath(state({ shape }));
      expect(d.startsWith('M')).toBe(true);
      expect(d.endsWith('Z')).toBe(true);
      expect(d.length).toBeGreaterThan(5);
    }
  });

  it('produces identical output for identical (clamped) state', () => {
    const a = shapePath(state({ shape: 'hexagon', size: 200 }));
    const b = shapePath(state({ shape: 'hexagon', size: 200 }));
    expect(a).toBe(b);
  });

  it('changes output when the shape changes', () => {
    expect(shapePath(state({ shape: 'circle' }))).not.toBe(shapePath(state({ shape: 'square' })));
  });

  it('scales with the canvas size', () => {
    const small = shapePath(state({ size: 100 }));
    const big = shapePath(state({ size: 200 }));
    expect(small).not.toBe(big);
  });

  it('clamps out-of-range input before generating', () => {
    // size 99999 must be clamped to LIMITS.size.max, not produce absurd coords
    const d = shapePath(state({ size: 99999 }));
    const max = Number(LIMITS.size.max);
    expect(d).not.toContain(String(max + 1000));
  });
});

describe('geometry: renderSvg', () => {
  it('produces a self-contained SVG document', () => {
    const svg = renderSvg(state());
    expect(svg).toContain('<svg');
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('<path');
    expect(svg).toContain('role="img"');
    expect(svg.endsWith('</svg>')).toBe(true);
  });

  it('respects stroke width (0 = no stroke attribute)', () => {
    const withStroke = renderSvg(state({ strokeWidth: 8 }));
    expect(withStroke).toContain('stroke-width="8"');
    const noStroke = renderSvg(state({ strokeWidth: 0 }));
    expect(noStroke).not.toContain('stroke-width=');
  });

  it('encodes fill color and opacity', () => {
    const svg = renderSvg(state({ fillColor: '#ff0000', fillOpacity: 0.25 }));
    expect(svg).toContain('fill="rgba(255, 0, 0, 0.25)"');
  });

  it('sizes the viewBox to the shape size', () => {
    expect(renderSvg(state({ size: 150 }))).toContain('viewBox="0 0 150 150"');
    expect(renderSvg(state({ size: 150 }))).toContain('width="150"');
  });
});

describe('geometry: shapeArea', () => {
  it('matches analytic formulas for circle and square', () => {
    const r = 160 - 1;
    expect(shapeArea(state({ shape: 'circle', size: 320 }))).toBeCloseTo(Math.PI * r * r, 5);
    const side = 318;
    expect(shapeArea(state({ shape: 'square', size: 320 }))).toBeCloseTo(side * side, 5);
  });

  it('returns positive, finite areas for every shape', () => {
    for (const shape of SHAPE_TYPES) {
      const a = shapeArea(state({ shape, size: 200 }));
      expect(a).toBeGreaterThan(0);
      expect(Number.isFinite(a)).toBe(true);
    }
  });

  it('is monotonic in size', () => {
    for (const shape of SHAPE_TYPES) {
      const small = shapeArea(state({ shape, size: 100 }));
      const big = shapeArea(state({ shape, size: 200 }));
      expect(big).toBeGreaterThan(small);
    }
  });

  it('scales quadratically (double size → ~4x area)', () => {
    for (const shape of SHAPE_TYPES) {
      const a = shapeArea(state({ shape, size: 100 }));
      const b = shapeArea(state({ shape, size: 200 }));
      expect(b / a).toBeGreaterThan(3.8);
      expect(b / a).toBeLessThan(4.2);
    }
  });

  it('orders shapes by area: square > circle > hexagon > pentagon > star > triangle', () => {
    const areas = SHAPE_TYPES.map((s) => ({ s, a: shapeArea(state({ shape: s, size: 200 })) }));
    const by = Object.fromEntries(areas.map((x) => [x.s, x.a]));
    expect(by.square ?? 0).toBeGreaterThan(by.circle ?? 0);
    expect(by.circle ?? 0).toBeGreaterThan(by.hexagon ?? 0);
    expect(by.hexagon ?? 0).toBeGreaterThan(by.pentagon ?? 0);
    expect(by.pentagon ?? 0).toBeGreaterThan(by.star ?? 0);
    expect(by.star ?? 0).toBeGreaterThan(by.triangle ?? 0);
  });
});

describe('geometry: shapeBBox', () => {
  it('returns the full canvas box', () => {
    expect(shapeBBox(state({ size: 300 }))).toEqual({ x: 1, y: 1, width: 298, height: 298 });
  });
});

describe('serialize/deserialize (URL state) round-trip', () => {
  const full: ToolState = {
    shape: 'star',
    size: 512,
    strokeWidth: 6,
    fillOpacity: 0.5,
    fillColor: '#ff8800',
    strokeColor: '#333333',
    isEmpty: false,
  };

  it('round-trips every field', () => {
    const restored = deserializeState(JSON.parse(serializeState(full)));
    expect(restored.success).toBe(true);
    if (restored.success) expect(restored.data).toEqual(full);
  });

  it('round-trips via the Tool contract object', () => {
    const serialized = shapeGeneratorTool.serialize(full);
    const restored = shapeGeneratorTool.deserialize(JSON.parse(serialized));
    expect(restored.success).toBe(true);
    if (restored.success) expect(restored.data).toEqual(full);
  });

  it('reports roundTrips() true for valid state', () => {
    expect(roundTrips(full)).toBe(true);
    expect(roundTrips(DEFAULT_STATE)).toBe(true);
  });

  it('round-trips through lz-string URL encoding (share URL state)', async () => {
    const { compressToEncodedURIComponent, decompressFromEncodedURIComponent } =
      await import('lz-string');
    const encoded = compressToEncodedURIComponent(serializeState(full));
    // URL-safe alphabet only
    expect(encoded).toMatch(/^[A-Za-z0-9-$_]+$/);
    const decoded = decompressFromEncodedURIComponent(encoded);
    const restored = shapeGeneratorTool.deserialize(JSON.parse(decoded ?? 'null'));
    expect(restored.success).toBe(true);
    if (restored.success) expect(restored.data).toEqual(full);
  });

  it('rejects non-object payloads', () => {
    expect(deserializeState(null).success).toBe(false);
    expect(deserializeState('state').success).toBe(false);
    expect(deserializeState([1, 2, 3]).success).toBe(false);
    expect(deserializeState(42).success).toBe(false);
    expect(deserializeState(undefined).success).toBe(false);
  });

  it('repairs a broken payload instead of failing', () => {
    const restored = deserializeState({
      shape: 'warp',
      size: -1,
      strokeWidth: 999,
      fillOpacity: -3,
      fillColor: 'hsl(0,0,0)',
      isEmpty: 'maybe',
    });
    expect(restored.success).toBe(true);
    if (restored.success) {
      expect(restored.data.shape).toBe(DEFAULT_STATE.shape);
      expect(restored.data.size).toBe(LIMITS.size.min);
      expect(restored.data.strokeWidth).toBe(LIMITS.strokeWidth.max);
      expect(restored.data.fillOpacity).toBe(0);
      expect(restored.data.isEmpty).toBe(false);
    }
  });

  it('fills missing fields with defaults', () => {
    const restored = deserializeState({ shape: 'hexagon' });
    expect(restored.success).toBe(true);
    if (restored.success) {
      expect(restored.data.shape).toBe('hexagon');
      expect(restored.data.size).toBe(DEFAULT_STATE.size);
    }
  });
});

describe('keyboard shortcut mapping (shortcutAction)', () => {
  const base = { metaKey: false, ctrlKey: false, altKey: false, shiftKey: false };

  it('maps each advertised letter key to its shape', () => {
    expect(shortcutAction({ ...base, key: 'C' })).toEqual({ type: 'shape', shape: 'circle' });
    expect(shortcutAction({ ...base, key: 'c' })).toEqual({ type: 'shape', shape: 'circle' });
    expect(shortcutAction({ ...base, key: 'S' })).toEqual({ type: 'shape', shape: 'square' });
    expect(shortcutAction({ ...base, key: 't' })).toEqual({ type: 'shape', shape: 'triangle' });
    expect(shortcutAction({ ...base, key: 'V' })).toEqual({ type: 'shape', shape: 'pentagon' });
    expect(shortcutAction({ ...base, key: 'x' })).toEqual({ type: 'shape', shape: 'hexagon' });
    expect(shortcutAction({ ...base, key: 'N' })).toEqual({ type: 'shape', shape: 'star' });
  });

  it('maps stroke and opacity adjustment keys', () => {
    expect(shortcutAction({ ...base, key: '[' })).toEqual({ type: 'strokeWidth', delta: -1 });
    expect(shortcutAction({ ...base, key: ']' })).toEqual({ type: 'strokeWidth', delta: 1 });
    expect(shortcutAction({ ...base, key: ',' })).toEqual({ type: 'fillOpacity', delta: -0.05 });
    expect(shortcutAction({ ...base, key: '.' })).toEqual({ type: 'fillOpacity', delta: 0.05 });
  });

  it('maps randomize and remove keys', () => {
    expect(shortcutAction({ ...base, key: 'R' })).toEqual({ type: 'randomize' });
    expect(shortcutAction({ ...base, key: 'r' })).toEqual({ type: 'randomize' });
    expect(shortcutAction({ ...base, key: 'Delete' })).toEqual({ type: 'remove' });
    expect(shortcutAction({ ...base, key: 'Backspace' })).toEqual({ type: 'remove' });
  });

  it('ignores unbound keys', () => {
    for (const key of ['a', 'b', 'm', 'Enter', 'Escape', 'ArrowUp', ' ']) {
      expect(shortcutAction({ ...base, key })).toBeNull();
    }
  });

  it('never fires while a modifier key is held (keeps native undo/redo)', () => {
    expect(shortcutAction({ ...base, key: 'z', metaKey: true })).toBeNull();
    expect(shortcutAction({ ...base, key: 'c', ctrlKey: true })).toBeNull();
    expect(shortcutAction({ ...base, key: 'c', altKey: true })).toBeNull();
    expect(shortcutAction({ ...base, key: 'c', metaKey: true, shiftKey: true })).toBeNull();
  });
});

describe('applyShortcut (UI state transitions)', () => {
  it('switches shape and un-empties the canvas', () => {
    const next = applyShortcut(state({ isEmpty: true }), { type: 'shape', shape: 'star' });
    expect(next.shape).toBe('star');
    expect(next.isEmpty).toBe(false);
  });

  it('adjusts stroke width and clamps at the limits', () => {
    let s = state({ strokeWidth: 0 });
    s = applyShortcut(s, { type: 'strokeWidth', delta: -1 });
    expect(s.strokeWidth).toBe(0);
    s = applyShortcut(state({ strokeWidth: 40 }), { type: 'strokeWidth', delta: 1 });
    expect(s.strokeWidth).toBe(40);
    s = applyShortcut(state({ strokeWidth: 4 }), { type: 'strokeWidth', delta: 2 });
    expect(s.strokeWidth).toBe(6);
  });

  it('adjusts fill opacity in 0.05 steps and clamps to [0,1]', () => {
    let s = applyShortcut(state({ fillOpacity: 1 }), { type: 'fillOpacity', delta: 0.05 });
    expect(s.fillOpacity).toBe(1);
    s = applyShortcut(state({ fillOpacity: 0 }), { type: 'fillOpacity', delta: -0.05 });
    expect(s.fillOpacity).toBe(0);
    s = applyShortcut(state({ fillOpacity: 0.85 }), { type: 'fillOpacity', delta: -0.05 });
    expect(s.fillOpacity).toBeCloseTo(0.8, 5);
  });

  it('removes the shape on remove', () => {
    const s = applyShortcut(state(), { type: 'remove' });
    expect(s.isEmpty).toBe(true);
    // other fields are preserved
    expect(s.size).toBe(DEFAULT_STATE.size);
  });

  it('replaces state on randomize and is always a valid state', () => {
    const s = applyShortcut(state({ isEmpty: true }), { type: 'randomize' });
    expect(s.isEmpty).toBe(false);
    expect(isShapeType(s.shape)).toBe(true);
    expect(s.size).toBeGreaterThanOrEqual(LIMITS.size.min);
    expect(s.size).toBeLessThanOrEqual(LIMITS.size.max);
    expect(isHexColor(s.fillColor)).toBe(true);
    expect(isHexColor(s.strokeColor)).toBe(true);
  });
});

describe('randomState', () => {
  it('always produces a valid, clamped state', () => {
    for (let i = 0; i < 50; i += 1) {
      const s = randomState();
      expect(isShapeType(s.shape)).toBe(true);
      expect(s.size).toBeGreaterThanOrEqual(LIMITS.size.min);
      expect(s.size).toBeLessThanOrEqual(LIMITS.size.max);
      expect(s.strokeWidth).toBeGreaterThanOrEqual(0);
      expect(s.strokeWidth).toBeLessThanOrEqual(40);
      expect(s.fillOpacity).toBeGreaterThanOrEqual(0);
      expect(s.fillOpacity).toBeLessThanOrEqual(1);
      expect(isHexColor(s.fillColor)).toBe(true);
      expect(isHexColor(s.strokeColor)).toBe(true);
      expect(s.isEmpty).toBe(false);
    }
  });

  it('varies across calls (with overwhelming probability)', () => {
    const seen = new Set(Array.from({ length: 30 }, () => serializeState(randomState())));
    expect(seen.size).toBeGreaterThan(1);
  });
});
