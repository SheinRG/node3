/**
 * Accuracy band shown next to every area and the grand total, e.g.
 * "₹1,84,000 (±10%)". Single source of truth for the UI, report and docs.
 */
export const ACCURACY_BAND_PCT = {
  /** perspective corners set AND reference measurement set */
  calibrated: 10,
  /** perspective skipped (or no reference yet) */
  uncorrected: 20,
  /** added when the facade-width cross-check disagrees by > 15% */
  crossCheckPenalty: 5,
} as const;

export interface AccuracyInput {
  perspectiveApplied: boolean;
  referenceSet: boolean;
  crossCheckWarn: boolean;
}

export function accuracyBandPct(input: AccuracyInput): number {
  const base =
    input.perspectiveApplied && input.referenceSet
      ? ACCURACY_BAND_PCT.calibrated
      : ACCURACY_BAND_PCT.uncorrected;
  return base + (input.crossCheckWarn ? ACCURACY_BAND_PCT.crossCheckPenalty : 0);
}
