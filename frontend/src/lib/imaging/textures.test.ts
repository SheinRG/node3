import { describe, expect, it } from "vitest";
import { parseHexColor } from "./procedural";
import { buildMipChain, sampleTexture } from "./texture-sampler";
import { generateSwatch, generateTexture, isOverlayTexture, TEXTURE_IDS } from "./textures";

/** Fast byte comparison (deep-equal on huge typed arrays is very slow). */
function sameBytes(a: Uint8ClampedArray, b: Uint8ClampedArray): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function isOpaque(data: Uint8ClampedArray): boolean {
  for (let i = 3; i < data.length; i += 4) if (data[i] !== 255) return false;
  return true;
}

describe("generateTexture", { timeout: 20000 }, () => {
  it.each(TEXTURE_IDS)("%s: modest size, positive real size, deterministic", (id) => {
    const a = generateTexture(id, "#8a6f5a");
    const b = generateTexture(id, "#8a6f5a");
    expect(a.pixels.width).toBeLessThanOrEqual(512);
    expect(a.pixels.height).toBeLessThanOrEqual(512);
    expect(a.pixels.data.length).toBe(a.pixels.width * a.pixels.height * 4);
    expect(a.realSizeFt.w).toBeGreaterThan(0);
    expect(a.realSizeFt.h).toBeGreaterThan(0);
    expect(sameBytes(a.pixels.data, b.pixels.data)).toBe(true);
  });

  it("is opaque for wall materials and has transparent gaps for railings", () => {
    for (const id of TEXTURE_IDS) {
      expect(isOpaque(generateTexture(id, "#777777").pixels.data)).toBe(!isOverlayTexture(id));
    }
    const ms = generateTexture("railing-ms", "#222222");
    expect(ms.fit).toBe("region-height");
    expect(ms.pixels.data.some((v, i) => i % 4 === 3 && v === 0)).toBe(true);
  });

  it("follows the requested color", () => {
    const meanRed = (hex: string) => {
      const { data } = generateTexture("tile-brick", hex).pixels;
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += data[i];
      return sum / (data.length / 4);
    };
    expect(meanRed("#c0503a")).toBeGreaterThan(meanRed("#405060") + 40);
  });

  it("paints flat paint as the exact color", () => {
    const flat = generateTexture("flat", "#336699");
    expect(Array.from(flat.pixels.data.slice(0, 4))).toEqual([0x33, 0x66, 0x99, 255]);
  });

  it("tiles seamlessly: opposite edges are as similar as neighbouring rows", () => {
    const { pixels } = generateTexture("texture-stucco", "#cccccc");
    const { width, height, data } = pixels;
    const rowDiff = (y1: number, y2: number) => {
      let sum = 0;
      for (let x = 0; x < width; x++) sum += Math.abs(data[(y1 * width + x) * 4] - data[(y2 * width + x) * 4]);
      return sum / width;
    };
    expect(rowDiff(height - 1, 0)).toBeLessThan(rowDiff(height / 2, height / 2 + 1) * 2 + 2);
  });
});

describe("generateSwatch", () => {
  it("returns an opaque square of the requested size", () => {
    const swatch = generateSwatch("railing-glass", "#b9d6d2", 48);
    expect(swatch.width).toBe(48);
    expect(swatch.height).toBe(48);
    expect(isOpaque(swatch.data)).toBe(true);
  });
});

describe("helpers", () => {
  it("parses short and long hex colors, falling back to grey", () => {
    expect(parseHexColor("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHexColor("C2410C")).toEqual({ r: 194, g: 65, b: 12 });
    expect(parseHexColor("not-a-color")).toEqual({ r: 160, g: 156, b: 148 });
  });

  it("builds mip levels down to small sizes and samples with wrap-around", () => {
    const { pixels } = generateTexture("tile-brick", "#a0523a");
    const levels = buildMipChain(pixels);
    expect(levels.length).toBeGreaterThan(3);
    expect(levels[1].width).toBe(pixels.width / 2);

    const a = new Float32Array(4);
    const b = new Float32Array(4);
    sampleTexture(pixels, 0.25, 0.4, true, a);
    sampleTexture(pixels, 3.25, -1.6, true, b);
    expect(Array.from(b)).toEqual(Array.from(a));
  });
});
