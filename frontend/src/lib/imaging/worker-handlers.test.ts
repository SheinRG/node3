import { describe, expect, it } from "vitest";
import type { PixelBuffer } from "@/types/geometry";
import { createMask } from "./mask-core";
import { getCachedTexture, handleImagingRequest, textureCacheSize } from "./worker-handlers";
import type { ImagingRequest } from "./worker-protocol";

function grey(width: number, height: number): PixelBuffer {
  return { width, height, data: new Uint8ClampedArray(width * height * 4).fill(140) };
}

describe("handleImagingRequest", () => {
  it("answers a quality request with a report and the same id", () => {
    const { response } = handleImagingRequest({
      id: 7,
      type: "quality",
      pixels: grey(64, 48),
      original: { width: 64, height: 48 },
    });
    expect(response.id).toBe(7);
    expect(response.ok).toBe(true);
    if (response.ok && response.type === "quality") {
      expect(response.result).toMatchObject({ overall: "reject" });
    }
  });

  it("renders a layer, reports bounds and transfers the layer buffer", () => {
    const mask = createMask(40, 30);
    for (let y = 5; y < 15; y++) mask.data.fill(1, y * 40 + 10, y * 40 + 30);
    const request: ImagingRequest = {
      id: 2,
      type: "renderLayer",
      base: grey(40, 30),
      mask,
      exclude: null,
      textureId: "tile-brick",
      colorHex: "#a0523a",
      strength: 0.85,
      H: null,
      rectPxPerFt: 20,
    };
    const { response, transfer } = handleImagingRequest(request);
    expect(response.ok).toBe(true);
    if (!response.ok || response.type !== "renderLayer") return;
    const result = response.result as { layer: PixelBuffer; bounds: unknown };
    expect(result.bounds).toEqual({ x: 10, y: 5, width: 20, height: 10 });
    expect(result.layer.data[(10 * 40 + 20) * 4 + 3]).toBeGreaterThan(0);
    expect(transfer).toEqual([result.layer.data.buffer]);
  });

  it("turns handler errors into ok: false responses", () => {
    const { response } = handleImagingRequest({
      id: 3,
      type: "renderLayer",
      base: grey(10, 10),
      mask: createMask(5, 5),
      exclude: null,
      textureId: "flat",
      colorHex: "#ffffff",
      strength: 1,
      H: null,
      rectPxPerFt: null,
    });
    expect(response).toMatchObject({ id: 3, ok: false });
  });
});

describe("texture cache", () => {
  it("reuses textures per id + color (case-insensitive)", () => {
    const a = getCachedTexture("panel-acp", "#3D4A55");
    const b = getCachedTexture("panel-acp", "#3d4a55");
    expect(b).toBe(a);
    expect(a.mipLevels?.length).toBeGreaterThan(1);
    expect(textureCacheSize()).toBeGreaterThan(0);
  });
});
