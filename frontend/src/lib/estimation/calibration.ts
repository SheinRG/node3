import type { Perspective, Scale } from "@/types/project";
import { accuracyBandPct } from "./accuracy";
import { HomographyError } from "./errors";
import { type FacadeRectification, facadeHomography, type ImageSize } from "./homography";
import { type CrossCheckResult, crossCheckScale, ftPerRectifiedPx } from "./scale";

export interface CalibrationInput {
  perspective: Pick<Perspective, "corners" | "skipped"> | null;
  scale: Pick<Scale, "reference" | "crossCheckWidthFt"> | null;
  imageSize: ImageSize;
  /** focal length in px if known from EXIF (see focalPxFrom35mm); improves the aspect estimate */
  knownFocalPx?: number;
}

export interface Calibration extends FacadeRectification {
  /** true when a real (non-identity) facade homography is in use */
  perspectiveApplied: boolean;
  /** user-facing reason when the corners could not be used (H falls back to identity) */
  perspectiveError: string | null;
  /** feet per rectified pixel, null until a valid reference line exists */
  ftPerPx: number | null;
  crossCheck: CrossCheckResult | null;
  accuracyPct: number;
}

function rectify(input: CalibrationInput): { rect: FacadeRectification; error: string | null } {
  const corners = input.perspective && !input.perspective.skipped ? input.perspective.corners : null;
  try {
    const options = { knownFocalPx: input.knownFocalPx };
    return { rect: facadeHomography(corners, input.imageSize, options), error: null };
  } catch (err) {
    if (!(err instanceof HomographyError)) throw err;
    return { rect: facadeHomography(null, input.imageSize), error: err.message };
  }
}

/**
 * One call that turns the project's perspective + scale settings into
 * everything area measurement needs: H, ft/px, cross-check and accuracy band.
 * Never throws for bad corners; it reports `perspectiveError` instead.
 */
export function calibrate(input: CalibrationInput): Calibration {
  const { rect, error } = rectify(input);
  const perspectiveApplied = rect.aspectMethod !== "none";
  const reference = input.scale?.reference ?? null;
  const ftPerPx = reference ? ftPerRectifiedPx(reference, rect.H) : null;
  const crossCheck = perspectiveApplied
    ? crossCheckScale({
        ftPerPx,
        rectWidthPx: rect.rectWidth,
        knownWidthFt: input.scale?.crossCheckWidthFt ?? null,
      })
    : null;
  return {
    ...rect,
    perspectiveApplied,
    perspectiveError: error,
    ftPerPx,
    crossCheck,
    accuracyPct: accuracyBandPct({
      perspectiveApplied,
      referenceSet: ftPerPx !== null,
      crossCheckWarn: crossCheck?.warn ?? false,
    }),
  };
}
