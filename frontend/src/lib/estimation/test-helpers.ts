/** Helpers shared by the estimation unit tests (not used by app code). */
import type { BinaryMask } from "@/types/geometry";
import type { Point } from "@/types/project";

/** Mask with an axis-aligned block of 1s: x in [x0, x1), y in [y0, y1). */
export function rectMask(
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): BinaryMask {
  const data = new Uint8Array(width * height);
  for (let y = Math.max(0, y0); y < Math.min(height, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(width, x1); x++) data[y * width + x] = 1;
  }
  return { width, height, data };
}

/** Rasterises a polygon: a pixel is inside when its centre is (even-odd rule). */
export function polygonMask(width: number, height: number, poly: readonly Point[]): BinaryMask {
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const py = y + 0.5;
    for (let x = 0; x < width; x++) {
      const px = x + 0.5;
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i];
        const b = poly[j];
        if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) {
          inside = !inside;
        }
      }
      if (inside) data[y * width + x] = 1;
    }
  }
  return { width, height, data };
}

export function countOnes(mask: BinaryMask): number {
  let n = 0;
  for (const v of mask.data) if (v !== 0) n++;
  return n;
}

/**
 * Pinhole camera looking at a facade in the world plane Z = 0 (X right,
 * Y down, units: ft). Returns image px of world points.
 */
export function makeCamera(opts: {
  focalPx: number;
  imageWidth: number;
  imageHeight: number;
  yawDeg: number;
  pitchDeg: number;
  distance: number;
}) {
  const yaw = (opts.yawDeg * Math.PI) / 180;
  const pitch = (opts.pitchDeg * Math.PI) / 180;
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  return (X: number, Y: number): Point => {
    // rotate about the vertical axis (yaw), then about the horizontal axis (pitch)
    const x1 = cy * X;
    const z1 = -sy * X;
    const y2 = cp * Y - sp * z1;
    const z2 = sp * Y + cp * z1 + opts.distance;
    return {
      x: (opts.focalPx * x1) / z2 + opts.imageWidth / 2,
      y: (opts.focalPx * y2) / z2 + opts.imageHeight / 2,
    };
  };
}
