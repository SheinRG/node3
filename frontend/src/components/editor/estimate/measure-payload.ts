import type { Calibration } from "@/lib/estimation";
import type { MeasurePayload, MeasureRegionInput } from "@/lib/imaging/worker-protocol";
import type { ProjectSettings, Region } from "@/types/project";

interface PayloadInput {
  regions: readonly Region[];
  image: { width: number; height: number } | null;
  calibration: Pick<Calibration, "H" | "ftPerPx" | "accuracyPct" | "perspectiveApplied"> | null;
  settings: Pick<ProjectSettings, "defaultPillarSides" | "defaultRailingHeightFt">;
}

/** Worker input for the current document, or null while there is no image or no scale. */
export function buildMeasurePayload(input: PayloadInput): MeasurePayload | null {
  const { image, calibration } = input;
  if (!image || !calibration || calibration.ftPerPx === null) return null;
  const regions: MeasureRegionInput[] = input.regions
    .filter((r) => !r.suggested)
    .map((r) => ({
      id: r.id,
      type: r.type,
      mask: r.mask,
      pillarSides: r.pillarSides,
      railingHeightFt: r.railingHeightFt,
    }));
  return {
    imageSize: { width: image.width, height: image.height },
    H: calibration.H,
    ftPerPx: calibration.ftPerPx,
    accuracyPct: calibration.accuracyPct,
    perspectiveApplied: calibration.perspectiveApplied,
    settings: {
      defaultPillarSides: input.settings.defaultPillarSides,
      defaultRailingHeightFt: input.settings.defaultRailingHeightFt,
    },
    regions,
  };
}

function sameRegion(a: MeasureRegionInput, b: MeasureRegionInput): boolean {
  // RLE masks are immutable in the store, so identity means "same mask".
  return (
    a.id === b.id &&
    a.type === b.type &&
    a.mask === b.mask &&
    a.pillarSides === b.pillarSides &&
    a.railingHeightFt === b.railingHeightFt
  );
}

/** True when both payloads would produce the same measurements. */
export function samePayload(a: MeasurePayload | null, b: MeasurePayload | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.imageSize.width === b.imageSize.width &&
    a.imageSize.height === b.imageSize.height &&
    a.ftPerPx === b.ftPerPx &&
    a.accuracyPct === b.accuracyPct &&
    a.perspectiveApplied === b.perspectiveApplied &&
    a.settings.defaultPillarSides === b.settings.defaultPillarSides &&
    a.settings.defaultRailingHeightFt === b.settings.defaultRailingHeightFt &&
    a.H.every((v, i) => v === b.H[i]) &&
    a.regions.length === b.regions.length &&
    a.regions.every((r, i) => sameRegion(r, b.regions[i]))
  );
}
