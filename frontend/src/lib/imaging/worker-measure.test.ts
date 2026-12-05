import { describe, expect, it } from "vitest";
import { IDENTITY_MAT3, type BinaryMask } from "@/types/geometry";
import { createMask } from "./mask-core";
import { encodeRLE } from "./rle";
import { handleImagingRequest, measureRleRegions } from "./worker-handlers";
import type { MeasurePayload, MeasureRegionInput } from "./worker-protocol";

const W = 100;
const H = 80;

function rect(x0: number, y0: number, x1: number, y1: number, width = W, height = H): BinaryMask {
  const mask = createMask(width, height);
  for (let y = y0; y < y1; y++) mask.data.fill(1, y * width + x0, y * width + x1);
  return mask;
}

function region(id: string, type: MeasureRegionInput["type"], mask: BinaryMask, extra: Partial<MeasureRegionInput> = {}) {
  return { id, type, mask: encodeRLE(mask), ...extra };
}

function payload(regions: MeasureRegionInput[]): MeasurePayload {
  return {
    imageSize: { width: W, height: H },
    H: IDENTITY_MAT3,
    ftPerPx: 0.5,
    accuracyPct: 20,
    perspectiveApplied: false,
    settings: { defaultPillarSides: 4, defaultRailingHeightFt: 3.5 },
    regions,
  };
}

describe("measureRleRegions", () => {
  it("decodes masks and subtracts overlapping openings from walls", () => {
    const result = measureRleRegions(
      payload([
        region("wall", "wall", rect(0, 0, 40, 40)), // 1600 px = 400 sqft
        region("win", "window", rect(10, 10, 20, 20)), // 100 px = 25 sqft
      ]),
    );
    const wall = result.find((m) => m.regionId === "wall");
    expect(wall).toMatchObject({ grossAreaSqft: 400, openingsSqft: 25, netAreaSqft: 375, accuracyPct: 20 });
    expect(result.find((m) => m.regionId === "win")?.grossAreaSqft).toBe(25);
  });

  it("applies pillar sides and railing defaults", () => {
    const result = measureRleRegions(
      payload([
        region("pillar", "pillar", rect(0, 0, 4, 20), { pillarSides: 2 }), // 80 px = 20 sqft per face
        region("rail", "railing", rect(0, 50, 60, 56)), // 60 px wide = 30 rft
      ]),
    );
    expect(result.find((m) => m.regionId === "pillar")?.grossAreaSqft).toBe(40);
    const rail = result.find((m) => m.regionId === "rail");
    expect(rail?.lengthRft).toBe(30);
    expect(rail?.grossAreaSqft).toBeCloseTo(105);
  });

  it("skips suggested, wrongly sized and undecodable masks", () => {
    const broken = { id: "bad", type: "wall" as const, mask: { width: W, height: H, counts: [5, 5] } };
    const result = measureRleRegions(
      payload([
        region("ok", "wall", rect(0, 0, 10, 10)),
        region("sugg", "wall", rect(0, 0, 10, 10), { suggested: true }),
        region("small", "wall", rect(0, 0, 5, 5, 50, 40)),
        broken,
      ]),
    );
    expect(result.map((m) => m.regionId)).toEqual(["ok"]);
  });
});

describe("measure message", () => {
  it("answers through handleImagingRequest with the request id", () => {
    const { response, transfer } = handleImagingRequest({
      id: 11,
      type: "measure",
      ...payload([region("wall", "wall", rect(0, 0, 20, 20))]),
    });
    expect(transfer).toEqual([]);
    expect(response).toMatchObject({ id: 11, ok: true, type: "measure" });
    if (response.ok && response.type === "measure") {
      expect(response.result).toEqual([expect.objectContaining({ regionId: "wall", netAreaSqft: 100 })]);
    }
  });
});
