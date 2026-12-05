import type { BinaryMask } from "@/types/geometry";

/** Axis-aligned pixel rectangle; `x + width` / `y + height` are exclusive. */
export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function createMask(width: number, height: number): BinaryMask {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new RangeError(`Invalid mask size ${width}x${height}`);
  }
  return { width, height, data: new Uint8Array(width * height) };
}

export function cloneMask(mask: BinaryMask): BinaryMask {
  return { width: mask.width, height: mask.height, data: mask.data.slice() };
}

export function assertSameSize(
  a: { width: number; height: number },
  b: { width: number; height: number },
): void {
  if (a.width !== b.width || a.height !== b.height) {
    throw new RangeError(
      `Size mismatch: ${a.width}x${a.height} vs ${b.width}x${b.height}`,
    );
  }
}

export function maskPixelCount(mask: BinaryMask): number {
  const { data } = mask;
  let count = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] !== 0) count++;
  }
  return count;
}

/** Tight bounding box of the set pixels, or null for an empty mask. */
export function maskBoundingBox(mask: BinaryMask): PixelRect | null {
  const { width, height, data } = mask;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (data[row + x] === 0) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      maxY = y;
    }
  }

  if (maxX < 0) return null;
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/** A AND B (new mask). */
export function intersectMasks(a: BinaryMask, b: BinaryMask): BinaryMask {
  assertSameSize(a, b);
  const out = createMask(a.width, a.height);
  const da = a.data;
  const db = b.data;
  for (let i = 0; i < da.length; i++) {
    if (da[i] !== 0 && db[i] !== 0) out.data[i] = 1;
  }
  return out;
}

/** A OR B (new mask). */
export function unionMasks(a: BinaryMask, b: BinaryMask): BinaryMask {
  assertSameSize(a, b);
  const out = createMask(a.width, a.height);
  const da = a.data;
  const db = b.data;
  for (let i = 0; i < da.length; i++) {
    if (da[i] !== 0 || db[i] !== 0) out.data[i] = 1;
  }
  return out;
}

/** A AND NOT B (new mask). */
export function subtractMasks(a: BinaryMask, b: BinaryMask): BinaryMask {
  assertSameSize(a, b);
  const out = createMask(a.width, a.height);
  const da = a.data;
  const db = b.data;
  for (let i = 0; i < da.length; i++) {
    if (da[i] !== 0 && db[i] === 0) out.data[i] = 1;
  }
  return out;
}

/** Union of any number of same-sized masks, or null when the list is empty. */
export function unionAll(masks: readonly BinaryMask[]): BinaryMask | null {
  if (masks.length === 0) return null;
  const out = cloneMask(masks[0]);
  for (let m = 1; m < masks.length; m++) {
    assertSameSize(out, masks[m]);
    const src = masks[m].data;
    for (let i = 0; i < src.length; i++) {
      if (src[i] !== 0) out.data[i] = 1;
    }
  }
  return out;
}
