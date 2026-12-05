import type { PixelBuffer } from "@/types/geometry";
import { exposureStats, laplacianVariance, toGrayscale } from "./image-stats";

export type QualityCheckId = "resolution" | "sharpness" | "brightness" | "framing";
export type QualityStatus = "pass" | "warn" | "reject";

export interface QualityCheck {
  id: QualityCheckId;
  status: QualityStatus;
  label: string;
  detail: string;
  /** the measured number behind the verdict (see QUALITY_THRESHOLDS) */
  value: number;
  /** what to do about it; null when the check passed */
  guidance: string | null;
}

export interface QualityReport {
  checks: QualityCheck[];
  overall: QualityStatus;
  /** actionable tips, most important first */
  guidance: string[];
}

export const FRAMING_TIP = "Stand across the street and capture the full front facade, straight on.";

/**
 * Sharpness is measured on a grayscale copy downscaled to a fixed long side,
 * so the score does not depend on the upload resolution. Score = variance of
 * the 4-neighbour Laplacian (luminance 0..255) at 512 px. Calibrated on a
 * synthetic 1600x1200 facade (plain wall, window grid, roof line, sensor
 * noise) blurred with a Gaussian of sigma s px at full resolution:
 *   s=0 -> ~1100, s=2 -> ~210, s=4 -> ~29 (visibly soft), s=8 -> ~3.
 * Real photos carry more texture (brick, foliage, wires) and score higher,
 * so these thresholds are conservative. Reject blocks the user, so it only
 * fires for heavy shake / missed focus.
 */
export const QUALITY_THRESHOLDS = {
  resolution: { rejectBelowPx: 480, warnBelowPx: 800 },
  sharpness: { analysisLongSidePx: 512, rejectBelow: 15, warnBelow: 60 },
  brightness: {
    darkMeanBelow: 60,
    brightMeanAbove: 205,
    /** fraction of pixels allowed in pure black or pure white */
    maxClippedShare: 0.2,
  },
  framing: { maxAspectRatio: 2.2 },
} as const;

function checkResolution(original: { width: number; height: number }): QualityCheck {
  const t = QUALITY_THRESHOLDS.resolution;
  const shortSide = Math.min(original.width, original.height);
  const base = { id: "resolution", label: "Resolution", value: shortSide } as const;
  if (shortSide < t.rejectBelowPx) {
    return {
      ...base,
      status: "reject",
      detail: `Only ${shortSide}px on the short side; at least ${t.rejectBelowPx}px is needed.`,
      guidance: "Use the original photo from your camera, not a screenshot or a messaging-app copy.",
    };
  }
  if (shortSide < t.warnBelowPx) {
    return {
      ...base,
      status: "warn",
      detail: `${shortSide}px on the short side. Usable, but fine details will be harder to trace.`,
      guidance: "A full-resolution photo from your phone's main camera gives more precise measurements.",
    };
  }
  return { ...base, status: "pass", detail: `${original.width} × ${original.height}px, plenty of detail.`, guidance: null };
}

function checkSharpness(image: PixelBuffer): QualityCheck {
  const t = QUALITY_THRESHOLDS.sharpness;
  const variance = laplacianVariance(toGrayscale(image, t.analysisLongSidePx));
  const value = Math.round(variance * 10) / 10;
  const base = { id: "sharpness", label: "Sharpness", value } as const;
  const guidance = "Hold the phone steady and tap on the facade to focus before taking the photo.";
  if (variance < t.rejectBelow) {
    return { ...base, status: "reject", detail: "Too blurry to trace walls and openings reliably.", guidance };
  }
  if (variance < t.warnBelow) {
    return { ...base, status: "warn", detail: "Slightly soft. Edges may be harder to select precisely.", guidance };
  }
  return { ...base, status: "pass", detail: "Edges look crisp.", guidance: null };
}

function checkBrightness(image: PixelBuffer): QualityCheck {
  const t = QUALITY_THRESHOLDS.brightness;
  const stats = exposureStats(image);
  const base = { id: "brightness", label: "Lighting", value: Math.round(stats.meanLuminance) } as const;
  if (stats.meanLuminance < t.darkMeanBelow || stats.shadowClipped > t.maxClippedShare) {
    return {
      ...base,
      status: "warn",
      detail: "The photo is quite dark, so shadows may hide surface detail.",
      guidance: "Shoot in daylight and avoid backlit photos with the sun behind the house.",
    };
  }
  if (stats.meanLuminance > t.brightMeanAbove || stats.highlightClipped > t.maxClippedShare) {
    return {
      ...base,
      status: "warn",
      detail: "Large areas are blown out to pure white.",
      guidance: "Avoid harsh direct sun; soft daylight or an overcast sky gives the most even exposure.",
    };
  }
  return { ...base, status: "pass", detail: "Exposure looks balanced.", guidance: null };
}

function checkFraming(image: PixelBuffer): QualityCheck {
  const ratio = image.width / image.height;
  const longToShort = Math.max(ratio, 1 / ratio);
  const base = { id: "framing", label: "Framing", value: Math.round(ratio * 100) / 100 } as const;
  if (longToShort > QUALITY_THRESHOLDS.framing.maxAspectRatio) {
    return {
      ...base,
      status: "warn",
      detail: "Unusually wide or tall photo; panoramas distort straight walls.",
      guidance: FRAMING_TIP,
    };
  }
  return { ...base, status: "pass", detail: "Proportions suit a full facade shot.", guidance: null };
}

function overallStatus(checks: readonly QualityCheck[]): QualityStatus {
  if (checks.some((c) => c.status === "reject")) return "reject";
  if (checks.some((c) => c.status === "warn")) return "warn";
  return "pass";
}

/**
 * Runs the four photo checks. `image` is the processed (downscaled) photo;
 * `original` holds the dimensions before downscaling, used for resolution.
 */
export function analyzeQuality(
  image: PixelBuffer,
  original: { width: number; height: number },
): QualityReport {
  const checks = [
    checkResolution(original),
    checkSharpness(image),
    checkBrightness(image),
    checkFraming(image),
  ];

  const severity = { reject: 0, warn: 1, pass: 2 } as const;
  const guidance = [...checks]
    .sort((a, b) => severity[a.status] - severity[b.status])
    .flatMap((c) => (c.guidance ? [c.guidance] : []));
  if (!guidance.includes(FRAMING_TIP)) guidance.push(FRAMING_TIP);

  return { checks, overall: overallStatus(checks), guidance };
}
