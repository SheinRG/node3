import { toast } from "sonner";
import { REGION_TYPE_META, type RegionType } from "@/data/region-types";
import { encodeRLE } from "@/lib/imaging/rle";
import { cleanMask, defaultCleanOptions, maskPixelCount, rasterizePolygon, traceContours } from "@/lib/imaging/mask-ops";
import { useEditorStore } from "@/stores/editor-store";
import type { BinaryMask } from "@/types/geometry";
import type { Point, RLEMask } from "@/types/project";
import { getDecodedMask, primeMaskCache } from "./mask-cache";

/** Masks smaller than this are almost certainly a mis-click. */
const MIN_REGION_PIXELS = 30;

function storeMask(mask: BinaryMask): RLEMask {
  const rle = encodeRLE(mask);
  primeMaskCache(rle, mask);
  return rle;
}

/** Closes a drawn polygon into a new region. Returns the new id, or null if it was too small. */
export function createPolygonRegion(points: Point[], type: RegionType): string | null {
  const { image, addRegion, selectRegion } = useEditorStore.getState();
  if (!image || points.length < 3) return null;
  const mask = rasterizePolygon(points, image.width, image.height);
  if (maskPixelCount(mask) < MIN_REGION_PIXELS) {
    toast.error("That shape is too small. Draw around the whole surface.");
    return null;
  }
  const id = addRegion({ type, source: "polygon", mask: storeMask(mask), polygon: points });
  selectRegion(id);
  toast.success(`${REGION_TYPE_META[type].label} added`);
  return id;
}

/** Adds a region from a segmentation mask (smart select / auto-detect). */
export function createMaskRegion(
  mask: BinaryMask,
  type: RegionType,
  source: "sam" | "auto",
  suggested = false,
): string | null {
  const { addRegion, selectRegion } = useEditorStore.getState();
  const cleaned = cleanMask(mask, defaultCleanOptions(mask.width, mask.height));
  if (maskPixelCount(cleaned) < MIN_REGION_PIXELS) return null;
  const id = addRegion({ type, source, mask: storeMask(cleaned), polygon: null, suggested });
  if (!suggested) selectRegion(id);
  return id;
}

/** Re-rasterizes an edited polygon region. */
export function updatePolygonRegion(id: string, points: Point[]): void {
  const { image, setRegionMask } = useEditorStore.getState();
  if (!image || points.length < 3) return;
  setRegionMask(id, storeMask(rasterizePolygon(points, image.width, image.height)), points);
}

/** Replaces a region mask after a brush / eraser stroke. */
export function replaceRegionMask(id: string, mask: BinaryMask): void {
  const { setRegionMask, regions } = useEditorStore.getState();
  const region = regions.find((r) => r.id === id);
  if (!region) return;
  // Keep polygon vertices only while the mask still matches them (it doesn't after painting).
  setRegionMask(id, storeMask(mask), null);
}

/** Outline paths (flat [x, y, ...] arrays) per RLE object, cached like the decoded masks. */
const outlineCache = new WeakMap<RLEMask, number[][]>();

export function regionOutlines(rle: RLEMask): number[][] {
  let outlines = outlineCache.get(rle);
  if (!outlines) {
    outlines = traceContours(getDecodedMask(rle), 1.2).map((path) => path.flatMap((p) => [p.x, p.y]));
    outlineCache.set(rle, outlines);
  }
  return outlines;
}
