import type { BinaryMask } from "@/types/geometry";
import type { Point } from "@/types/project";
import { createMask, type PixelRect } from "./mask-core";

/**
 * Rasterizes a closed polygon with the even-odd rule, sampling at pixel
 * centers: pixel (x, y) is inside when (x + 0.5, y + 0.5) is inside.
 */
export function rasterizePolygon(
  points: readonly Point[],
  width: number,
  height: number,
): BinaryMask {
  const mask = createMask(width, height);
  const n = points.length;
  if (n < 3) return mask;

  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const yStart = Math.max(0, Math.floor(minY));
  const yEnd = Math.min(height - 1, Math.ceil(maxY));
  const crossings = new Float64Array(n);

  for (let y = yStart; y <= yEnd; y++) {
    const sampleY = y + 0.5;
    let count = 0;

    for (let i = 0; i < n; i++) {
      const a = points[i];
      const b = points[(i + 1) % n];
      // Half-open rule so a vertex exactly on the scanline is counted once.
      if (a.y <= sampleY !== b.y <= sampleY) {
        crossings[count++] = a.x + ((sampleY - a.y) * (b.x - a.x)) / (b.y - a.y);
      }
    }

    const sorted = crossings.subarray(0, count).sort();
    const row = y * width;
    for (let k = 0; k + 1 < count; k += 2) {
      // Pixels whose center lies in [left, right).
      const xFrom = Math.max(0, Math.ceil(sorted[k] - 0.5));
      const xTo = Math.min(width, Math.ceil(sorted[k + 1] - 0.5));
      if (xTo > xFrom) mask.data.fill(1, row + xFrom, row + xTo);
    }
  }

  return mask;
}

/**
 * Brush / eraser: sets every pixel whose center is within `radius` of the
 * segment `from -> to` (a capsule, i.e. circles stamped continuously along
 * the stroke) to `value`.
 *
 * Mutates `mask` in place because it runs on every pointer move; clone the
 * mask first if the previous state is needed for undo. Returns the touched
 * rectangle (useful for partial redraws), or null if nothing was in bounds.
 */
export function paintStroke(
  mask: BinaryMask,
  from: Point,
  to: Point,
  radius: number,
  value: 0 | 1,
): PixelRect | null {
  const { width, height, data } = mask;
  const r = Math.max(radius, 0.75);
  const x0 = Math.max(0, Math.floor(Math.min(from.x, to.x) - r));
  const y0 = Math.max(0, Math.floor(Math.min(from.y, to.y) - r));
  const x1 = Math.min(width - 1, Math.ceil(Math.max(from.x, to.x) + r));
  const y1 = Math.min(height - 1, Math.ceil(Math.max(from.y, to.y) + r));
  if (x0 > x1 || y0 > y1) return null;

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSq = dx * dx + dy * dy;
  const rSq = r * r;

  for (let y = y0; y <= y1; y++) {
    const py = y + 0.5;
    const row = y * width;
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5;
      // Closest point on the segment, parameterized by t in [0, 1].
      let t = lengthSq > 0 ? ((px - from.x) * dx + (py - from.y) * dy) / lengthSq : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = px - (from.x + t * dx);
      const ey = py - (from.y + t * dy);
      if (ex * ex + ey * ey <= rSq) data[row + x] = value;
    }
  }

  return { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}
