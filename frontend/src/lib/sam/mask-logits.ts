import type { BinaryMask } from "@/types/geometry";
import { SAM_INPUT_SIZE } from "./config";
import type { SamBox } from "./protocol";
import type { Size } from "./prompts";

/**
 * Pure helpers for SAM's low-res mask logits (pred_masks: [1, 1, N, G, G],
 * G = 256 for a 1024px padded input). The image sits in the top-left
 * `reshaped` part of that input; the rest is padding.
 */

export interface LogitMasks {
  data: Float32Array;
  /** number of candidate masks (3 for SAM) */
  count: number;
  /** grid side, 256 */
  grid: number;
}

/** Grid cells covered by the image (not padding). */
export function validGridSize(reshaped: Size, grid: number): Size {
  const scale = grid / SAM_INPUT_SIZE;
  return {
    width: Math.min(grid, Math.ceil(reshaped.width * scale)),
    height: Math.min(grid, Math.ceil(reshaped.height * scale)),
  };
}

/** Bounding box [x1, y1, x2, y2] (exclusive end) of logits > 0 in mask `index`, or null. */
export function gridMaskBounds(masks: LogitMasks, index: number, valid: Size): SamBox | null {
  const { data, grid } = masks;
  const offset = index * grid * grid;
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -1;
  let y2 = -1;
  for (let y = 0; y < valid.height; y++) {
    for (let x = 0; x < valid.width; x++) {
      if (data[offset + y * grid + x] <= 0) continue;
      if (x < x1) x1 = x;
      if (x > x2) x2 = x;
      if (y < y1) y1 = y;
      if (y > y2) y2 = y;
    }
  }
  return x2 < 0 ? null : [x1, y1, x2 + 1, y2 + 1];
}

export function boxIoU(a: SamBox, b: SamBox): number {
  const iw = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
  const ih = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const inter = iw * ih;
  const union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter;
  return union > 0 ? inter / union : 0;
}

/** Image-px box -> grid cells. */
export function boxToGrid(box: SamBox, original: Size, reshaped: Size, grid: number): SamBox {
  const sx = (reshaped.width / original.width) * (grid / SAM_INPUT_SIZE);
  const sy = (reshaped.height / original.height) * (grid / SAM_INPUT_SIZE);
  return [box[0] * sx, box[1] * sy, box[2] * sx, box[3] * sy];
}

/**
 * Picks a candidate: the highest predicted IoU, or with a box (when the
 * decoder has no box input) the mask whose extent best matches the box.
 */
export function chooseMask(scores: ArrayLike<number>, masks: LogitMasks, valid: Size, gridBox: SamBox | null): number {
  let best = 0;
  let bestValue = -Infinity;
  for (let i = 0; i < masks.count; i++) {
    let value = scores[i];
    if (gridBox) {
      const bounds = gridMaskBounds(masks, i, valid);
      value = (bounds ? boxIoU(bounds, gridBox) : 0) + 0.1 * scores[i];
    }
    if (value > bestValue) {
      bestValue = value;
      best = i;
    }
  }
  return best;
}

/** Per-axis bilinear sample positions from output px to grid cells. */
function axisSamples(outSize: number, reshapedSize: number, validSize: number, grid: number) {
  const i0 = new Int32Array(outSize);
  const i1 = new Int32Array(outSize);
  const w = new Float32Array(outSize);
  const toGrid = (reshapedSize / outSize) * (grid / SAM_INPUT_SIZE);
  for (let o = 0; o < outSize; o++) {
    const g = Math.min(validSize - 1, Math.max(0, (o + 0.5) * toGrid - 0.5));
    i0[o] = Math.floor(g);
    i1[o] = Math.min(validSize - 1, i0[o] + 1);
    w[o] = g - i0[o];
  }
  return { i0, i1, w };
}

/** Bilinearly upsamples mask `index` to the original image size and thresholds at 0. */
export function upscaleMask(masks: LogitMasks, index: number, original: Size, reshaped: Size): BinaryMask {
  const { data, grid } = masks;
  const valid = validGridSize(reshaped, grid);
  const xs = axisSamples(original.width, reshaped.width, valid.width, grid);
  const ys = axisSamples(original.height, reshaped.height, valid.height, grid);
  const offset = index * grid * grid;
  const out = new Uint8Array(original.width * original.height);

  for (let y = 0; y < original.height; y++) {
    const r0 = offset + ys.i0[y] * grid;
    const r1 = offset + ys.i1[y] * grid;
    const wy = ys.w[y];
    const row = y * original.width;
    for (let x = 0; x < original.width; x++) {
      const a = xs.i0[x];
      const b = xs.i1[x];
      const wx = xs.w[x];
      const top = data[r0 + a] + (data[r0 + b] - data[r0 + a]) * wx;
      const bottom = data[r1 + a] + (data[r1 + b] - data[r1 + a]) * wx;
      if (top + (bottom - top) * wy > 0) out[row + x] = 1;
    }
  }
  return { width: original.width, height: original.height, data: out };
}
