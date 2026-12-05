import type { BinaryMask, Mat3 } from "@/types/geometry";
import { determinantMat3 } from "./mat3";

/** Number of rows actually backed by data (guards truncated or malformed buffers). */
function usableRows(mask: BinaryMask): number {
  if (!(mask.width > 0) || !(mask.height > 0)) return 0;
  return Math.min(Math.floor(mask.height), Math.floor(mask.data.length / mask.width));
}

/** |det J_H| = |det(H) / w³| for one pixel; 0 for pixels mapped to infinity. */
function jacobianWeight(det: number, w: number): number {
  const weight = Math.abs(det / (w * w * w));
  return Number.isFinite(weight) ? weight : 0;
}

/**
 * Σ |det J_H(x + ½, y + ½)| over the pixels where `inside(index)` is true.
 * Since det J = det(H) / w³ and w = h6·x + h7·y + h8 is linear, each pixel
 * costs a multiply-add plus one division. Affine maps (h6 = h7 = 0) have a
 * constant weight, so the result is count × weight (exact for identity).
 */
function integrate(width: number, rows: number, H: Mat3, inside: (index: number) => boolean): number {
  const det = determinantMat3(H);
  const [, , , , , , h6, h7, h8] = H;

  if (h6 === 0 && h7 === 0) {
    let count = 0;
    for (let i = 0, n = width * rows; i < n; i++) if (inside(i)) count++;
    return count === 0 ? 0 : count * jacobianWeight(det, h8);
  }

  let total = 0;
  for (let y = 0; y < rows; y++) {
    const rowW = h7 * (y + 0.5) + h8;
    const offset = y * width;
    for (let x = 0; x < width; x++) {
      if (inside(offset + x)) total += jacobianWeight(det, h6 * (x + 0.5) + rowW);
    }
  }
  return total;
}

/** Area of a mask in RECTIFIED px². Identity H returns the exact pixel count. */
export function maskAreaRectPx(mask: BinaryMask, H: Mat3): number {
  const { data, width } = mask;
  return integrate(width, usableRows(mask), H, (i) => data[i] !== 0);
}

/** Copies `mask` into a width × height frame (cropping or zero-padding). */
function alignMask(mask: BinaryMask, width: number, height: number): BinaryMask {
  const data = new Uint8Array(width * height);
  const rows = Math.min(height, usableRows(mask));
  const cols = Math.min(width, mask.width);
  for (let y = 0; y < rows; y++) {
    data.set(mask.data.subarray(y * mask.width, y * mask.width + cols), y * width);
  }
  return { width, height, data };
}

function sameFrame(a: BinaryMask, b: BinaryMask): boolean {
  return a.width === b.width && a.height === b.height && a.data.length === b.data.length;
}

/** Rectified area (px²) of the intersection a ∩ b only. */
export function overlapAreaRectPx(a: BinaryMask, b: BinaryMask, H: Mat3): number {
  const other = sameFrame(a, b) ? b : alignMask(b, a.width, a.height);
  const { data: da, width } = a;
  const db = other.data;
  const rows = Math.min(usableRows(a), usableRows(other));
  return integrate(width, rows, H, (i) => da[i] !== 0 && db[i] !== 0);
}

/** Pixel-wise OR of masks, in the frame of the first one. Null for an empty list. */
export function unionMasks(masks: readonly BinaryMask[]): BinaryMask | null {
  if (masks.length === 0) return null;
  const { width, height } = masks[0];
  const out = new Uint8Array(width * height);
  for (const mask of masks) {
    const src = sameFrame(mask, masks[0]) ? mask.data : alignMask(mask, width, height).data;
    const n = Math.min(out.length, src.length);
    for (let i = 0; i < n; i++) if (src[i] !== 0) out[i] = 1;
  }
  return { width, height, data: out };
}

function rectifiedU(H: Mat3, x: number, y: number): number {
  return (H[0] * x + H[1] * y + H[2]) / (H[6] * x + H[7] * y + H[8]);
}

/**
 * Width of the mask along the rectified horizontal axis (px): max u − min u
 * over the mask's pixel squares. Along an image row u is monotonic (a
 * linear-fractional function of x), so only the outer corners of the
 * leftmost and rightmost pixel of each row need evaluating.
 */
export function rectifiedHorizontalExtentPx(mask: BinaryMask, H: Mat3): number {
  const { data, width } = mask;
  const rows = usableRows(mask);
  let minU = Infinity;
  let maxU = -Infinity;
  for (let y = 0; y < rows; y++) {
    const offset = y * width;
    let first = 0;
    while (first < width && data[offset + first] === 0) first++;
    if (first === width) continue;
    let last = width - 1;
    while (data[offset + last] === 0) last--;
    for (const [x, yy] of [[first, y], [first, y + 1], [last + 1, y], [last + 1, y + 1]]) {
      const u = rectifiedU(H, x, yy);
      if (!Number.isFinite(u)) continue;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
    }
  }
  return maxU > minU ? maxU - minU : 0;
}
