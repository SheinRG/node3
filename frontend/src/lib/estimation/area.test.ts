import { describe, expect, it } from "vitest";
import { IDENTITY_MAT3, type Mat3 } from "@/types/geometry";
import type { Point } from "@/types/project";
import {
  type MeasurableRegion,
  maskAreaRectPx,
  measureRegions,
  overlapAreaRectPx,
  rectifiedHorizontalExtentPx,
  unionMasks,
} from "./area";
import { applyHomography, computeHomography, invertMat3, type Quad } from "./homography";
import { countOnes, polygonMask, rectMask } from "./test-helpers";

/** A yawed facade: right side further away (shorter), as in a real photo. */
const IMAGE_QUAD: Quad = [
  { x: 60, y: 40 },
  { x: 560, y: 110 },
  { x: 560, y: 390 },
  { x: 60, y: 460 },
];
const RECT_W = 600;
const RECT_H = 400;
const H_PERSPECTIVE = computeHomography(IMAGE_QUAD, [
  { x: 0, y: 0 },
  { x: RECT_W, y: 0 },
  { x: RECT_W, y: RECT_H },
  { x: 0, y: RECT_H },
]);
const H_INV = invertMat3(H_PERSPECTIVE);

/** Rasterised image-space mask of a rectangle given in RECTIFIED coordinates. */
function rectifiedRectMask(u0: number, v0: number, u1: number, v1: number) {
  const corners: Point[] = [
    { x: u0, y: v0 },
    { x: u1, y: v0 },
    { x: u1, y: v1 },
    { x: u0, y: v1 },
  ].map((p) => applyHomography(H_INV, p));
  return polygonMask(620, 500, corners);
}

const relErr = (a: number, b: number) => Math.abs(a / b - 1);

describe("maskAreaRectPx", () => {
  it("equals the exact pixel count for identity H", () => {
    const mask = rectMask(200, 150, 13, 7, 50, 30);
    expect(countOnes(mask)).toBe(37 * 23);
    expect(maskAreaRectPx(mask, IDENTITY_MAT3)).toBe(37 * 23);
    const poly = polygonMask(200, 150, [{ x: 10, y: 10 }, { x: 180, y: 30 }, { x: 90, y: 140 }]);
    expect(maskAreaRectPx(poly, IDENTITY_MAT3)).toBe(countOnes(poly));
  });

  it("returns 0 for an empty mask and tolerates a truncated buffer", () => {
    expect(maskAreaRectPx(rectMask(50, 50, 0, 0, 0, 0), H_PERSPECTIVE)).toBe(0);
    const truncated = { width: 10, height: 10, data: new Uint8Array(35).fill(1) };
    expect(maskAreaRectPx(truncated, IDENTITY_MAT3)).toBe(30);
  });

  it("scales by the affine determinant", () => {
    const mask = rectMask(100, 100, 0, 0, 10, 10);
    const affine: Mat3 = [2, 0.5, 7, 0, 3, -4, 0, 0, 1];
    expect(maskAreaRectPx(mask, affine)).toBeCloseTo(600, 9);
  });

  it("recovers the analytic area of rectangles seen in perspective within 1%", () => {
    const facade = polygonMask(620, 500, IMAGE_QUAD);
    expect(relErr(maskAreaRectPx(facade, H_PERSPECTIVE), RECT_W * RECT_H)).toBeLessThan(0.01);

    // a window-sized rectangle in the far (foreshortened) half of the facade
    const window = rectifiedRectMask(400, 120, 520, 220);
    expect(relErr(maskAreaRectPx(window, H_PERSPECTIVE), 120 * 100)).toBeLessThan(0.01);

    // the naive pixel count is far off, which is why the Jacobian matters
    expect(relErr(countOnes(window), 120 * 100)).toBeGreaterThan(0.2);
  });
});

describe("overlapAreaRectPx", () => {
  it("counts only the intersection, with identity and with perspective", () => {
    const wall = rectMask(200, 200, 0, 0, 100, 100);
    const opening = rectMask(200, 200, 90, 10, 120, 30); // 10 of its 30 columns overlap
    expect(overlapAreaRectPx(wall, opening, IDENTITY_MAT3)).toBe(10 * 20);

    const wallP = rectifiedRectMask(0, 0, 300, 400);
    const windowP = rectifiedRectMask(250, 100, 350, 200); // half outside the wall
    expect(relErr(overlapAreaRectPx(wallP, windowP, H_PERSPECTIVE), 50 * 100)).toBeLessThan(0.02);
  });

  it("handles masks of different frame sizes", () => {
    const a = rectMask(100, 100, 0, 0, 50, 50);
    const b = rectMask(60, 40, 40, 30, 60, 40); // overlap x 40..49, y 30..39
    expect(overlapAreaRectPx(a, b, IDENTITY_MAT3)).toBe(100);
  });

  it("unionMasks ORs masks without double counting", () => {
    const u = unionMasks([rectMask(50, 50, 0, 0, 20, 20), rectMask(50, 50, 10, 10, 30, 30)]);
    expect(u && countOnes(u)).toBe(400 + 400 - 100);
    expect(unionMasks([])).toBeNull();
  });
});

describe("rectifiedHorizontalExtentPx", () => {
  it("is the pixel span with identity H and 0 for an empty mask", () => {
    expect(rectifiedHorizontalExtentPx(rectMask(100, 50, 10, 20, 50, 23), IDENTITY_MAT3)).toBe(40);
    expect(rectifiedHorizontalExtentPx(rectMask(100, 50, 0, 0, 0, 0), IDENTITY_MAT3)).toBe(0);
  });

  it("measures the rectified length of a railing seen in perspective", () => {
    const railing = rectifiedRectMask(100, 300, 500, 330);
    expect(relErr(rectifiedHorizontalExtentPx(railing, H_PERSPECTIVE), 400)).toBeLessThan(0.01);
  });
});

describe("measureRegions", () => {
  const settings = { defaultPillarSides: 4, defaultRailingHeightFt: 3.5 };
  const W = 300;
  const region = (id: string, type: MeasurableRegion["type"], x0: number, y0: number, x1: number, y1: number, extra: Partial<MeasurableRegion> = {}): MeasurableRegion => ({
    id,
    type,
    mask: rectMask(W, W, x0, y0, x1, y1),
    ...extra,
  });
  const byId = (list: ReturnType<typeof measureRegions>) => new Map(list.map((m) => [m.regionId, m]));

  it("subtracts only the overlapping part of openings from walls", () => {
    const result = byId(
      measureRegions({
        regions: [
          region("wall", "wall", 0, 0, 100, 100),
          region("win", "window", 90, 10, 120, 30), // 200 px inside, 400 px outside
        ],
        H: IDENTITY_MAT3,
        ftPerPx: 0.1,
        accuracyPct: 20,
        settings,
      }),
    );
    const wall = result.get("wall")!;
    expect(wall.grossAreaSqft).toBeCloseTo(100, 9);
    expect(wall.openingsSqft).toBeCloseTo(2, 9);
    expect(wall.netAreaSqft).toBeCloseTo(98, 9);
    expect(wall.lengthRft).toBeNull();
    expect(wall.accuracyPct).toBe(20);
    expect(wall.method).toMatch(/no perspective correction/);
    const win = result.get("win")!;
    expect(win.grossAreaSqft).toBeCloseTo(6, 9);
    expect(win.openingsSqft).toBe(0);
    expect(win.netAreaSqft).toBeCloseTo(6, 9);
  });

  it("does not double count overlapping openings, and openings outside a wall are ignored", () => {
    const result = byId(
      measureRegions({
        regions: [
          region("wall", "wall", 0, 0, 100, 100),
          region("door", "door", 10, 10, 30, 60), // 1000 px
          region("gate", "gate", 20, 50, 40, 80), // overlaps the door on 10×10
          region("far", "window", 200, 200, 250, 250), // nowhere near the wall
        ],
        H: IDENTITY_MAT3,
        ftPerPx: 1,
        accuracyPct: 10,
        settings,
      }),
    );
    expect(result.get("wall")!.openingsSqft).toBe(1000 + 600 - 100);
    expect(result.get("wall")!.netAreaSqft).toBe(10000 - 1500);
  });

  it("multiplies pillars by their sides (override or default) and keeps balcony front face", () => {
    const result = byId(
      measureRegions({
        regions: [
          region("p1", "pillar", 0, 0, 10, 50),
          region("p2", "pillar", 20, 0, 30, 50, { pillarSides: 2 }),
          region("bal", "balcony", 50, 0, 150, 20),
        ],
        H: IDENTITY_MAT3,
        ftPerPx: 0.2,
        accuracyPct: 10,
        settings,
      }),
    );
    expect(result.get("p1")!.sidesMultiplier).toBe(4);
    expect(result.get("p1")!.grossAreaSqft).toBeCloseTo(500 * 0.04 * 4, 9);
    expect(result.get("p1")!.method).toMatch(/× 4 sides/);
    expect(result.get("p2")!.netAreaSqft).toBeCloseTo(500 * 0.04 * 2, 9);
    expect(result.get("bal")!.grossAreaSqft).toBeCloseTo(2000 * 0.04, 9);
    expect(result.get("bal")!.method).toMatch(/front face/);
  });

  it("measures railings by rectified length × height", () => {
    const result = byId(
      measureRegions({
        regions: [
          region("r1", "railing", 10, 100, 110, 130),
          region("r2", "railing", 10, 150, 60, 170, { railingHeightFt: 4 }),
        ],
        H: IDENTITY_MAT3,
        ftPerPx: 0.1,
        accuracyPct: 10,
        settings,
      }),
    );
    expect(result.get("r1")!.lengthRft).toBeCloseTo(10, 9);
    expect(result.get("r1")!.grossAreaSqft).toBeCloseTo(35, 9);
    expect(result.get("r2")!.lengthRft).toBeCloseTo(5, 9);
    expect(result.get("r2")!.netAreaSqft).toBeCloseTo(20, 9);
  });

  it("applies perspective correction end-to-end", () => {
    const [m] = measureRegions({
      regions: [{ id: "w", type: "wall", mask: rectifiedRectMask(0, 0, RECT_W, RECT_H) }],
      H: H_PERSPECTIVE,
      ftPerPx: 0.05, // 600 × 400 rectified px = 30 ft × 20 ft
      accuracyPct: 10,
      settings,
    });
    expect(relErr(m.netAreaSqft, 600)).toBeLessThan(0.01);
    expect(m.method).toBe("Jacobian-integrated mask area, perspective corrected");
  });

  it("skips suggested regions and yields zeros for an invalid scale", () => {
    const regions = [region("a", "wall", 0, 0, 10, 10), region("s", "window", 0, 0, 5, 5, { suggested: true })];
    const ok = measureRegions({ regions, H: IDENTITY_MAT3, ftPerPx: 1, accuracyPct: 10, settings });
    expect(ok.map((m) => m.regionId)).toEqual(["a"]);
    expect(ok[0].openingsSqft).toBe(0);
    for (const bad of [Number.NaN, -1, 0, Number.POSITIVE_INFINITY]) {
      const [m] = measureRegions({ regions, H: IDENTITY_MAT3, ftPerPx: bad, accuracyPct: 10, settings });
      expect(m.netAreaSqft).toBe(0);
    }
  });
});
