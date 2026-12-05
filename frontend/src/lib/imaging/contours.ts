import type { BinaryMask } from "@/types/geometry";
import type { Point } from "@/types/project";

// Directions on the pixel-corner grid (screen coordinates, y down).
const RIGHT = 0;
const DOWN = 1;
const LEFT = 2;
const UP = 3;
const DIR_X = [1, 0, -1, 0];
const DIR_Y = [0, 1, 0, -1];

/**
 * Traces the outlines of a mask along pixel edges (crack following) and
 * simplifies them with Douglas-Peucker. Vertices sit on pixel corners, so
 * they can be drawn directly in image coordinates.
 *
 * Outer outlines run clockwise on screen, hole outlines counter-clockwise
 * (use the sign of the polygon area to tell them apart). Diagonally touching
 * pixels share one outline (8-connected foreground).
 */
export function traceContours(mask: BinaryMask, simplifyTolerance = 1): Point[][] {
  const edges = buildBoundaryEdges(mask);
  const cornersPerRow = mask.width + 1;
  const contours: Point[][] = [];

  for (let corner = 0; corner < edges.length; corner++) {
    while (edges[corner] !== 0) {
      const loop = traceLoop(edges, cornersPerRow, corner);
      const simplified = simplifyClosedPath(loop, simplifyTolerance);
      // Tiny loops can collapse below a triangle; keep them unsimplified.
      contours.push(simplified.length >= 3 ? simplified : loop);
    }
  }
  return contours;
}

/**
 * For every pixel corner, a bitmask of outgoing boundary edges. Each
 * foreground pixel contributes its sides that face background, oriented
 * clockwise around the pixel so foreground is always on the right.
 */
function buildBoundaryEdges(mask: BinaryMask): Uint8Array {
  const { width, height, data } = mask;
  const cw = width + 1;
  const edges = new Uint8Array(cw * (height + 1));
  const isSet = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < width && y < height && data[y * width + x] !== 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[y * width + x] === 0) continue;
      if (!isSet(x, y - 1)) edges[y * cw + x] |= 1 << RIGHT;
      if (!isSet(x + 1, y)) edges[y * cw + x + 1] |= 1 << DOWN;
      if (!isSet(x, y + 1)) edges[(y + 1) * cw + x + 1] |= 1 << LEFT;
      if (!isSet(x - 1, y)) edges[(y + 1) * cw + x] |= 1 << UP;
    }
  }
  return edges;
}

function lowestDirection(bits: number): number {
  for (let d = 0; d < 4; d++) if (bits & (1 << d)) return d;
  return -1;
}

/** At saddle corners prefer turning left, which joins diagonal pixels. */
function nextDirection(bits: number, incoming: number): number {
  const left = (incoming + 3) & 3;
  if (bits & (1 << left)) return left;
  if (bits & (1 << incoming)) return incoming;
  const right = (incoming + 1) & 3;
  if (bits & (1 << right)) return right;
  return -1;
}

/** Follows unused edges from `start` until the loop closes, consuming them. */
function traceLoop(edges: Uint8Array, cornersPerRow: number, start: number): Point[] {
  const points: Point[] = [];
  let corner = start;
  const firstDir = lowestDirection(edges[start]);
  let dir = firstDir;
  let prevDir = -1;

  while (dir >= 0) {
    // Only keep corners where the direction changes.
    if (dir !== prevDir) {
      points.push({ x: corner % cornersPerRow, y: Math.floor(corner / cornersPerRow) });
    }
    edges[corner] &= ~(1 << dir);
    corner += DIR_X[dir] + DIR_Y[dir] * cornersPerRow;
    prevDir = dir;
    if (corner === start) break;
    dir = nextDirection(edges[corner], dir);
  }
  // The start corner is not a real vertex if the loop passes straight through it.
  if (prevDir === firstDir && points.length > 1) points.shift();
  return points;
}

function distanceToSegmentSq(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSq = dx * dx + dy * dy;
  let t = lengthSq > 0 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = p.x - (a.x + t * dx);
  const ey = p.y - (a.y + t * dy);
  return ex * ex + ey * ey;
}

/**
 * Douglas-Peucker for a closed path (iterative, no recursion). The loop is
 * split at the vertex farthest from the first one, then each half is
 * simplified; index `n` stands for the closing vertex `points[0]`.
 */
export function simplifyClosedPath(points: readonly Point[], tolerance: number): Point[] {
  const n = points.length;
  if (n <= 3 || tolerance <= 0) return points.slice();

  let far = 0;
  let farDist = -1;
  for (let i = 1; i < n; i++) {
    const dx = points[i].x - points[0].x;
    const dy = points[i].y - points[0].y;
    if (dx * dx + dy * dy > farDist) {
      farDist = dx * dx + dy * dy;
      far = i;
    }
  }

  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[far] = 1;
  const toleranceSq = tolerance * tolerance;
  const stack: number[] = [0, far, far, n];

  while (stack.length > 0) {
    const end = stack.pop() as number;
    const begin = stack.pop() as number;
    const a = points[begin];
    const b = points[end % n];
    let maxDist = -1;
    let index = -1;
    for (let i = begin + 1; i < end; i++) {
      const d = distanceToSegmentSq(points[i], a, b);
      if (d > maxDist) {
        maxDist = d;
        index = i;
      }
    }
    if (index >= 0 && maxDist > toleranceSq) {
      keep[index] = 1;
      stack.push(begin, index, index, end);
    }
  }

  return points.filter((_, i) => keep[i] === 1);
}
