import { describe, expect, it } from "vitest";
import type { BinaryMask } from "@/types/geometry";
import {
  cleanMask,
  createMask,
  fillSmallHoles,
  intersectMasks,
  maskBoundingBox,
  maskPixelCount,
  paintStroke,
  rasterizePolygon,
  removeSmallIslands,
  subtractMasks,
  traceContours,
  unionMasks,
} from "./mask-ops";

function fillRect(mask: BinaryMask, x0: number, y0: number, w: number, h: number, value = 1) {
  for (let y = y0; y < y0 + h; y++) mask.data.fill(value, y * mask.width + x0, y * mask.width + x0 + w);
}

function at(mask: BinaryMask, x: number, y: number) {
  return mask.data[y * mask.width + x];
}

function signedArea(points: { x: number; y: number }[]) {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
}

describe("rasterizePolygon", () => {
  it("fills an axis-aligned rectangle exactly (pixel-center sampling)", () => {
    const rect = [{ x: 2, y: 1 }, { x: 7, y: 1 }, { x: 7, y: 5 }, { x: 2, y: 5 }];
    const mask = rasterizePolygon(rect, 10, 8);
    expect(maskPixelCount(mask)).toBe(20);
    expect(maskBoundingBox(mask)).toEqual({ x: 2, y: 1, width: 5, height: 4 });
  });

  it("approximates a triangle's analytic area", () => {
    const tri = [{ x: 10, y: 10 }, { x: 190, y: 10 }, { x: 10, y: 150 }];
    const mask = rasterizePolygon(tri, 200, 200);
    const analytic = (180 * 140) / 2;
    expect(Math.abs(maskPixelCount(mask) - analytic) / analytic).toBeLessThan(0.01);
  });

  it("uses even-odd for self-intersecting shapes and clips to the image", () => {
    const bowtie = [{ x: 0, y: 0 }, { x: 20, y: 20 }, { x: 20, y: 0 }, { x: 0, y: 20 }];
    const mask = rasterizePolygon(bowtie, 20, 20);
    expect(at(mask, 10, 3)).toBe(0); // between the lobes at the top
    expect(at(mask, 2, 10)).toBe(1);
    const outside = rasterizePolygon([{ x: -50, y: -50 }, { x: 50, y: -50 }, { x: 50, y: 50 }, { x: -50, y: 50 }], 8, 8);
    expect(maskPixelCount(outside)).toBe(64);
  });

  it("returns an empty mask for fewer than 3 points", () => {
    expect(maskPixelCount(rasterizePolygon([{ x: 1, y: 1 }, { x: 5, y: 5 }], 8, 8))).toBe(0);
  });
});

describe("boolean ops and bounding box", () => {
  const a = createMask(6, 4);
  const b = createMask(6, 4);
  fillRect(a, 0, 0, 4, 4);
  fillRect(b, 2, 0, 4, 2);

  it("intersects, unions and subtracts", () => {
    expect(maskPixelCount(intersectMasks(a, b))).toBe(4);
    expect(maskPixelCount(unionMasks(a, b))).toBe(20);
    expect(maskPixelCount(subtractMasks(a, b))).toBe(12);
  });

  it("throws on size mismatch and returns null bbox for empty masks", () => {
    expect(() => unionMasks(a, createMask(3, 3))).toThrow(RangeError);
    expect(maskBoundingBox(createMask(5, 5))).toBeNull();
  });
});

describe("cleanup", () => {
  it("removes islands below the threshold and keeps larger ones", () => {
    const mask = createMask(40, 40);
    fillRect(mask, 5, 5, 20, 20);
    fillRect(mask, 32, 32, 2, 2);
    const cleaned = removeSmallIslands(mask, 10);
    expect(maskPixelCount(cleaned)).toBe(400);
    expect(maskPixelCount(mask)).toBe(404); // input untouched
  });

  it("treats diagonal neighbours as connected with 8-connectivity only", () => {
    const mask = createMask(4, 4);
    mask.data[0] = 1;
    mask.data[5] = 1;
    expect(maskPixelCount(removeSmallIslands(mask, 2, 8))).toBe(2);
    expect(maskPixelCount(removeSmallIslands(mask, 2, 4))).toBe(0);
  });

  it("fills interior holes but never background touching the border", () => {
    const mask = createMask(30, 30);
    fillRect(mask, 0, 0, 30, 30);
    fillRect(mask, 10, 10, 3, 3, 0); // small hole
    fillRect(mask, 15, 15, 10, 10, 0); // large hole (a window)
    fillRect(mask, 0, 0, 2, 2, 0); // notch on the border
    const filled = fillSmallHoles(mask, 20);
    expect(at(filled, 11, 11)).toBe(1);
    expect(at(filled, 20, 20)).toBe(0);
    expect(at(filled, 0, 0)).toBe(0);
  });

  it("cleanMask keeps a tiny intentional selection instead of erasing it", () => {
    const mask = createMask(100, 100);
    fillRect(mask, 50, 50, 2, 2);
    expect(maskPixelCount(cleanMask(mask, { minIslandArea: 50 }))).toBe(4);
  });

  it("handles a large mask without recursion limits", () => {
    const mask = createMask(1200, 900);
    fillRect(mask, 0, 0, 1200, 900);
    expect(maskPixelCount(cleanMask(mask))).toBe(1200 * 900);
  });
});

describe("paintStroke", () => {
  it("paints a capsule along the segment and erases with value 0", () => {
    const mask = createMask(50, 20);
    const touched = paintStroke(mask, { x: 10, y: 10 }, { x: 40, y: 10 }, 3, 1);
    expect(touched).not.toBeNull();
    expect(at(mask, 25, 10)).toBe(1);
    expect(at(mask, 25, 12)).toBe(1);
    expect(at(mask, 25, 15)).toBe(0);
    expect(at(mask, 5, 10)).toBe(0);
    const painted = maskPixelCount(mask);
    // capsule area ~ 30 * 6 + pi * 9
    expect(Math.abs(painted - (180 + Math.PI * 9))).toBeLessThan(20);

    paintStroke(mask, { x: 25, y: 10 }, { x: 25, y: 10 }, 2, 0);
    expect(at(mask, 25, 10)).toBe(0);
  });

  it("returns null when the stroke is fully outside the mask", () => {
    const mask = createMask(10, 10);
    expect(paintStroke(mask, { x: -20, y: -20 }, { x: -15, y: -20 }, 2, 1)).toBeNull();
  });
});

describe("traceContours", () => {
  it("outlines a rectangle with its 4 corners, clockwise", () => {
    const mask = createMask(10, 10);
    fillRect(mask, 2, 3, 4, 5);
    const contours = traceContours(mask, 0);
    expect(contours).toHaveLength(1);
    const sorted = [...contours[0]].sort((p, q) => p.y - q.y || p.x - q.x);
    expect(sorted).toEqual([{ x: 2, y: 3 }, { x: 6, y: 3 }, { x: 2, y: 8 }, { x: 6, y: 8 }]);
    expect(signedArea(contours[0])).toBe(20); // positive = clockwise on screen (y down)
  });

  it("returns an outer outline and a counter-clockwise hole outline", () => {
    const mask = createMask(20, 20);
    fillRect(mask, 2, 2, 16, 16);
    fillRect(mask, 6, 6, 4, 4, 0);
    const contours = traceContours(mask, 1);
    expect(contours).toHaveLength(2);
    const areas = contours.map(signedArea).sort((p, q) => p - q);
    expect(areas).toEqual([-16, 256]);
  });

  it("simplifies a staircase diagonal to a few vertices", () => {
    const tri = rasterizePolygon([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 100 }], 100, 100);
    const [outline] = traceContours(tri, 1.5);
    expect(outline.length).toBeLessThanOrEqual(6);
    expect(Math.abs(signedArea(outline) - maskPixelCount(tri)) / maskPixelCount(tri)).toBeLessThan(0.03);
  });

  it("returns no contours for an empty mask", () => {
    expect(traceContours(createMask(5, 5))).toEqual([]);
  });
});
