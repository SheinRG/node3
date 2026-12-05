import type { Mat3 } from "@/types/geometry";
import type { Point, ReferencePreset } from "@/types/project";
import { applyHomography } from "./mat3";

/** Real lengths behind the one-click reference presets. */
export const REFERENCE_PRESET_LENGTH_FT: Record<Exclude<ReferencePreset, "custom">, number> = {
  door_7ft: 7,
  floor_10ft: 10,
  window_4ft: 4,
};

export const REFERENCE_PRESETS: ReadonlyArray<{
  id: Exclude<ReferencePreset, "custom">;
  label: string;
  lengthFt: number;
}> = [
  { id: "door_7ft", label: "Standard door height", lengthFt: REFERENCE_PRESET_LENGTH_FT.door_7ft },
  { id: "floor_10ft", label: "Floor-to-floor height", lengthFt: REFERENCE_PRESET_LENGTH_FT.floor_10ft },
  { id: "window_4ft", label: "Standard window height", lengthFt: REFERENCE_PRESET_LENGTH_FT.window_4ft },
];

/** Two reference measurements disagreeing by more than this (in %) trigger a warning. */
export const CROSS_CHECK_WARN_PCT = 15;

export interface ReferenceLine {
  p1: Point;
  p2: Point;
  lengthFt: number;
}

/** Length of the segment p1-p2 after mapping both endpoints through H. */
export function rectifiedLengthPx(p1: Point, p2: Point, H: Mat3): number {
  const a = applyHomography(H, p1);
  const b = applyHomography(H, p2);
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  return Number.isFinite(length) ? length : 0;
}

/**
 * Feet per rectified pixel from a reference line of known real length.
 * Returns null when the line has (near) zero length or the length is invalid.
 */
export function ftPerRectifiedPx(reference: ReferenceLine, H: Mat3): number | null {
  const { lengthFt } = reference;
  if (!(Number.isFinite(lengthFt) && lengthFt > 0)) return null;
  const px = rectifiedLengthPx(reference.p1, reference.p2, H);
  if (!(px > 1e-6)) return null;
  return lengthFt / px;
}

export interface CrossCheckResult {
  /** facade width implied by the reference scale: rectified width × ft/px */
  measuredWidthFt: number;
  knownWidthFt: number;
  /** |measured − known| / known × 100 */
  disagreementPct: number;
  warn: boolean;
}

/**
 * Compares the reference scale against a known total facade width. Only
 * meaningful when the perspective corners outline the full facade width.
 * Returns null when there is nothing valid to compare.
 */
export function crossCheckScale(input: {
  ftPerPx: number | null;
  rectWidthPx: number;
  knownWidthFt: number | null;
}): CrossCheckResult | null {
  const { ftPerPx, rectWidthPx, knownWidthFt } = input;
  if (ftPerPx === null || !(ftPerPx > 0) || !(rectWidthPx > 0)) return null;
  if (knownWidthFt === null || !(knownWidthFt > 0) || !Number.isFinite(knownWidthFt)) return null;
  const measuredWidthFt = rectWidthPx * ftPerPx;
  if (!Number.isFinite(measuredWidthFt)) return null;
  const disagreementPct = (Math.abs(measuredWidthFt - knownWidthFt) / knownWidthFt) * 100;
  return {
    measuredWidthFt,
    knownWidthFt,
    disagreementPct,
    warn: disagreementPct > CROSS_CHECK_WARN_PCT,
  };
}
