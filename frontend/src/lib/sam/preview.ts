import { maskBoundingBox } from "@/lib/imaging/mask-ops";
import type { BinaryMask } from "@/types/geometry";

export interface MaskSprite {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
}

/**
 * Browser-only: paints a mask's bounding box into a small canvas with a
 * solid color (opacity is applied by the Konva node), so the preview never
 * allocates a full-photo canvas.
 */
export function maskToSprite(mask: BinaryMask, rgb: readonly [number, number, number]): MaskSprite | null {
  const box = maskBoundingBox(mask);
  if (!box) return null;
  const canvas = document.createElement("canvas");
  canvas.width = box.width;
  canvas.height = box.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(box.width, box.height);
  const out = image.data;
  for (let y = 0; y < box.height; y++) {
    const src = (box.y + y) * mask.width + box.x;
    const dst = y * box.width;
    for (let x = 0; x < box.width; x++) {
      if (mask.data[src + x] === 0) continue;
      const o = (dst + x) * 4;
      out[o] = rgb[0];
      out[o + 1] = rgb[1];
      out[o + 2] = rgb[2];
      out[o + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return { canvas, x: box.x, y: box.y };
}
