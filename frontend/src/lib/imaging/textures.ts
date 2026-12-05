import type { PixelBuffer } from "@/types/geometry";
import type { TextureId } from "@/types/material";
import { createPixels, createRng, hashString, parseHexColor, type Rgb, type Rng } from "./procedural";
import { buildMipChain, chooseMipLevel, sampleTexture } from "./texture-sampler";
import type { GeneratedTexture } from "./texture-types";
import { generateFlat, generateSand, generateStucco } from "./textures-finish";
import { generateBrick, generateLedgestone, generatePorcelain } from "./textures-masonry";
import { generateAcp, generateWood } from "./textures-panel";
import { generateGlassRailing, generateMsRailing, generateSsRailing } from "./textures-railing";
import { generateSandstone, generateSlate } from "./textures-stone";

export type { GeneratedTexture, SizeFt, TextureFit } from "./texture-types";

interface TextureSpec {
  generate: (color: Rgb, rng: Rng) => GeneratedTexture;
  /** glass / railings are alpha-blended over the photo instead of shaded */
  overlay: boolean;
  /** real-world width (ft) shown in a material card swatch */
  swatchFt: number;
}

const TEXTURE_SPECS: Record<TextureId, TextureSpec> = {
  flat: { generate: generateFlat, overlay: false, swatchFt: 1 },
  "texture-sand": { generate: generateSand, overlay: false, swatchFt: 1.5 },
  "texture-stucco": { generate: generateStucco, overlay: false, swatchFt: 3 },
  "stone-slate": { generate: generateSlate, overlay: false, swatchFt: 3 },
  "stone-sandstone": { generate: generateSandstone, overlay: false, swatchFt: 3 },
  "stone-ledge": { generate: generateLedgestone, overlay: false, swatchFt: 2.5 },
  "tile-brick": { generate: generateBrick, overlay: false, swatchFt: 3 },
  "tile-porcelain": { generate: generatePorcelain, overlay: false, swatchFt: 4 },
  "panel-acp": { generate: generateAcp, overlay: false, swatchFt: 12 },
  "panel-wood": { generate: generateWood, overlay: false, swatchFt: 3 },
  "railing-glass": { generate: generateGlassRailing, overlay: true, swatchFt: 3.5 },
  "railing-ms": { generate: generateMsRailing, overlay: true, swatchFt: 3.5 },
  "railing-ss": { generate: generateSsRailing, overlay: true, swatchFt: 3.5 },
};

export const TEXTURE_IDS = Object.keys(TEXTURE_SPECS) as TextureId[];

/** True for glass and railings, which are alpha-blended rather than shaded. */
export function isOverlayTexture(textureId: TextureId): boolean {
  return TEXTURE_SPECS[textureId].overlay;
}

export interface TextureOptions {
  /** defaults to a hash of the texture id, so the pattern is stable across colors */
  seed?: number;
}

/**
 * Generates a seamless, deterministic texture tile tinted with `colorHex`
 * (max 384 px per side). Same inputs always give the same pixels.
 */
export function generateTexture(
  textureId: TextureId,
  colorHex: string,
  options: TextureOptions = {},
): GeneratedTexture {
  const spec = TEXTURE_SPECS[textureId];
  const seed = options.seed ?? hashString(textureId);
  return spec.generate(parseHexColor(colorHex), createRng(seed));
}

/** Neutral wall-like backdrop so glass and railing swatches stay readable. */
const SWATCH_BACKDROP: Rgb = { r: 222, g: 218, b: 210 };

/**
 * Small opaque square preview for material cards, showing `swatchFt` of the
 * material (one railing height for railings), area-filtered from the texture.
 */
export function generateSwatch(textureId: TextureId, colorHex: string, sizePx: number): PixelBuffer {
  const size = Math.max(1, Math.round(sizePx));
  const texture = generateTexture(textureId, colorHex);
  const { realSizeFt, fit } = texture;
  const spanFt = TEXTURE_SPECS[textureId].swatchFt;
  const uSpan = spanFt / realSizeFt.w;
  const vSpan = fit === "region-height" ? 1 : spanFt / realSizeFt.h;

  const levels = buildMipChain(texture.pixels);
  const texelsPerPixel = Math.max(
    (uSpan * texture.pixels.width) / size,
    (vSpan * texture.pixels.height) / size,
  );
  const level = levels[chooseMipLevel(levels.length, texelsPerPixel)];
  const out = createPixels(size, size);
  const sample = new Float32Array(4);
  const SUB = 2; // 2x2 supersampling

  for (let y = 0; y < size; y++) {
    const backdrop = 1.04 - (0.08 * y) / size;
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < SUB; sy++) {
        for (let sx = 0; sx < SUB; sx++) {
          const u = ((x + (sx + 0.5) / SUB) / size) * uSpan;
          const v = ((y + (sy + 0.5) / SUB) / size) * vSpan;
          sampleTexture(level, u, v, fit === "tile", sample);
          const a = sample[3] / 255;
          r += sample[0] * a + SWATCH_BACKDROP.r * backdrop * (1 - a);
          g += sample[1] * a + SWATCH_BACKDROP.g * backdrop * (1 - a);
          b += sample[2] * a + SWATCH_BACKDROP.b * backdrop * (1 - a);
        }
      }
      const i = (y * size + x) * 4;
      const n = SUB * SUB;
      out.data[i] = r / n;
      out.data[i + 1] = g / n;
      out.data[i + 2] = b / n;
      out.data[i + 3] = 255;
    }
  }
  return out;
}
