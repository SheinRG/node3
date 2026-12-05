import type { Corners, Point } from "@/types/project";
import { nonNegative } from "./math";

/**
 * Estimates the real-world width/height ratio of the facade rectangle from
 * its 4 image corners, using the single-view rectangle method of
 * Zhang & He, "Whiteboard scanning and image enhancement" (2007).
 *
 * Model: pinhole camera, square pixels, principal point at the image centre.
 * With corners m1 = TL, m2 = TR, m3 = BL, m4 = BR (homogeneous, centred on
 * the principal point):
 *   k2 = ((m1 × m4) · m3) / ((m2 × m4) · m3)
 *   k3 = ((m1 × m4) · m2) / ((m3 × m4) · m2)
 *   n2 = k2·m2 − m1   (∝ K · facade x-axis)
 *   n3 = k3·m3 − m1   (∝ K · facade y-axis)
 * Orthogonality of the two axes gives the focal length
 *   f² = −(n2x·n3x + n2y·n3y) / (n2z·n3z)
 * and the aspect ratio is |K⁻¹ n2| / |K⁻¹ n3| with K = diag(f, f, 1).
 *
 * Estimating f needs both vanishing points. When a pair of edges is nearly
 * parallel (e.g. a level camera only turned sideways) that vanishing point is
 * near infinity and a few pixels of corner error swing f wildly, so we return
 * null and the caller falls back to averaged edge lengths. Simulations with
 * ±4 to ±16 px corner noise showed this gate never does worse than the
 * fallback in the tail while roughly halving the mean aspect error.
 * A known focal length (e.g. from EXIF) avoids the vanishing points entirely.
 */

export type AspectMethod = "vanishing-points" | "known-focal" | "edge-average" | "none";

export interface AspectEstimate {
  /** real width / real height of the facade rectangle */
  ratio: number;
  method: "vanishing-points" | "known-focal";
  focalPx: number;
}

export interface AspectOptions {
  /** focal length in px if known; see focalPxFrom35mm() */
  knownFocalPx?: number;
  /** override of MIN_CONVERGENCE_DEG (tests / tuning) */
  minConvergenceDeg?: number;
}

/** Both pairs of opposite edges must converge by at least this much to estimate f. */
export const MIN_CONVERGENCE_DEG = 4;
/** Focal lengths outside this range (× image diagonal) are treated as noise. */
const FOCAL_RANGE_PER_DIAGONAL = { min: 0.25, max: 4 } as const;
/** Reject corrections that change the naive edge ratio by more than 3×. */
const MAX_CORRECTION = 3;

/** Focal length in px from the EXIF 35 mm-equivalent focal length (36×24 mm diagonal ≈ 43.27 mm). */
export function focalPxFrom35mm(focal35mm: number, imageSize: { width: number; height: number }): number {
  return (nonNegative(focal35mm) / 43.27) * Math.hypot(imageSize.width, imageSize.height);
}

type Vec3 = readonly [number, number, number];

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const combine = (k: number, a: Vec3, b: Vec3): Vec3 => [k * a[0] - b[0], k * a[1] - b[1], k * a[2] - b[2]];

function angleBetweenDeg(a1: Point, a2: Point, b1: Point, b2: Point): number {
  const [ax, ay, bx, by] = [a2.x - a1.x, a2.y - a1.y, b2.x - b1.x, b2.y - b1.y];
  return (Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) * 180) / Math.PI;
}

/** Smaller of the two angles between opposite edges (top vs bottom, left vs right). */
function minEdgeConvergenceDeg([tl, tr, br, bl]: Corners): number {
  return Math.min(angleBetweenDeg(tl, tr, bl, br), angleBetweenDeg(tl, bl, tr, br));
}

function estimateFocal(n2: Vec3, n3: Vec3, diagonal: number): number | null {
  const denom = n2[2] * n3[2];
  if (Math.abs(denom) < 1e-12) return null;
  const f2 = -(n2[0] * n3[0] + n2[1] * n3[1]) / denom;
  if (!(f2 > 0)) return null;
  const f = Math.sqrt(f2);
  const { min, max } = FOCAL_RANGE_PER_DIAGONAL;
  return f >= min * diagonal && f <= max * diagonal ? f : null;
}

/** |K⁻¹ n|² with K = diag(f, f, 1) (coordinates already centred). */
function metricLengthSq(n: Vec3, f: number): number {
  return (n[0] * n[0] + n[1] * n[1]) / (f * f) + n[2] * n[2];
}

/** Naive width/height ratio from the averaged opposite edge lengths. */
export function edgeAverageRatio([tl, tr, br, bl]: Corners): number {
  const width = Math.hypot(tr.x - tl.x, tr.y - tl.y) + Math.hypot(br.x - bl.x, br.y - bl.y);
  const height = Math.hypot(bl.x - tl.x, bl.y - tl.y) + Math.hypot(br.x - tr.x, br.y - tr.y);
  return width / height;
}

/** Returns null when no trustworthy estimate exists (caller falls back to edge averages). */
export function estimateFacadeAspect(
  corners: Corners,
  imageSize: { width: number; height: number },
  options: AspectOptions = {},
): AspectEstimate | null {
  const diagonal = Math.hypot(imageSize.width, imageSize.height);
  if (!(diagonal > 0)) return null;
  const [u0, v0] = [imageSize.width / 2, imageSize.height / 2];
  const [tl, tr, br, bl] = corners;
  const h = (p: Point): Vec3 => [p.x - u0, p.y - v0, 1];
  const [m1, m2, m3, m4] = [h(tl), h(tr), h(bl), h(br)];

  const m1xm4 = cross(m1, m4);
  const n2 = combine(dot(m1xm4, m3) / dot(cross(m2, m4), m3), m2, m1);
  const n3 = combine(dot(m1xm4, m2) / dot(cross(m3, m4), m2), m3, m1);
  if (![...n2, ...n3].every(Number.isFinite)) return null;

  const known = nonNegative(options.knownFocalPx);
  const minConvergence = options.minConvergenceDeg ?? MIN_CONVERGENCE_DEG;
  let focalPx: number | null = known > 0 ? known : null;
  if (focalPx === null && minEdgeConvergenceDeg(corners) >= minConvergence) {
    focalPx = estimateFocal(n2, n3, diagonal);
  }
  if (focalPx === null) return null;

  const ratio = Math.sqrt(metricLengthSq(n2, focalPx) / metricLengthSq(n3, focalPx));
  const correction = ratio / edgeAverageRatio(corners);
  if (!Number.isFinite(correction) || correction > MAX_CORRECTION || correction < 1 / MAX_CORRECTION) {
    return null;
  }
  return { ratio, method: known > 0 ? "known-focal" : "vanishing-points", focalPx };
}
