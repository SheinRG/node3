import type { PixelBuffer } from "@/types/geometry";

/**
 * Browser-only: the photo's RGBA pixels at the processed-image size (the
 * coordinate space of regions and masks). The image must be CORS-clean.
 */
export function readImagePixels(image: CanvasImageSource, width: number, height: number): PixelBuffer {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D is not available in this browser.");
  ctx.drawImage(image, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  return { width, height, data };
}

/** JPEG data URL of the photo at the processed-image size (for the detect API). */
export function imageToJpegDataUrl(image: CanvasImageSource, width: number, height: number, quality = 0.85): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available in this browser.");
  ctx.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}
