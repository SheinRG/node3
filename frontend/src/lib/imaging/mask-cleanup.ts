import type { BinaryMask } from "@/types/geometry";
import { cloneMask, maskPixelCount } from "./mask-core";

export type Connectivity = 4 | 8;

/** Neighbor offsets; the first four are the 4-connected ones. */
const NEIGHBOR_DX = [1, -1, 0, 0, 1, 1, -1, -1];
const NEIGHBOR_DY = [0, 0, 1, -1, 1, -1, 1, -1];

/**
 * Visits each connected component of pixels that are foreground
 * (`foreground = true`) or background (`false`). Iterative BFS: the queue
 * buffer doubles as the component's pixel list, so `visit` receives
 * `pixels[0..count)` (only valid during the callback).
 */
function forEachComponent(
  mask: BinaryMask,
  foreground: boolean,
  connectivity: Connectivity,
  visit: (pixels: Int32Array, count: number, touchesBorder: boolean) => void,
): void {
  const { width, height, data } = mask;
  const size = width * height;
  const seen = new Uint8Array(size);
  const queue = new Int32Array(size);
  const neighborCount = connectivity === 8 ? 8 : 4;

  for (let start = 0; start < size; start++) {
    if (seen[start] === 1 || (data[start] !== 0) !== foreground) continue;

    let head = 0;
    let tail = 0;
    let touchesBorder = false;
    queue[tail++] = start;
    seen[start] = 1;

    while (head < tail) {
      const p = queue[head++];
      const x = p % width;
      const y = (p - x) / width;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) touchesBorder = true;

      for (let k = 0; k < neighborCount; k++) {
        const nx = x + NEIGHBOR_DX[k];
        const ny = y + NEIGHBOR_DY[k];
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const q = ny * width + nx;
        if (seen[q] === 1 || (data[q] !== 0) !== foreground) continue;
        seen[q] = 1;
        queue[tail++] = q;
      }
    }

    visit(queue, tail, touchesBorder);
  }
}

/** Removes foreground components smaller than `minArea` pixels (new mask). */
export function removeSmallIslands(
  mask: BinaryMask,
  minArea: number,
  connectivity: Connectivity = 8,
): BinaryMask {
  const out = cloneMask(mask);
  forEachComponent(mask, true, connectivity, (pixels, count) => {
    if (count >= minArea) return;
    for (let i = 0; i < count; i++) out.data[pixels[i]] = 0;
  });
  return out;
}

/**
 * Fills holes (background components that do not touch the image border)
 * of at most `maxHoleArea` pixels (new mask). Background uses 4-connectivity
 * by default, the usual dual of 8-connected foreground.
 */
export function fillSmallHoles(
  mask: BinaryMask,
  maxHoleArea: number,
  connectivity: Connectivity = 4,
): BinaryMask {
  const out = cloneMask(mask);
  forEachComponent(mask, false, connectivity, (pixels, count, touchesBorder) => {
    if (touchesBorder || count > maxHoleArea) return;
    for (let i = 0; i < count; i++) out.data[pixels[i]] = 1;
  });
  return out;
}

export interface CleanMaskOptions {
  /** islands below this many pixels are removed */
  minIslandArea?: number;
  /** holes up to this many pixels are filled */
  maxHoleArea?: number;
}

/**
 * Defaults scale with the image: on a 1600x1200 photo islands under ~190 px
 * and holes up to ~960 px are cleaned. Real openings (windows) are far
 * larger than that, so they survive.
 */
export function defaultCleanOptions(width: number, height: number): Required<CleanMaskOptions> {
  const area = width * height;
  return {
    minIslandArea: Math.max(16, Math.round(area * 0.0001)),
    maxHoleArea: Math.max(16, Math.round(area * 0.0005)),
  };
}

/**
 * Removes small islands, then fills small holes (new mask). If cleaning would
 * erase everything (a tiny but intentional selection), the mask is returned
 * with only its holes filled.
 */
export function cleanMask(mask: BinaryMask, options: CleanMaskOptions = {}): BinaryMask {
  const defaults = defaultCleanOptions(mask.width, mask.height);
  const minIslandArea = options.minIslandArea ?? defaults.minIslandArea;
  const maxHoleArea = options.maxHoleArea ?? defaults.maxHoleArea;

  const withoutIslands = removeSmallIslands(mask, minIslandArea);
  const isEmpty = maskPixelCount(withoutIslands) === 0;
  return fillSmallHoles(isEmpty ? mask : withoutIslands, maxHoleArea);
}
