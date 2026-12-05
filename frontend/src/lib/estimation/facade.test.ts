import { describe, expect, it } from "vitest";
import { IDENTITY_MAT3 } from "@/types/geometry";
import type { Corners } from "@/types/project";
import { edgeAverageRatio, focalPxFrom35mm } from "./aspect";
import { HomographyError, applyHomography, facadeHomography } from "./homography";
import { maskAreaRectPx } from "./mask-integrals";
import { makeCamera, polygonMask } from "./test-helpers";

const IMAGE = { width: 1600, height: 1200 };
/** ≈ a 26 mm-equivalent phone main camera on a 1600×1200 photo */
const PHONE_FOCAL = 1200;

/** Corners (TL, TR, BR, BL) of a 40 ft × 30 ft facade seen by a pinhole camera. */
function facadeCorners(yawDeg: number, pitchDeg: number, focalPx = PHONE_FOCAL): Corners {
  const project = makeCamera({ focalPx, imageWidth: 1600, imageHeight: 1200, yawDeg, pitchDeg, distance: 70 });
  return [project(-20, -15), project(20, -15), project(20, 15), project(-20, 15)];
}

describe("facadeHomography", () => {
  it("returns identity and the image size when no corners are set", () => {
    const r = facadeHomography(null, IMAGE);
    expect(r).toEqual({
      H: IDENTITY_MAT3,
      rectWidth: 1600,
      rectHeight: 1200,
      aspectMethod: "none",
      focalPx: null,
    });
  });

  it("keeps a straight-on rectangle's own proportions", () => {
    const corners: Corners = [
      { x: 200, y: 100 },
      { x: 1000, y: 100 },
      { x: 1000, y: 700 },
      { x: 200, y: 700 },
    ];
    const r = facadeHomography(corners, IMAGE);
    expect(r.rectWidth).toBeCloseTo(800, 6);
    expect(r.rectHeight).toBeCloseTo(600, 6);
    const tl = applyHomography(r.H, corners[0]);
    const br = applyHomography(r.H, corners[2]);
    expect(tl.x).toBeCloseTo(0, 8);
    expect(tl.y).toBeCloseTo(0, 8);
    expect(br.x).toBeCloseTo(800, 6);
    expect(br.y).toBeCloseTo(600, 6);
  });

  it("recovers the true 4:3 aspect from a yawed + pitched photo via vanishing points", () => {
    for (const focal of [900, 1200, 1800]) {
      const r = facadeHomography(facadeCorners(35, 12, focal), IMAGE);
      expect(r.aspectMethod).toBe("vanishing-points");
      expect(r.focalPx).toBeCloseTo(focal, 3);
      expect(r.rectWidth / r.rectHeight).toBeCloseTo(40 / 30, 6);
    }
  });

  it("falls back to averaged edges when one pair of edges is parallel", () => {
    const corners = facadeCorners(40, 0); // level camera turned sideways: verticals stay parallel
    const r = facadeHomography(corners, IMAGE);
    expect(r.aspectMethod).toBe("edge-average");
    expect(r.focalPx).toBeNull();
    expect(r.rectWidth / r.rectHeight).toBeCloseTo(edgeAverageRatio(corners), 9);
  });

  it("uses a known focal length (e.g. EXIF) even when edges are parallel", () => {
    const corners = facadeCorners(40, 0);
    // the naive edge average understates the width by > 15% here
    expect(edgeAverageRatio(corners) / (40 / 30)).toBeLessThan(0.85);
    const focal = focalPxFrom35mm(26, IMAGE); // 26 mm equivalent on a 1600×1200 photo
    expect(focal).toBeCloseTo(1201.8, 1);
    const exact = facadeHomography(facadeCorners(40, 0, focal), IMAGE, { knownFocalPx: focal });
    expect(exact.aspectMethod).toBe("known-focal");
    expect(exact.rectWidth / exact.rectHeight).toBeCloseTo(40 / 30, 6);
  });

  it("never does much worse than averaged edges when corners are placed by hand", () => {
    let seed = 42;
    const jitter = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed / 2147483647 - 0.5) * 16; // ±8 px
    };
    const truth = 40 / 30;
    let errEstimate = 0;
    let errEdges = 0;
    for (const [yaw, pitch, focal] of [[0, 0, 1200], [10, 12, 900], [30, 0, 600], [30, 15, 1200], [40, 5, 1800]]) {
      const ideal = facadeCorners(yaw, pitch, focal);
      for (let i = 0; i < 60; i++) {
        const noisy = ideal.map((p) => ({ x: p.x + jitter(), y: p.y + jitter() })) as unknown as Corners;
        const r = facadeHomography(noisy, IMAGE);
        const e = Math.abs(r.rectWidth / r.rectHeight / truth - 1);
        const eEdges = Math.abs(edgeAverageRatio(noisy) / truth - 1);
        expect(e).toBeLessThan(eEdges + 0.05);
        errEstimate += e;
        errEdges += eEdges;
      }
    }
    // better on aggregate (two of the five views correctly fall back to edges)
    expect(errEstimate).toBeLessThan(errEdges * 0.9);
  });

  it("maps every facade corner onto the output rectangle", () => {
    const corners = facadeCorners(25, -8);
    const r = facadeHomography(corners, IMAGE);
    const expected = [
      [0, 0],
      [r.rectWidth, 0],
      [r.rectWidth, r.rectHeight],
      [0, r.rectHeight],
    ];
    corners.forEach((c, i) => {
      const p = applyHomography(r.H, c);
      expect(p.x).toBeCloseTo(expected[i][0], 6);
      expect(p.y).toBeCloseTo(expected[i][1], 6);
    });
  });

  it("integrates the rasterised facade back to rectWidth × rectHeight within 1%", () => {
    const corners = facadeCorners(30, 10);
    const r = facadeHomography(corners, IMAGE);
    const mask = polygonMask(IMAGE.width, IMAGE.height, corners);
    const area = maskAreaRectPx(mask, r.H);
    expect(Math.abs(area / (r.rectWidth * r.rectHeight) - 1)).toBeLessThan(0.01);
  });

  it("rejects crossing (bow-tie) corners with a HomographyError", () => {
    const [tl, tr, br, bl] = facadeCorners(20, 5);
    expect(() => facadeHomography([tl, br, tr, bl], IMAGE)).toThrow(HomographyError);
  });
});
