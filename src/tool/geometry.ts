import { clampState, type ShapeType, type ToolState } from './types';

/**
 * Pure SVG geometry for the shape generator.
 *
 * Every function maps a (clamped) tool state to a deterministic path inside a
 * `viewBox` of `side x side`. Keeping the math free of React makes it trivial
 * to unit-test and lets the same code power the live preview and the SVG
 * export.
 */

export interface BBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

const TAU = Math.PI * 2;

/** Convert a hex color to an { r, g, b, a } tuple for use with the fill. */
export function hexToRgba(hex: string, alpha: number): string {
  const value = /^#([0-9a-fA-F]{6})$/.test(hex) ? hex.slice(1) : '000000';
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  const a = Math.min(1, Math.max(0, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function polygonPoints(side: number, count: number, rotationDeg: number): string {
  const cx = side / 2;
  const cy = side / 2;
  const radius = side / 2 - 1; // keep strokes from clipping at the viewBox edge
  const rotation = (rotationDeg * Math.PI) / 180;
  const pts: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = rotation + (i / count) * TAU;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    pts.push(`${Number(x.toFixed(3))},${Number(y.toFixed(3))}`);
  }
  return pts.join(' ');
}

function starPoints(side: number, spikes: number): string {
  const cx = side / 2;
  const cy = side / 2;
  const outer = side / 2 - 1;
  const inner = outer * 0.45;
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i / (spikes * 2)) * TAU;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    pts.push(`${Number(x.toFixed(3))},${Number(y.toFixed(3))}`);
  }
  return pts.join(' ');
}

/** Points string for a regular polygon rotated so it sits upright. */
export function regularPolygonPoints(side: number, count: number, rotationDeg = -90): string {
  return polygonPoints(side, count, rotationDeg);
}

/** SVG path data for the active shape, always inside a `side x side` box. */
export function shapePath(state: ToolState): string {
  const s = clampState(state);
  const side = s.size;
  const cx = side / 2;
  const cy = side / 2;
  const inset = 1;
  const radius = side / 2 - inset;
  switch (s.shape) {
    case 'circle':
      return `M ${cx - radius} ${cy} a ${radius} ${radius} 0 1 0 ${radius * 2} 0 a ${radius} ${radius} 0 1 0 ${-radius * 2} 0 Z`;
    case 'square': {
      return `M ${inset} ${inset} H ${side - inset} V ${side - inset} H ${inset} Z`;
    }
    case 'triangle': {
      const pts = polygonPoints(side, 3, -90).split(' ');
      return `M ${pts[0]} L ${pts[1]} L ${pts[2]} Z`;
    }
    case 'pentagon': {
      const pts = polygonPoints(side, 5, -90).split(' ');
      return `M ${pts[0]} L ${pts.slice(1).join(' L ')} Z`;
    }
    case 'star': {
      const pts = starPoints(side, 5).split(' ');
      return `M ${pts[0]} L ${pts.slice(1).join(' L ')} Z`;
    }
    case 'hexagon': {
      const pts = polygonPoints(side, 6, -90).split(' ');
      return `M ${pts[0]} L ${pts.slice(1).join(' L ')} Z`;
    }
  }
}

/** Deterministic SVG markup for the active shape (used by export/copy). */
export function renderSvg(state: ToolState): string {
  const s = clampState(state);
  const path = shapePath(s);
  const hasStroke = s.strokeWidth > 0;
  const fill = hexToRgba(s.fillColor, s.fillOpacity);
  const stroke = hasStroke
    ? ` stroke="${s.strokeColor}" stroke-width="${s.strokeWidth}" stroke-linejoin="round"`
    : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${s.size}" height="${s.size}" ` +
    `viewBox="0 0 ${s.size} ${s.size}" role="img" aria-label="${s.shape} shape">` +
    `<path d="${path}" fill="${fill}"${stroke}/></svg>`
  );
}

/** Area of a closed polygon given "x,y" point strings (shoelace formula). */
function shoelaceArea(points: string[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const rawA = points[i];
    const rawB = points[(i + 1) % points.length];
    if (!rawA || !rawB) continue;
    const [x1, y1] = rawA.split(',').map(Number);
    const [x2, y2] = rawB.split(',').map(Number);
    if (x1 === undefined || y1 === undefined || x2 === undefined || y2 === undefined) continue;
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

/** Rough geometric area of the shape in px² (used for copy-to-clipboard). */
export function shapeArea(state: ToolState): number {
  const s = clampState(state);
  const r = s.size / 2 - 1;
  switch (s.shape) {
    case 'circle':
      return Math.PI * r * r;
    case 'square':
      return (s.size - 2) * (s.size - 2);
    case 'triangle':
      return shoelaceArea(polygonPoints(s.size, 3, -90).split(' '));
    case 'pentagon':
      return shoelaceArea(polygonPoints(s.size, 5, -90).split(' '));
    case 'hexagon':
      return shoelaceArea(polygonPoints(s.size, 6, -90).split(' '));
    case 'star':
      return shoelaceArea(starPoints(s.size, 5).split(' '));
  }
}

/** Axis-aligned bounding box of the shape (always the full side box). */
export function shapeBBox(state: ToolState): BBox {
  const s = clampState(state);
  return { x: 1, y: 1, width: s.size - 2, height: s.size - 2 };
}

export type { ShapeType };
