import { getVariant } from "@/data/materials";
import { isOpeningType } from "@/data/region-types";
import { getDecodedMask } from "@/lib/editor/mask-cache";
import { compositeLayers } from "@/lib/imaging/compositor";
import { pixelBufferToCanvas } from "@/lib/imaging/canvas-utils";
import { unionAll } from "@/lib/imaging/mask-core";
import { renderRegionLayerInWorker } from "@/lib/imaging/worker-client";
import type { BinaryMask, Mat3, PixelBuffer } from "@/types/geometry";
import type { Material } from "@/types/material";
import type { Assignment, Region } from "@/types/project";
import { canvasPixels, canvasToReportImage, drawToCanvas, loadImage, urlToReportImage } from "./image-io";
import { drawRegionMap, type MapRegion } from "./region-map";
import type { ReportImages, ReportRegionRef } from "./types";

export interface ReportImagesInput {
  /** displayable URL of the processed photo (signed URL, blob: or data:) */
  imageUrl: string;
  /** processed photo size; region masks use the same pixel grid */
  imageSize: { width: number; height: number };
  regions: readonly Region[];
  /** numbering from buildReportData(), so map labels match the tables */
  refs: readonly ReportRegionRef[];
  assignments: Record<string, Assignment>;
  materials: readonly Material[];
  /** image px -> rectified px from calibrate(); null = identity */
  H: Mat3 | null;
  /** rectified px per ft (1 / ftPerPx); null = the preview's fallback guess */
  rectPxPerFt: number | null;
  aiRenderUrl?: string | null;
  /** 0..1 */
  onProgress?: (fraction: number) => void;
}

export interface ReportImagesResult {
  images: ReportImages;
  /** regions drawn on the map, in legend order */
  legend: ReportRegionRef[];
  /** non-fatal problems, e.g. the AI render could not be loaded */
  warnings: string[];
}

interface Layered {
  region: Region;
  mask: BinaryMask;
  material: Material;
  assignment: Assignment;
}

function regionMask(region: Region, width: number, height: number): BinaryMask | null {
  const mask = getDecodedMask(region.mask);
  return mask.width === width && mask.height === height ? mask : null;
}

/** Same layer inputs as the design preview: texture + colour, openings excluded, H and scale. */
async function renderComposite(
  input: ReportImagesInput,
  base: PixelBuffer,
  layered: readonly Layered[],
  openings: BinaryMask | null,
  progress: (done: number) => void,
): Promise<PixelBuffer> {
  let out = base;
  for (const [i, { region, mask, material, assignment }] of layered.entries()) {
    const variant = getVariant(material, assignment.variantId) ?? material.variants[0];
    const { layer } = await renderRegionLayerInWorker({
      base,
      mask,
      exclude: isOpeningType(region.type) ? null : openings,
      textureId: material.textureId,
      colorHex: variant?.color ?? "#B8B2A6",
      strength: assignment.strength,
      H: input.H,
      rectPxPerFt: input.rectPxPerFt,
    });
    out = compositeLayers(out, [layer]);
    progress(i + 1);
  }
  return out;
}

/**
 * Renders every image the PDF needs as JPEG data URLs: the photo, the
 * redesigned composite, the numbered region map and (optionally) the AI
 * render. Browser only; layers are rendered one at a time in the imaging
 * worker to keep memory flat.
 */
export async function renderReportImages(input: ReportImagesInput): Promise<ReportImagesResult> {
  const { width, height } = input.imageSize;
  const report = (f: number) => input.onProgress?.(Math.min(1, Math.max(0, f)));
  report(0);

  const photoCanvas = drawToCanvas(await loadImage(input.imageUrl), width, height);
  const base = canvasPixels(photoCanvas);
  const original = canvasToReportImage(photoCanvas);

  const byId = new Map(input.regions.map((r) => [r.id, r]));
  const materials = new Map(input.materials.map((m) => [m.id, m]));
  const accepted = input.regions.filter((r) => !r.suggested);
  const openings = unionAll(
    accepted.filter((r) => isOpeningType(r.type)).flatMap((r) => regionMask(r, width, height) ?? []),
  );

  const layered: Layered[] = accepted.flatMap((region) => {
    const assignment = input.assignments[region.id];
    const material = assignment ? materials.get(assignment.materialId) : undefined;
    const mask = regionMask(region, width, height);
    if (!assignment || !material || !mask || !material.allowedRegionTypes.includes(region.type)) return [];
    return [{ region, mask, material, assignment }];
  });

  const steps = layered.length + 2;
  report(1 / steps);
  const composite = await renderComposite(input, base, layered, openings, (done) => report((1 + done) / steps));
  const redesigned = canvasToReportImage(pixelBufferToCanvas(composite));

  const mapRegions: MapRegion[] = input.refs.flatMap((ref) => {
    const region = byId.get(ref.id);
    const mask = region ? regionMask(region, width, height) : null;
    return mask ? [{ ref, mask }] : [];
  });
  const regionMap = canvasToReportImage(drawRegionMap(photoCanvas, mapRegions));

  const warnings: string[] = [];
  let aiRender = null;
  if (input.aiRenderUrl) {
    try {
      aiRender = await urlToReportImage(input.aiRenderUrl);
    } catch {
      warnings.push("The AI render couldn't be loaded, so it was left out of the report.");
    }
  }
  report(1);

  return {
    images: { original, redesigned, regionMap, aiRender },
    legend: mapRegions.map((r) => r.ref),
    warnings,
  };
}
