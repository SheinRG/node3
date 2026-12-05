import { IDENTITY_MAT3, type BinaryMask, type Mat3, type PixelBuffer } from "@/types/geometry";
import { luminance } from "./image-stats";
import { assertSameSize, maskBoundingBox, type PixelRect } from "./mask-core";
import { buildMipChain, chooseMipLevel, sampleTexture } from "./texture-sampler";
import type { SizeFt, TextureFit } from "./texture-types";

export interface LayerTexture {
  pixels: PixelBuffer;
  realSizeFt: SizeFt;
  /** default "tile" */
  fit?: TextureFit;
  /** precomputed buildMipChain(pixels); built on the fly when absent */
  mipLevels?: PixelBuffer[];
}

export interface RenderRegionLayerInput {
  base: PixelBuffer;
  mask: BinaryMask;
  /** union of openings: never painted by wall materials */
  exclude: BinaryMask | null;
  texture: LayerTexture;
  /** glass / railings: alpha-blend the texture instead of relighting it */
  isOverlayMaterial: boolean;
  /** 0..1 */
  strength: number;
  /** image px -> rectified facade px; null = identity */
  H: Mat3 | null;
  /** rectified px per foot; null = fallbackPxPerFt(base.width) */
  rectPxPerFt: number | null;
  /** halve alpha on the region's outline to soften jagged mask edges (default true) */
  softEdges?: boolean;
}

/** Range of the relighting factor (pixel luminance / region mean). */
export const SHADE_MIN = 0.45;
export const SHADE_MAX = 1.6;

/**
 * Scale guess when no reference measurement exists yet: assumes the photo
 * spans a ~40 ft wide facade (about 40 px/ft at 1600 px), never below 12.
 */
export function fallbackPxPerFt(imageWidth: number): number {
  return Math.max(12, imageWidth / 40);
}

interface RegionStats {
  meanLum: number;
  /** min / max rectified v (ft), used by "region-height" textures */
  vMinFt: number;
  vMaxFt: number;
  /** rectified px per image px at the region centroid */
  centroidScale: number;
}

function det3(m: Mat3): number {
  return m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
}

/** 1 where the region may be painted (in the mask, not an opening), within `box`. */
function paintableMap(mask: BinaryMask, exclude: BinaryMask | null, box: PixelRect): Uint8Array {
  const { width } = mask;
  const paint = new Uint8Array(mask.data.length);
  for (let y = box.y; y < box.y + box.height; y++) {
    for (let i = y * width + box.x, end = i + box.width; i < end; i++) {
      if (mask.data[i] !== 0 && (exclude === null || exclude.data[i] === 0)) paint[i] = 1;
    }
  }
  return paint;
}

/** First pass: mean luminance, rectified vertical extent and centroid scale. */
function measureRegion(
  base: PixelBuffer,
  paint: Uint8Array,
  box: PixelRect,
  H: Mat3,
  pxPerFt: number,
): RegionStats | null {
  const { width, data } = base;
  let count = 0;
  let lumSum = 0;
  let xSum = 0;
  let ySum = 0;
  let vMin = Infinity;
  let vMax = -Infinity;

  for (let y = box.y; y < box.y + box.height; y++) {
    for (let x = box.x; x < box.x + box.width; x++) {
      const i = y * width + x;
      if (paint[i] === 0) continue;
      const p = i * 4;
      lumSum += luminance(data[p], data[p + 1], data[p + 2]);
      xSum += x + 0.5;
      ySum += y + 0.5;
      count++;
      const w = H[6] * (x + 0.5) + H[7] * (y + 0.5) + H[8];
      if (Math.abs(w) < 1e-12) continue;
      const v = (H[3] * (x + 0.5) + H[4] * (y + 0.5) + H[5]) / w;
      if (v < vMin) vMin = v;
      if (v > vMax) vMax = v;
    }
  }
  if (count === 0) return null;

  // |det J| of a homography at (x, y) is |det H| / w^3.
  const cx = xSum / count;
  const cy = ySum / count;
  const wc = H[6] * cx + H[7] * cy + H[8];
  const centroidScale = Math.sqrt(Math.abs(det3(H) / (wc * wc * wc)));

  return {
    meanLum: Math.max(1, lumSum / count),
    vMinFt: vMin / pxPerFt,
    vMaxFt: vMax / pxPerFt,
    centroidScale: Number.isFinite(centroidScale) && centroidScale > 0 ? centroidScale : 1,
  };
}

/**
 * Renders one region's material as a full-size RGBA layer (alpha 0 outside
 * the region and on excluded openings). Each pixel centre is mapped through
 * H into rectified facade space, converted to feet and used to sample the
 * tiled texture, so bricks and seams follow the facade perspective.
 * Opaque materials are relit with the photo's local brightness
 * (shade = clamp(lum / meanLum)), keeping shadows and edges visible.
 */
export function renderRegionLayer(input: RenderRegionLayerInput): PixelBuffer {
  const { base, mask, exclude, texture, isOverlayMaterial } = input;
  assertSameSize(base, mask);
  if (exclude) assertSameSize(base, exclude);

  const { width, height } = base;
  const out: PixelBuffer = { width, height, data: new Uint8ClampedArray(width * height * 4) };
  const strength = Math.min(1, Math.max(0, input.strength || 0));
  const box = maskBoundingBox(mask);
  if (strength === 0 || box === null) return out;

  const H = input.H ?? IDENTITY_MAT3;
  const pxPerFt = input.rectPxPerFt && input.rectPxPerFt > 0 ? input.rectPxPerFt : fallbackPxPerFt(width);
  const paint = paintableMap(mask, exclude, box);
  const stats = measureRegion(base, paint, box, H, pxPerFt);
  if (stats === null) return out;

  const fitHeight = texture.fit === "region-height";
  const tileW = texture.realSizeFt.w;
  const tileH = fitHeight ? Math.max(stats.vMaxFt - stats.vMinFt, 0.1) : texture.realSizeFt.h;
  const levels = texture.mipLevels ?? buildMipChain(texture.pixels);
  const ftPerPx = stats.centroidScale / pxPerFt;
  const texelsPerPx = ftPerPx * Math.max(texture.pixels.width / tileW, texture.pixels.height / tileH);
  const level = levels[chooseMipLevel(levels.length, texelsPerPx)];

  // Rectified px -> texture tiles.
  const uScale = 1 / (pxPerFt * tileW);
  const vScale = 1 / (pxPerFt * tileH);
  const vOffset = fitHeight ? stats.vMinFt / tileH : 0;
  const softEdges = input.softEdges ?? true;
  const invMeanLum = 1 / stats.meanLum;
  const sample = new Float32Array(4);
  const src = base.data;
  const dst = out.data;
  const [h0, h1, h2, h3, h4, h5, h6, h7, h8] = H;

  for (let y = box.y; y < box.y + box.height; y++) {
    const py = y + 0.5;
    for (let x = box.x; x < box.x + box.width; x++) {
      const i = y * width + x;
      if (paint[i] === 0) continue;
      const px = x + 0.5;
      const w = h6 * px + h7 * py + h8;
      if (Math.abs(w) < 1e-12) continue;
      const invW = 1 / w;
      const u = (h0 * px + h1 * py + h2) * invW * uScale;
      const v = (h3 * px + h4 * py + h5) * invW * vScale - vOffset;
      sampleTexture(level, u, v, !fitHeight, sample);

      const p = i * 4;
      let shade = 1;
      if (!isOverlayMaterial) {
        shade = luminance(src[p], src[p + 1], src[p + 2]) * invMeanLum;
        shade = shade < SHADE_MIN ? SHADE_MIN : shade > SHADE_MAX ? SHADE_MAX : shade;
      }
      let alpha = strength * sample[3];
      const onOutline =
        softEdges &&
        ((x > 0 && paint[i - 1] === 0) ||
          (x < width - 1 && paint[i + 1] === 0) ||
          (y > 0 && paint[i - width] === 0) ||
          (y < height - 1 && paint[i + width] === 0));
      if (onOutline) alpha *= 0.5;
      dst[p] = sample[0] * shade;
      dst[p + 1] = sample[1] * shade;
      dst[p + 2] = sample[2] * shade;
      dst[p + 3] = alpha;
    }
  }
  return out;
}

/**
 * Straight-alpha "over" of each layer onto the base, in order (new buffer).
 * Used for export and thumbnails.
 */
export function compositeLayers(base: PixelBuffer, layers: readonly PixelBuffer[]): PixelBuffer {
  const out: PixelBuffer = { width: base.width, height: base.height, data: base.data.slice() };
  const dst = out.data;

  for (const layer of layers) {
    assertSameSize(base, layer);
    const src = layer.data;
    for (let p = 0; p < dst.length; p += 4) {
      const aTop = src[p + 3] / 255;
      if (aTop === 0) continue;
      const aBottom = dst[p + 3] / 255;
      const aOut = aTop + aBottom * (1 - aTop);
      const kBottom = (aBottom * (1 - aTop)) / aOut;
      const kTop = aTop / aOut;
      dst[p] = src[p] * kTop + dst[p] * kBottom;
      dst[p + 1] = src[p + 1] * kTop + dst[p + 1] * kBottom;
      dst[p + 2] = src[p + 2] * kTop + dst[p + 2] * kBottom;
      dst[p + 3] = aOut * 255;
    }
  }
  return out;
}
