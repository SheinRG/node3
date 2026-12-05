import { IDENTITY_MAT3, type Mat3 } from "@/types/geometry";
import type { Corners, Point } from "@/types/project";
import { type AspectMethod, estimateFacadeAspect } from "./aspect";
import { HomographyError } from "./errors";
import { solveLinearSystem } from "./linear-solve";
import { multiplyMat3, normalizeMat3, toMat3 } from "./mat3";

export { HomographyError } from "./errors";
export {
  applyHomography,
  determinantMat3,
  invertMat3,
  isIdentityMat3,
  jacobianDet,
  multiplyMat3,
} from "./mat3";

export type Quad = readonly [Point, Point, Point, Point];

interface NormalizedQuad {
  points: Point[];
  /** similarity that maps original -> normalised coordinates */
  T: Mat3;
  /** its inverse */
  Tinv: Mat3;
}

const TOLERANCE = 1e-9;

/**
 * Hartley normalisation: centroid to the origin, mean distance √2. This keeps
 * the 8x8 system well conditioned for pixel coordinates in the thousands, and
 * makes the degeneracy checks scale independent.
 */
function normalizeQuad(quad: readonly Point[], label: string): NormalizedQuad {
  if (quad.length !== 4 || !quad.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))) {
    throw new HomographyError(`The ${label} needs exactly 4 finite points`);
  }
  const cx = quad.reduce((s, p) => s + p.x, 0) / 4;
  const cy = quad.reduce((s, p) => s + p.y, 0) / 4;
  const meanDist = quad.reduce((s, p) => s + Math.hypot(p.x - cx, p.y - cy), 0) / 4;
  if (!(meanDist > 0)) throw new HomographyError(`The ${label} points are all identical`);

  const s = Math.SQRT2 / meanDist;
  const points = quad.map((p) => ({ x: (p.x - cx) * s, y: (p.y - cy) * s }));
  assertNonDegenerate(points, label);
  return {
    points,
    T: [s, 0, -s * cx, 0, s, -s * cy, 0, 0, 1],
    Tinv: [1 / s, 0, cx, 0, 1 / s, cy, 0, 0, 1],
  };
}

function assertNonDegenerate(p: readonly Point[], label: string): void {
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      if (Math.hypot(p[i].x - p[j].x, p[i].y - p[j].y) < TOLERANCE) {
        throw new HomographyError(`Two ${label} points are at the same position`);
      }
    }
  }
  const triples = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]] as const;
  for (const [a, b, c] of triples) {
    const crossZ =
      (p[b].x - p[a].x) * (p[c].y - p[a].y) - (p[b].y - p[a].y) * (p[c].x - p[a].x);
    if (Math.abs(crossZ) < TOLERANCE) {
      throw new HomographyError(`Three ${label} points lie on one straight line`);
    }
  }
}

/**
 * Direct Linear Transform with h8 = 1. Each correspondence (x, y) -> (u, v)
 * gives two linear equations in h0..h7:
 *   h0·x + h1·y + h2 − h6·x·u − h7·y·u = u
 *   h3·x + h4·y + h5 − h6·x·v − h7·y·v = v
 */
function buildDltSystem(src: readonly Point[], dst: readonly Point[]) {
  const matrix: number[][] = [];
  const rhs: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: u, y: v } = dst[i];
    matrix.push([x, y, 1, 0, 0, 0, -x * u, -y * u]);
    rhs.push(u);
    matrix.push([0, 0, 0, x, y, 1, -x * v, -y * v]);
    rhs.push(v);
  }
  return { matrix, rhs };
}

/** Homography H with H·src[i] ~ dst[i]. Throws HomographyError on degenerate input. */
export function computeHomography(src: Quad, dst: Quad): Mat3 {
  const s = normalizeQuad(src, "source");
  const d = normalizeQuad(dst, "destination");
  const { matrix, rhs } = buildDltSystem(s.points, d.points);
  const h = solveLinearSystem(matrix, rhs);
  if (!h) throw new HomographyError("The points do not define a unique perspective mapping");

  // Undo the normalisation: H = Tdst⁻¹ · Hn · Tsrc
  const Hn = toMat3([...h, 1]);
  const H = normalizeMat3(multiplyMat3(d.Tinv, multiplyMat3(Hn, s.T)));
  if (!H.every(Number.isFinite)) throw new HomographyError("Perspective mapping is not finite");
  return H;
}

/** True when the 4 points (in order) form a strictly convex quadrilateral. */
export function isConvexQuad(q: readonly Point[]): boolean {
  if (q.length !== 4) return false;
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i];
    const b = q[(i + 1) % 4];
    const c = q[(i + 2) % 4];
    const crossZ = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (!Number.isFinite(crossZ) || crossZ === 0) return false;
    if (sign === 0) sign = Math.sign(crossZ);
    else if (Math.sign(crossZ) !== sign) return false;
  }
  return true;
}

export interface FacadeRectification {
  /** maps IMAGE px -> RECTIFIED facade px */
  H: Mat3;
  rectWidth: number;
  rectHeight: number;
  /** how the rectangle's width/height ratio was chosen */
  aspectMethod: AspectMethod;
  /** focal length (px) used for the aspect estimate, null if none */
  focalPx: number | null;
}

export interface ImageSize {
  width: number;
  height: number;
}

/**
 * Homography that maps the 4 facade corners (TL, TR, BR, BL) onto an
 * axis-aligned rectangle (0,0),(W,0),(W,H),(0,H). H keeps the average height
 * of the vertical edges; W follows from the estimated true aspect ratio
 * (see aspect.ts), falling back to the averaged horizontal edges.
 * Only the ratio matters for areas: absolute scale comes from the reference.
 * Returns identity + image size when `corners` is null.
 * Throws HomographyError for crossing / degenerate corners.
 */
export function facadeHomography(
  corners: Corners | null,
  imageSize: ImageSize,
  options: { knownFocalPx?: number } = {},
): FacadeRectification {
  if (!corners) {
    return {
      H: IDENTITY_MAT3,
      rectWidth: imageSize.width,
      rectHeight: imageSize.height,
      aspectMethod: "none",
      focalPx: null,
    };
  }
  if (!isConvexQuad(corners)) {
    throw new HomographyError("The four facade corners must form a convex shape without crossing edges");
  }
  const [tl, tr, br, bl] = corners;
  const edgeWidth = (Math.hypot(tr.x - tl.x, tr.y - tl.y) + Math.hypot(br.x - bl.x, br.y - bl.y)) / 2;
  const rectHeight = (Math.hypot(bl.x - tl.x, bl.y - tl.y) + Math.hypot(br.x - tr.x, br.y - tr.y)) / 2;
  const aspect = estimateFacadeAspect(corners, imageSize, { knownFocalPx: options.knownFocalPx });
  const rectWidth = aspect ? rectHeight * aspect.ratio : edgeWidth;

  const H = computeHomography(corners, [
    { x: 0, y: 0 },
    { x: rectWidth, y: 0 },
    { x: rectWidth, y: rectHeight },
    { x: 0, y: rectHeight },
  ]);
  return {
    H,
    rectWidth,
    rectHeight,
    aspectMethod: aspect ? aspect.method : "edge-average",
    focalPx: aspect ? aspect.focalPx : null,
  };
}
