import type { PixelBuffer } from "@/types/geometry";

/**
 * How a texture is laid onto a region:
 * - "tile": repeats in both directions at its real-world size;
 * - "region-height": repeats horizontally, but one tile is stretched over the
 *   region's full height (railings: top rail at the top edge).
 */
export type TextureFit = "tile" | "region-height";

export interface SizeFt {
  w: number;
  h: number;
}

export interface GeneratedTexture {
  /** RGBA; alpha < 255 only for railings and glass */
  pixels: PixelBuffer;
  /** real-world size one tile of `pixels` represents */
  realSizeFt: SizeFt;
  fit: TextureFit;
}
