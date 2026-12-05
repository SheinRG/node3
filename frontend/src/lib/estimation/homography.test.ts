import { describe, expect, it } from "vitest";
import { IDENTITY_MAT3, type Mat3 } from "@/types/geometry";
import type { Point } from "@/types/project";
import {
  HomographyError,
  applyHomography,
  computeHomography,
  determinantMat3,
  invertMat3,
  isConvexQuad,
  isIdentityMat3,
  jacobianDet,
  multiplyMat3,
  type Quad,
} from "./homography";
import { normalizeMat3 } from "./mat3";

const square: Quad = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

function expectMatClose(a: Mat3, b: Mat3, tol: number) {
  a.forEach((v, i) => expect(Math.abs(v - b[i])).toBeLessThan(tol));
}

function expectPointClose(a: Point, b: Point, tol: number) {
  expect(Math.abs(a.x - b.x)).toBeLessThan(tol);
  expect(Math.abs(a.y - b.y)).toBeLessThan(tol);
}

function catchError(fn: () => unknown): unknown {
  try {
    fn();
  } catch (err) {
    return err;
  }
  return null;
}

describe("computeHomography", () => {
  it("returns identity when source and destination are the same", () => {
    expectMatClose(computeHomography(square, square), IDENTITY_MAT3, 1e-12);
    const photoQuad: Quad = [
      { x: 120, y: 80 },
      { x: 1480, y: 140 },
      { x: 1400, y: 1100 },
      { x: 200, y: 1150 },
    ];
    expectMatClose(computeHomography(photoQuad, photoQuad), IDENTITY_MAT3, 1e-9);
  });

  it("maps four known image corners exactly onto a rectangle", () => {
    const src: Quad = [
      { x: 312, y: 145 },
      { x: 1288, y: 210 },
      { x: 1240, y: 1020 },
      { x: 355, y: 1105 },
    ];
    const dst: Quad = [
      { x: 0, y: 0 },
      { x: 900, y: 0 },
      { x: 900, y: 600 },
      { x: 0, y: 600 },
    ];
    const H = computeHomography(src, dst);
    src.forEach((p, i) => expectPointClose(applyHomography(H, p), dst[i], 1e-8));
    expect(H[8]).toBe(1);
  });

  it("recovers a known projective matrix from 4 correspondences", () => {
    const known: Mat3 = [1.2, 0.1, 5, 0.05, 0.9, -3, 0.0004, -0.0002, 1];
    const src: Quad = [
      { x: 10, y: 20 },
      { x: 800, y: 40 },
      { x: 760, y: 590 },
      { x: 30, y: 610 },
    ];
    const dst = src.map((p) => applyHomography(known, p)) as unknown as Quad;
    expectMatClose(computeHomography(src, dst), known, 1e-9);
  });

  it("round-trips points through H and its inverse within 1e-6", () => {
    const src: Quad = [
      { x: 100, y: 50 },
      { x: 900, y: 120 },
      { x: 880, y: 700 },
      { x: 140, y: 760 },
    ];
    const H = computeHomography(src, square);
    const Hinv = invertMat3(H);
    expectMatClose(normalizeMat3(multiplyMat3(H, Hinv)), IDENTITY_MAT3, 1e-9);
    const samples = [{ x: 0, y: 0 }, { x: 512.25, y: 333.5 }, { x: 1599, y: 1199 }, { x: 140, y: 760 }];
    for (const p of samples) {
      expectPointClose(applyHomography(Hinv, applyHomography(H, p)), p, 1e-6);
    }
  });

  it("throws a typed HomographyError when three source points are collinear", () => {
    const collinear: Quad = [
      { x: 0, y: 0 },
      { x: 50, y: 50 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ];
    const err = catchError(() => computeHomography(collinear, square));
    expect(err).toBeInstanceOf(HomographyError);
    expect(err).toBeInstanceOf(Error);
    expect((err as HomographyError).code).toBe("DEGENERATE");
    expect((err as HomographyError).name).toBe("HomographyError");
  });

  it("throws for collinear destination, repeated and non-finite points", () => {
    const flatDst: Quad = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: 1 },
    ];
    expect(() => computeHomography(square, flatDst)).toThrow(HomographyError);
    const repeated: Quad = [square[0], square[0], square[2], square[3]];
    expect(() => computeHomography(repeated, square)).toThrow(HomographyError);
    const same: Quad = [square[0], square[0], square[0], square[0]];
    expect(() => computeHomography(same, square)).toThrow(/identical/);
    const nan: Quad = [{ x: Number.NaN, y: 0 }, square[1], square[2], square[3]];
    expect(() => computeHomography(nan, square)).toThrow(HomographyError);
    expect(() => computeHomography(square.slice(0, 3) as unknown as Quad, square)).toThrow(HomographyError);
  });
});

describe("matrix helpers", () => {
  const H: Mat3 = [1.1, 0.2, 30, -0.05, 0.95, 12, 0.0003, 0.0001, 1];

  it("multiplies with identity as a no-op", () => {
    expect(multiplyMat3(H, IDENTITY_MAT3)).toEqual(H);
    expect(multiplyMat3(IDENTITY_MAT3, H)).toEqual(H);
  });

  it("refuses to invert a singular matrix", () => {
    expect(() => invertMat3([1, 2, 3, 2, 4, 6, 0, 0, 1])).toThrow(HomographyError);
    expect(() => invertMat3([0, 0, 0, 0, 0, 0, 0, 0, 0])).toThrow(HomographyError);
  });

  it("detects identity up to scale", () => {
    expect(isIdentityMat3(IDENTITY_MAT3)).toBe(true);
    expect(isIdentityMat3([3, 0, 0, 0, 3, 0, 0, 0, 3])).toBe(true);
    expect(isIdentityMat3(H)).toBe(false);
  });
});

describe("jacobianDet", () => {
  it("is 1 for identity and s² for a uniform scale", () => {
    expect(jacobianDet(IDENTITY_MAT3, 123, 456)).toBe(1);
    expect(jacobianDet([2, 0, 0, 0, 2, 0, 0, 0, 1], 10, 10)).toBe(4);
  });

  it("matches a finite-difference Jacobian for a projective map", () => {
    const H: Mat3 = [1.3, 0.2, 15, -0.1, 0.8, 40, 0.0006, -0.0003, 1];
    const e = 1e-4;
    for (const [x, y] of [[0, 0], [400, 300], [1200, 50]]) {
      const dx1 = applyHomography(H, { x: x + e, y });
      const dx0 = applyHomography(H, { x: x - e, y });
      const dy1 = applyHomography(H, { x, y: y + e });
      const dy0 = applyHomography(H, { x, y: y - e });
      const ux = (dx1.x - dx0.x) / (2 * e);
      const vx = (dx1.y - dx0.y) / (2 * e);
      const uy = (dy1.x - dy0.x) / (2 * e);
      const vy = (dy1.y - dy0.y) / (2 * e);
      const numeric = ux * vy - uy * vx;
      expect(jacobianDet(H, x, y)).toBeCloseTo(numeric, 6);
    }
  });

  it("is invariant to the overall scale of H", () => {
    const H: Mat3 = [1.3, 0.2, 15, -0.1, 0.8, 40, 0.0006, -0.0003, 1];
    const scaled = H.map((v) => v * -7) as unknown as Mat3;
    expect(jacobianDet(scaled, 300, 200)).toBeCloseTo(jacobianDet(H, 300, 200), 12);
    expect(determinantMat3(scaled)).toBeCloseTo(determinantMat3(H) * -343, 9);
  });
});

describe("isConvexQuad", () => {
  it("accepts convex quads in either winding and rejects bow-ties and collinear corners", () => {
    expect(isConvexQuad(square)).toBe(true);
    expect(isConvexQuad([...square].reverse())).toBe(true);
    expect(isConvexQuad([square[0], square[2], square[1], square[3]])).toBe(false);
    expect(isConvexQuad([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }])).toBe(false);
    expect(isConvexQuad([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 4 }])).toBe(false);
  });
});
