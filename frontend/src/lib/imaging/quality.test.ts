import { describe, expect, it } from "vitest";
import type { PixelBuffer } from "@/types/geometry";
import { laplacianVariance, toGrayscale } from "./image-stats";
import { analyzeQuality, FRAMING_TIP, QUALITY_THRESHOLDS } from "./quality";

function makeImage(width: number, height: number, shade: (x: number, y: number) => number): PixelBuffer {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const v = shade(x, y);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  return { width, height, data };
}

const checkerboard = (w: number, h: number, cell: number) =>
  makeImage(w, h, (x, y) => ((Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0 ? 50 : 200));

/** Separable box blur of the given radius (edge pixels clamped). */
function boxBlur(image: PixelBuffer, radius: number): PixelBuffer {
  const { width, height } = image;
  const pass = (src: Float32Array, horizontal: boolean) => {
    const out = new Float32Array(src.length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          const sx = horizontal ? Math.min(width - 1, Math.max(0, x + k)) : x;
          const sy = horizontal ? y : Math.min(height - 1, Math.max(0, y + k));
          sum += src[sy * width + sx];
        }
        out[y * width + x] = sum / (2 * radius + 1);
      }
    }
    return out;
  };
  const gray = new Float32Array(width * height);
  for (let i = 0; i < gray.length; i++) gray[i] = image.data[i * 4];
  const blurred = pass(pass(gray, true), false);
  return makeImage(width, height, (x, y) => blurred[y * width + x]);
}

const statusOf = (report: ReturnType<typeof analyzeQuality>, id: string) =>
  report.checks.find((c) => c.id === id)?.status;

describe("sharpness measure", () => {
  it("gives a blurred copy a much lower Laplacian variance", () => {
    const sharp = checkerboard(1024, 768, 16);
    const blurred = boxBlur(sharp, 6);
    const sharpScore = laplacianVariance(toGrayscale(sharp, 512));
    const blurScore = laplacianVariance(toGrayscale(blurred, 512));
    expect(blurScore).toBeLessThan(sharpScore / 4);
  });

  it("is roughly independent of the input resolution", () => {
    const small = laplacianVariance(toGrayscale(checkerboard(1024, 768, 16), 512));
    const large = laplacianVariance(toGrayscale(checkerboard(2048, 1536, 32), 512));
    expect(Math.abs(small - large) / small).toBeLessThan(0.1);
  });

  it("downscales to the analysis size without upscaling small images", () => {
    expect(toGrayscale(checkerboard(1600, 1200, 8), 512)).toMatchObject({ width: 512, height: 384 });
    expect(toGrayscale(checkerboard(300, 200, 8), 512)).toMatchObject({ width: 300, height: 200 });
  });
});

describe("analyzeQuality", () => {
  it("passes a sharp, well-exposed, normally framed photo", () => {
    const image = checkerboard(800, 600, 20);
    const report = analyzeQuality(image, { width: 1600, height: 1200 });
    expect(report.overall).toBe("pass");
    expect(report.checks.map((c) => c.id)).toEqual(["resolution", "sharpness", "brightness", "framing"]);
    expect(report.guidance).toEqual([FRAMING_TIP]);
  });

  it("rejects a tiny image and warns on a mid-size one, using original dimensions", () => {
    const image = checkerboard(400, 300, 20);
    const tiny = analyzeQuality(image, { width: 400, height: 300 });
    expect(statusOf(tiny, "resolution")).toBe("reject");
    expect(tiny.overall).toBe("reject");
    expect(tiny.guidance[0]).toMatch(/original photo/);
    expect(statusOf(analyzeQuality(image, { width: 1000, height: 700 }), "resolution")).toBe("warn");
  });

  it("rejects a featureless (completely blurred) photo", () => {
    const flat = makeImage(800, 600, () => 128);
    const report = analyzeQuality(flat, { width: 1600, height: 1200 });
    expect(statusOf(report, "sharpness")).toBe("reject");
  });

  it("warns on a dark image and on a blown-out image", () => {
    const dark = makeImage(800, 600, (x, y) => ((x + y) % 2 === 0 ? 20 : 45));
    const darkReport = analyzeQuality(dark, { width: 1600, height: 1200 });
    expect(statusOf(darkReport, "brightness")).toBe("warn");
    expect(darkReport.overall).not.toBe("pass");

    const blown = makeImage(800, 600, (x) => (x < 500 ? 255 : 120));
    expect(statusOf(analyzeQuality(blown, { width: 1600, height: 1200 }), "brightness")).toBe("warn");
  });

  it("warns on panorama-like aspect ratios only", () => {
    const wide = checkerboard(1600, 600, 20);
    expect(statusOf(analyzeQuality(wide, { width: 1600, height: 600 }), "framing")).toBe("warn");
    const portrait = checkerboard(900, 1200, 20);
    expect(statusOf(analyzeQuality(portrait, { width: 900, height: 1200 }), "framing")).toBe("pass");
  });

  it("exposes its thresholds", () => {
    expect(QUALITY_THRESHOLDS.resolution).toEqual({ rejectBelowPx: 480, warnBelowPx: 800 });
  });
});
