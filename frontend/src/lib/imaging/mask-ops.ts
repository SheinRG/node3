/**
 * Public entry point for binary mask operations. The implementation is split
 * by concern; import from here.
 */
export {
  assertSameSize,
  cloneMask,
  createMask,
  intersectMasks,
  maskBoundingBox,
  maskPixelCount,
  subtractMasks,
  unionAll,
  unionMasks,
  type PixelRect,
} from "./mask-core";
export { paintStroke, rasterizePolygon } from "./mask-raster";
export {
  cleanMask,
  defaultCleanOptions,
  fillSmallHoles,
  removeSmallIslands,
  type CleanMaskOptions,
  type Connectivity,
} from "./mask-cleanup";
export { simplifyClosedPath, traceContours } from "./contours";
