import type { PixelBuffer } from "@/types/geometry";

/** Single-channel float image (luminance 0..255). */
export interface GrayImage {
  width: number;
  height: number;
  data: Float32Array;
}

/** Rec. 601 luma, the usual "perceived brightness" weights. */
export function luminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Grayscale copy, area-averaged down so the long side is at most `maxSide`
 * (never upscaled). Box averaging keeps the result free of aliasing.
 */
export function toGrayscale(image: PixelBuffer, maxSide: number): GrayImage {
  const { width, height, data } = image;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));

  const colMap = new Int32Array(width);
  for (let x = 0; x < width; x++) colMap[x] = Math.min(outW - 1, Math.floor((x * outW) / width));
  const sums = new Float32Array(outW * outH);
  const counts = new Uint32Array(outW * outH);

  for (let y = 0; y < height; y++) {
    const outRow = Math.min(outH - 1, Math.floor((y * outH) / height)) * outW;
    let i = y * width * 4;
    for (let x = 0; x < width; x++, i += 4) {
      const o = outRow + colMap[x];
      sums[o] += luminance(data[i], data[i + 1], data[i + 2]);
      counts[o]++;
    }
  }

  for (let o = 0; o < sums.length; o++) sums[o] /= counts[o] || 1;
  return { width: outW, height: outH, data: sums };
}

/**
 * Variance of the 4-neighbour Laplacian over interior pixels. High values
 * mean strong local contrast (crisp edges); blur flattens the Laplacian.
 */
export function laplacianVariance(gray: GrayImage): number {
  const { width, height, data } = gray;
  if (width < 3 || height < 3) return 0;

  let sum = 0;
  let sumSq = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const lap = data[i - 1] + data[i + 1] + data[i - width] + data[i + width] - 4 * data[i];
      sum += lap;
      sumSq += lap * lap;
    }
  }
  const n = (width - 2) * (height - 2);
  const mean = sum / n;
  return sumSq / n - mean * mean;
}

export interface ExposureStats {
  /** mean luminance 0..255 */
  meanLuminance: number;
  /** fraction (0..1) of pixels at or below the shadow clip level */
  shadowClipped: number;
  /** fraction (0..1) of pixels at or above the highlight clip level */
  highlightClipped: number;
}

export const SHADOW_CLIP_LEVEL = 8;
export const HIGHLIGHT_CLIP_LEVEL = 247;

/** Exposure statistics on the full-resolution pixels. */
export function exposureStats(image: PixelBuffer): ExposureStats {
  const { data } = image;
  const n = data.length / 4;
  if (n === 0) return { meanLuminance: 0, shadowClipped: 0, highlightClipped: 0 };

  let sum = 0;
  let dark = 0;
  let bright = 0;
  for (let i = 0; i < data.length; i += 4) {
    const lum = luminance(data[i], data[i + 1], data[i + 2]);
    sum += lum;
    if (lum <= SHADOW_CLIP_LEVEL) dark++;
    else if (lum >= HIGHLIGHT_CLIP_LEVEL) bright++;
  }
  return { meanLuminance: sum / n, shadowClipped: dark / n, highlightClipped: bright / n };
}
