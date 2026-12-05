import { describe, expect, it } from "vitest";
import type { BinaryMask, Mat3, PixelBuffer } from "@/types/geometry";
import { compositeLayers, renderRegionLayer, type RenderRegionLayerInput } from "./compositor";
import { createMask } from "./mask-core";
import { generateTexture } from "./textures";

const W = 16;
const H = 12;

function solidImage(width: number, height: number, value: number): PixelBuffer {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = value;
    data[i + 1] = value;
    data[i + 2] = value;
    data[i + 3] = 255;
  }
  return { width, height, data };
}

function rectMask(x0: number, y0: number, w: number, h: number): BinaryMask {
  const mask = createMask(W, H);
  for (let y = y0; y < y0 + h; y++) mask.data.fill(1, y * W + x0, y * W + x0 + w);
  return mask;
}

/** 2x2 texture: red, green / blue, white. */
function quadTexture(alpha = 255): PixelBuffer {
  const colors = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 255]];
  const data = new Uint8ClampedArray(16);
  colors.forEach(([r, g, b], k) => data.set([r, g, b, alpha], k * 4));
  return { width: 2, height: 2, data };
}

function pixel(img: PixelBuffer, x: number, y: number) {
  const i = (y * img.width + x) * 4;
  return Array.from(img.data.slice(i, i + 4));
}

function baseInput(overrides: Partial<RenderRegionLayerInput> = {}): RenderRegionLayerInput {
  return {
    base: solidImage(W, H, 128),
    mask: rectMask(2, 2, 10, 8),
    exclude: null,
    texture: { pixels: quadTexture(), realSizeFt: { w: 2, h: 2 } },
    isOverlayMaterial: false,
    strength: 1,
    H: null,
    rectPxPerFt: 1,
    softEdges: false,
    ...overrides,
  };
}

function alphaCount(img: PixelBuffer) {
  let n = 0;
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] > 0) n++;
  return n;
}

describe("renderRegionLayer", () => {
  it("returns a fully transparent layer at strength 0", () => {
    expect(alphaCount(renderRegionLayer(baseInput({ strength: 0 })))).toBe(0);
  });

  it("leaves pixels outside the mask transparent", () => {
    const layer = renderRegionLayer(baseInput());
    expect(alphaCount(layer)).toBe(80);
    expect(pixel(layer, 0, 0)[3]).toBe(0);
    expect(pixel(layer, 12, 5)[3]).toBe(0);
    expect(pixel(layer, 2, 2)[3]).toBe(255);
  });

  it("never paints excluded (opening) pixels", () => {
    const layer = renderRegionLayer(baseInput({ exclude: rectMask(4, 4, 3, 3) }));
    expect(pixel(layer, 5, 5)[3]).toBe(0);
    expect(alphaCount(layer)).toBe(80 - 9);
  });

  it("samples the expected texel with identity H (1 px = 1 ft, 2 ft tiles)", () => {
    const layer = renderRegionLayer(baseInput());
    // pixel (x, y) maps to texel (x mod 2, y mod 2); uniform base => shade 1
    expect(pixel(layer, 2, 2)).toEqual([255, 0, 0, 255]);
    expect(pixel(layer, 3, 2)).toEqual([0, 255, 0, 255]);
    expect(pixel(layer, 2, 3)).toEqual([0, 0, 255, 255]);
    expect(pixel(layer, 5, 5)).toEqual([255, 255, 255, 255]);
  });

  it("follows the homography: H = 2x scale halves the apparent tile size", () => {
    const scale2: Mat3 = [2, 0, 0, 0, 2, 0, 0, 0, 1];
    const texture = { pixels: quadTexture(), realSizeFt: { w: 4, h: 4 } };
    const layer = renderRegionLayer(baseInput({ H: scale2, texture }));
    // rectified u = 2 * (x + 0.5) ft, 4 ft tiles => same texel layout as above
    expect(pixel(layer, 2, 2)).toEqual([255, 0, 0, 255]);
    expect(pixel(layer, 3, 3)).toEqual([255, 255, 255, 255]);
  });

  it("relights with the photo's local brightness, clamped", () => {
    const base = solidImage(W, H, 100);
    base.data.set([50, 50, 50], (4 * W + 4) * 4); // a shadowed pixel
    const texture = { pixels: quadTexture(), realSizeFt: { w: 2, h: 2 } };
    const layer = renderRegionLayer(baseInput({ base, texture }));
    const shadowed = pixel(layer, 4, 4)[0];
    expect(shadowed).toBeGreaterThan(255 * 0.45 - 2);
    expect(shadowed).toBeLessThan(255 * 0.55);
  });

  it("alpha-blends overlay materials without relighting", () => {
    const base = solidImage(W, H, 30);
    base.data.set([200, 200, 200], (4 * W + 4) * 4);
    const texture = { pixels: quadTexture(100), realSizeFt: { w: 2, h: 2 } };
    const layer = renderRegionLayer(baseInput({ base, texture, isOverlayMaterial: true, strength: 0.5 }));
    expect(pixel(layer, 4, 4)).toEqual([255, 0, 0, 50]);
  });

  it("stretches region-height textures so the top rail sits on the region's top edge", () => {
    const railing = generateTexture("railing-ms", "#202020");
    const mask = rectMask(0, 3, W, 6);
    const layer = renderRegionLayer(
      baseInput({ mask, texture: railing, isOverlayMaterial: true, rectPxPerFt: 4 }),
    );
    for (let x = 0; x < W; x++) expect(pixel(layer, x, 3)[3]).toBe(255);
  });

  it("softens the region outline when softEdges is on", () => {
    const layer = renderRegionLayer(baseInput({ softEdges: true }));
    expect(pixel(layer, 2, 2)[3]).toBe(128);
    expect(pixel(layer, 5, 5)[3]).toBe(255);
  });

  it("throws when the mask size does not match the image", () => {
    expect(() => renderRegionLayer(baseInput({ mask: createMask(4, 4) }))).toThrow(RangeError);
  });
});

describe("compositeLayers", () => {
  it("replaces the base inside an opaque layer's mask only", () => {
    const base = solidImage(W, H, 90);
    const layer = renderRegionLayer(
      baseInput({ base, texture: { pixels: quadTexture(), realSizeFt: { w: 2, h: 2 } } }),
    );
    const result = compositeLayers(base, [layer]);
    expect(pixel(result, 2, 2)).toEqual([255, 0, 0, 255]);
    expect(pixel(result, 0, 0)).toEqual([90, 90, 90, 255]);
    expect(pixel(base, 2, 2)).toEqual([90, 90, 90, 255]); // input untouched
  });

  it("blends a half-transparent layer and stacks layers in order", () => {
    const base = solidImage(2, 1, 0);
    const top = solidImage(2, 1, 200);
    top.data[3] = 128;
    top.data[7] = 0;
    const result = compositeLayers(base, [top]);
    expect(pixel(result, 0, 0)[0]).toBeCloseTo(100, -1);
    expect(pixel(result, 1, 0)).toEqual([0, 0, 0, 255]);
    const second = solidImage(2, 1, 50);
    expect(pixel(compositeLayers(base, [top, second]), 0, 0)).toEqual([50, 50, 50, 255]);
  });
});
