import type { Mat3 } from "@/types/geometry";
import type { Point } from "@/types/project";
import { HomographyError } from "./errors";

/** Builds a Mat3 from 9 row-major values. */
export function toMat3(values: readonly number[]): Mat3 {
  if (values.length !== 9) {
    throw new RangeError("A 3x3 matrix needs exactly 9 values");
  }
  const [a, b, c, d, e, f, g, h, i] = values;
  return [a, b, c, d, e, f, g, h, i];
}

export function determinantMat3(m: Mat3): number {
  const [a, b, c, d, e, f, g, h, i] = m;
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}

/** Matrix product a · b (apply b first, then a). */
export function multiplyMat3(a: Mat3, b: Mat3): Mat3 {
  const out: number[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      out.push(
        a[row * 3] * b[col] +
          a[row * 3 + 1] * b[3 + col] +
          a[row * 3 + 2] * b[6 + col],
      );
    }
  }
  return toMat3(out);
}

function maxAbs(m: Mat3): number {
  return Math.max(...m.map(Math.abs));
}

/** Inverse via the adjugate. Throws HomographyError when (numerically) singular. */
export function invertMat3(m: Mat3): Mat3 {
  const [a, b, c, d, e, f, g, h, i] = m;
  const c00 = e * i - f * h;
  const c01 = f * g - d * i;
  const c02 = d * h - e * g;
  const det = a * c00 + b * c01 + c * c02;
  const scale = maxAbs(m);
  if (!Number.isFinite(det) || Math.abs(det) <= 1e-12 * scale ** 3) {
    throw new HomographyError("Matrix is singular and cannot be inverted");
  }
  return toMat3([
    c00 / det,
    (c * h - b * i) / det,
    (b * f - c * e) / det,
    c01 / det,
    (a * i - c * g) / det,
    (c * d - a * f) / det,
    c02 / det,
    (b * g - a * h) / det,
    (a * e - b * d) / det,
  ]);
}

/**
 * Scales a homography so h8 = 1 (the usual convention). A projective matrix
 * is only defined up to scale, so this never changes the mapping. If h8 is ~0
 * the matrix is scaled by its largest entry instead.
 */
export function normalizeMat3(m: Mat3): Mat3 {
  const largest = maxAbs(m);
  const divisor = Math.abs(m[8]) > 1e-12 * largest ? m[8] : largest;
  if (divisor === 0 || !Number.isFinite(divisor)) return m;
  return toMat3(m.map((v) => v / divisor));
}

export function isIdentityMat3(m: Mat3, tolerance = 1e-12): boolean {
  const n = normalizeMat3(m);
  return n.every((v, idx) => Math.abs(v - (idx % 4 === 0 ? 1 : 0)) <= tolerance);
}

/**
 * Maps an image point through H. Points on the "horizon" line (w = 0) map to
 * infinity and come back as non-finite numbers; callers must not rely on them.
 */
export function applyHomography(H: Mat3, p: Point): Point {
  const [h0, h1, h2, h3, h4, h5, h6, h7, h8] = H;
  const w = h6 * p.x + h7 * p.y + h8;
  return {
    x: (h0 * p.x + h1 * p.y + h2) / w,
    y: (h3 * p.x + h4 * p.y + h5) / w,
  };
}

/**
 * Determinant of the Jacobian of the projective map at (x, y): the local
 * area scale factor (rectified px² per image px²).
 *
 * With u = a/w, v = b/w, where a = h0·x + h1·y + h2, b = h3·x + h4·y + h5 and
 * w = h6·x + h7·y + h8, expanding ∂(u, v)/∂(x, y) and collecting terms gives
 * the closed form
 *
 *     det J(x, y) = det(H) / w³
 *
 * It is invariant to the overall scale of H (det scales by s³, w³ by s³).
 * For H = identity it is exactly 1 everywhere.
 */
export function jacobianDet(H: Mat3, x: number, y: number): number {
  const w = H[6] * x + H[7] * y + H[8];
  return determinantMat3(H) / (w * w * w);
}
