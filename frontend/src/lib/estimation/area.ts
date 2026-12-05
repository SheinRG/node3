import { REGION_TYPE_META, type RegionType } from "@/data/region-types";
import type { BinaryMask, Mat3 } from "@/types/geometry";
import type { ProjectSettings } from "@/types/project";
import { isIdentityMat3 } from "./mat3";
import {
  maskAreaRectPx,
  overlapAreaRectPx,
  rectifiedHorizontalExtentPx,
  unionMasks,
} from "./mask-integrals";
import { formatNumber } from "./format";
import { nonNegative } from "./math";

export {
  maskAreaRectPx,
  overlapAreaRectPx,
  rectifiedHorizontalExtentPx,
  unionMasks,
} from "./mask-integrals";

/** A region with its mask already decoded from RLE. */
export interface MeasurableRegion {
  id: string;
  type: RegionType;
  mask: BinaryMask;
  /** pillars: faces that get the material (else settings.defaultPillarSides) */
  pillarSides?: number;
  /** railings: height in ft (else settings.defaultRailingHeightFt) */
  railingHeightFt?: number;
  /** unaccepted auto-detected regions are skipped entirely */
  suggested?: boolean;
}

export interface MeasureInput {
  regions: readonly MeasurableRegion[];
  /** image px -> rectified px (identity when perspective was skipped) */
  H: Mat3;
  /** feet per rectified px from the reference line */
  ftPerPx: number;
  /** ± band from accuracyBandPct(), copied onto every measurement */
  accuracyPct: number;
  /** whether H is a real facade correction; defaults to H !== identity */
  perspectiveApplied?: boolean;
  settings: Pick<ProjectSettings, "defaultPillarSides" | "defaultRailingHeightFt">;
}

export interface RegionMeasurement {
  regionId: string;
  type: RegionType;
  /** visible area × sidesMultiplier; railings: length × railing height */
  grossAreaSqft: number;
  /** area of openings (window/door/gate) overlapping this region; 0 for openings and railings */
  openingsSqft: number;
  /** gross − openings, never negative */
  netAreaSqft: number;
  /** railings: running length in rft; null for everything else */
  lengthRft: number | null;
  /** pillars: number of faces; 1 for everything else */
  sidesMultiplier: number;
  /** short human description for the report's measurements table */
  method: string;
  accuracyPct: number;
}

interface MeasureContext {
  H: Mat3;
  ftPerPx: number;
  sqftPerPx2: number;
  corrected: boolean;
  openingUnion: BinaryMask | null;
  accuracyPct: number;
  pillarSides: number;
  railingHeightFt: number;
}

function areaMethod(corrected: boolean): string {
  return corrected
    ? "Jacobian-integrated mask area, perspective corrected"
    : "Mask pixel count × scale², no perspective correction";
}

function measureRailing(region: MeasurableRegion, ctx: MeasureContext): RegionMeasurement {
  const heightFt = nonNegative(region.railingHeightFt) || ctx.railingHeightFt;
  const lengthRft = rectifiedHorizontalExtentPx(region.mask, ctx.H) * ctx.ftPerPx;
  const grossAreaSqft = lengthRft * heightFt;
  return {
    regionId: region.id,
    type: region.type,
    grossAreaSqft,
    openingsSqft: 0,
    netAreaSqft: grossAreaSqft,
    lengthRft,
    sidesMultiplier: 1,
    method: `Rectified horizontal extent × ${formatNumber(heightFt)} ft height${ctx.corrected ? ", perspective corrected" : ", no perspective correction"}`,
    accuracyPct: ctx.accuracyPct,
  };
}

function measureSurface(region: MeasurableRegion, ctx: MeasureContext): RegionMeasurement {
  const faceSqft = maskAreaRectPx(region.mask, ctx.H) * ctx.sqftPerPx2;
  const isOpening = REGION_TYPE_META[region.type].isOpening;
  const sides = region.type === "pillar" ? nonNegative(region.pillarSides) || ctx.pillarSides : 1;
  // Openings sit on the visible face only, so they are subtracted once (not × sides).
  const openingsSqft =
    !isOpening && ctx.openingUnion
      ? overlapAreaRectPx(region.mask, ctx.openingUnion, ctx.H) * ctx.sqftPerPx2
      : 0;
  const grossAreaSqft = faceSqft * sides;

  let method = areaMethod(ctx.corrected);
  if (isOpening) method += "; opening, subtracted from the surfaces it overlaps";
  else if (region.type === "pillar") method = `Visible face × ${formatNumber(sides)} sides; ${method}`;
  else if (region.type === "balcony") method = `Visible front face only; ${method}`;
  if (openingsSqft > 0) method += "; overlapping openings subtracted";

  return {
    regionId: region.id,
    type: region.type,
    grossAreaSqft,
    openingsSqft,
    netAreaSqft: Math.max(0, grossAreaSqft - openingsSqft),
    lengthRft: null,
    sidesMultiplier: sides,
    method,
    accuracyPct: ctx.accuracyPct,
  };
}

/**
 * Measures every (accepted) region in real units. Non-opening surfaces
 * subtract only the area they share with the union of all openings, so an
 * opening partly outside a wall, or two overlapping openings, are never
 * double counted. Openings get their own gross area (but never a material).
 */
export function measureRegions(input: MeasureInput): RegionMeasurement[] {
  const regions = input.regions.filter((r) => !r.suggested);
  const ftPerPx = nonNegative(input.ftPerPx);
  const openings = regions.filter((r) => REGION_TYPE_META[r.type].isOpening);
  const ctx: MeasureContext = {
    H: input.H,
    ftPerPx,
    sqftPerPx2: ftPerPx * ftPerPx,
    corrected: input.perspectiveApplied ?? !isIdentityMat3(input.H),
    openingUnion: unionMasks(openings.map((r) => r.mask)),
    accuracyPct: nonNegative(input.accuracyPct),
    pillarSides: nonNegative(input.settings.defaultPillarSides) || 4,
    railingHeightFt: nonNegative(input.settings.defaultRailingHeightFt) || 3.5,
  };
  return regions.map((region) =>
    REGION_TYPE_META[region.type].measure === "length"
      ? measureRailing(region, ctx)
      : measureSurface(region, ctx),
  );
}
