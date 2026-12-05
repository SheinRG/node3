import type { BinaryMask } from "@/types/geometry";
import type { Point } from "@/types/project";

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function boundingBox({ width, height, data }: BinaryMask): Box | null {
  const box = { x0: width, y0: height, x1: -1, y1: -1 };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[y * width + x] === 0) continue;
      if (x < box.x0) box.x0 = x;
      if (x > box.x1) box.x1 = x;
      if (y < box.y0) box.y0 = y;
      if (y > box.y1) box.y1 = y;
    }
  }
  return box.x1 < 0 ? null : box;
}

/** Chamfer distance to the nearest background pixel, on the box padded by 1 px. */
function distanceField(mask: BinaryMask, box: Box, w: number, h: number): Float32Array {
  const dist = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (mask.data[(y + box.y0 - 1) * mask.width + x + box.x0 - 1] !== 0) dist[y * w + x] = Infinity;
    }
  }
  const D = Math.SQRT2;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (dist[i] === 0) continue;
      dist[i] = Math.min(dist[i], dist[i - 1] + 1, dist[i - w] + 1, dist[i - w - 1] + D, dist[i - w + 1] + D);
    }
  }
  for (let y = h - 2; y >= 1; y--) {
    for (let x = w - 2; x >= 1; x--) {
      const i = y * w + x;
      if (dist[i] === 0) continue;
      dist[i] = Math.min(dist[i], dist[i + 1] + 1, dist[i + w] + 1, dist[i + w + 1] + D, dist[i + w - 1] + D);
    }
  }
  return dist;
}

/**
 * Where to put a region's number on the map: among the most "inside" pixels
 * (largest distance to the mask edge), the one nearest their middle. Unlike
 * the centroid it always lands on the region, even for L-shapes and rings.
 * Returns a pixel centre in image coordinates, or null for an empty mask.
 */
export function maskLabelPoint(mask: BinaryMask): Point | null {
  const box = boundingBox(mask);
  if (!box) return null;
  const w = box.x1 - box.x0 + 3;
  const h = box.y1 - box.y0 + 3;
  const dist = distanceField(mask, box, w, h);

  let best = 0;
  for (const d of dist) if (d > best) best = d;
  const threshold = Math.max(best - 1, best * 0.85);

  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let i = 0; i < dist.length; i++) {
    if (dist[i] < threshold) continue;
    sx += i % w;
    sy += Math.floor(i / w);
    n++;
  }
  const mx = sx / n;
  const my = sy / n;

  let pick = -1;
  let pickDist = Infinity;
  for (let i = 0; i < dist.length; i++) {
    if (dist[i] < threshold) continue;
    const d = (i % w - mx) ** 2 + (Math.floor(i / w) - my) ** 2;
    if (d < pickDist) {
      pickDist = d;
      pick = i;
    }
  }
  return { x: (pick % w) + box.x0 - 1 + 0.5, y: Math.floor(pick / w) + box.y0 - 1 + 0.5 };
}
