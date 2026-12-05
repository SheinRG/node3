import { createMask } from "@/lib/imaging/mask-ops";
import type { BinaryMask } from "@/types/geometry";
import { SamError, type SamBox, type SamPoint, type SamPrompt } from "./protocol";

export interface Size {
  width: number;
  height: number;
}

/** Prompt tensors' data, scaled to the model's resized input (longest side 1024). */
export interface ModelPrompt {
  /** x, y pairs */
  coords: Float32Array;
  labels: BigInt64Array;
  count: number;
  /** x1, y1, x2, y2 or null */
  box: Float32Array | null;
}

const isFinitePoint = (p: SamPoint) => Number.isFinite(p.x) && Number.isFinite(p.y);

/** Orders and clamps a box to the image; null when it has no area. */
export function normalizeBox(box: SamBox, size: Size): SamBox | null {
  if (!box.every(Number.isFinite)) return null;
  const x1 = Math.max(0, Math.min(box[0], box[2]));
  const y1 = Math.max(0, Math.min(box[1], box[3]));
  const x2 = Math.min(size.width, Math.max(box[0], box[2]));
  const y2 = Math.min(size.height, Math.max(box[1], box[3]));
  return x2 - x1 >= 1 && y2 - y1 >= 1 ? [x1, y1, x2, y2] : null;
}

export function boxCenter(box: SamBox): { x: number; y: number } {
  return { x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2 };
}

/**
 * Converts an image-px prompt into model input space. A box without points
 * gets its center as the positive point, because the decoder needs points.
 */
export function toModelPrompt(prompt: SamPrompt, original: Size, reshaped: Size): ModelPrompt {
  const sx = reshaped.width / original.width;
  const sy = reshaped.height / original.height;
  const box = prompt.box ? normalizeBox(prompt.box, original) : null;
  let points = prompt.points.filter(isFinitePoint);
  if (points.length === 0 && box) points = [{ ...boxCenter(box), label: 1 }];
  if (points.length === 0) throw new SamError("decode_failed", "Add at least one point to segment.");

  const coords = new Float32Array(points.length * 2);
  const labels = new BigInt64Array(points.length);
  points.forEach((p, i) => {
    coords[i * 2] = p.x * sx;
    coords[i * 2 + 1] = p.y * sy;
    labels[i] = BigInt(p.label);
  });
  const scaledBox = box ? Float32Array.from([box[0] * sx, box[1] * sy, box[2] * sx, box[3] * sy]) : null;
  return { coords, labels, count: points.length, box: scaledBox };
}

/** Filled rectangle mask, the fallback when SAM cannot refine a detection. */
export function boxToMask(box: SamBox, size: Size): BinaryMask {
  const mask = createMask(size.width, size.height);
  const clean = normalizeBox(box, size);
  if (!clean) return mask;
  const x1 = Math.floor(clean[0]);
  const x2 = Math.ceil(clean[2]);
  for (let y = Math.floor(clean[1]); y < Math.ceil(clean[3]); y++) {
    mask.data.fill(1, y * size.width + x1, y * size.width + x2);
  }
  return mask;
}

/** Zeroes everything outside `box` grown by `margin` (fraction of its size). Mutates `mask`. */
export function clipMaskToBox(mask: BinaryMask, box: SamBox, margin: number): BinaryMask {
  const { width, height, data } = mask;
  const mx = (box[2] - box[0]) * margin;
  const my = (box[3] - box[1]) * margin;
  const x1 = Math.max(0, Math.floor(box[0] - mx));
  const y1 = Math.max(0, Math.floor(box[1] - my));
  const x2 = Math.min(width, Math.ceil(box[2] + mx));
  const y2 = Math.min(height, Math.ceil(box[3] + my));
  for (let y = 0; y < height; y++) {
    const row = y * width;
    if (y < y1 || y >= y2) {
      data.fill(0, row, row + width);
      continue;
    }
    data.fill(0, row, row + x1);
    data.fill(0, row + x2, row + width);
  }
  return mask;
}
