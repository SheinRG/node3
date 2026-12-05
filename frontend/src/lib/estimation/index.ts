/**
 * Facade estimation engine: pure TypeScript, no React / DOM.
 * Pipeline: calibrate (homography + reference scale) -> measureRegions
 * (Jacobian-integrated areas, openings) -> buildEstimate (quantities + cost).
 */
export { HomographyError } from "./errors";
export {
  applyHomography,
  computeHomography,
  determinantMat3,
  facadeHomography,
  invertMat3,
  isConvexQuad,
  isIdentityMat3,
  jacobianDet,
  multiplyMat3,
  type FacadeRectification,
  type ImageSize,
  type Quad,
} from "./homography";
export { normalizeMat3 } from "./mat3";
export { MIN_CONVERGENCE_DEG, focalPxFrom35mm, type AspectMethod } from "./aspect";
export {
  CROSS_CHECK_WARN_PCT,
  REFERENCE_PRESETS,
  REFERENCE_PRESET_LENGTH_FT,
  crossCheckScale,
  ftPerRectifiedPx,
  rectifiedLengthPx,
  type CrossCheckResult,
  type ReferenceLine,
} from "./scale";
export { ACCURACY_BAND_PCT, accuracyBandPct, type AccuracyInput } from "./accuracy";
export { calibrate, type Calibration, type CalibrationInput } from "./calibration";
export {
  maskAreaRectPx,
  measureRegions,
  overlapAreaRectPx,
  rectifiedHorizontalExtentPx,
  unionMasks,
  type MeasurableRegion,
  type MeasureInput,
  type RegionMeasurement,
} from "./area";
export {
  DEFAULT_PACK_SIZES_LITRE,
  describePacks,
  optimalPacks,
  type PackCount,
  type PackPlan,
} from "./packs";
export {
  computeQuantity,
  type PrimerResult,
  type Purchase,
  type QuantityFormulas,
  type QuantityMeasure,
  type QuantityOptions,
  type QuantityResult,
} from "./quantities";
export {
  buildEstimate,
  type BuildEstimateInput,
  type CategorySubtotal,
  type Estimate,
  type EstimateLine,
  type EstimateRegion,
  type IgnoredAssignment,
  type IgnoredReason,
} from "./cost";
export { sanitizeSettings } from "./settings";
export {
  formatINR,
  formatINRRange,
  formatINRWithBand,
  formatLitres,
  formatNumber,
  formatRate,
  formatRft,
  formatSqft,
} from "./format";
