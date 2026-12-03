export { default as toolConfig } from './tool.config';
export { templateBaseVersion } from './template-metadata';
export { templateMetadata, getPublicSiteUrl } from './template-metadata';
export {
  shapeGeneratorTool,
  serializeState,
  deserializeState,
  roundTrips,
  shortcutAction,
  applyShortcut,
  randomState,
  summaryText,
  shapeArea,
  type ShortcutAction,
} from './tool-definition';
export { hexToRgba, regularPolygonPoints, shapePath, renderSvg, type BBox } from './geometry';
export { Canvas } from './components/Canvas';
export { Sidebar } from './components/Sidebar';
export { Toolbar } from './components/Toolbar';
export {
  DEFAULT_STATE,
  LIMITS,
  SHAPE_TYPES,
  SHAPE_LABELS,
  isShapeType,
  isHexColor,
  clampNumber,
  clampState,
} from './types';
export type { ShapeType, ToolState } from './types';
