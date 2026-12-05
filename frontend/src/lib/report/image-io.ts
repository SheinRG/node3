import { get2dContext } from "@/lib/imaging/canvas-utils";
import type { PixelBuffer } from "@/types/geometry";
import type { ReportImage } from "./types";

/** Browser-only image helpers for the PDF report. */

export const REPORT_MAX_SIDE = 2000;
export const REPORT_JPEG_QUALITY = 0.88;

export class ReportImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReportImageError";
  }
}

async function decodeImage(src: string, cors: boolean): Promise<HTMLImageElement> {
  const img = new Image();
  // Signed storage URLs are cross-origin: without this the canvas is tainted.
  if (cors) img.crossOrigin = "anonymous";
  img.decoding = "async";
  img.src = src;
  await img.decode();
  return img;
}

/**
 * Loads an image for canvas use. Falls back to fetching the bytes into a
 * short-lived object URL (revoked right after decoding) when direct loading
 * fails, e.g. on a flaky first request.
 */
export async function loadImage(src: string): Promise<HTMLImageElement> {
  const local = src.startsWith("data:") || src.startsWith("blob:");
  try {
    return await decodeImage(src, !local);
  } catch {
    if (local) throw new ReportImageError("Couldn't read the project photo.");
  }
  let objectUrl: string | null = null;
  try {
    const response = await fetch(src, { mode: "cors", credentials: "omit" });
    if (!response.ok) throw new ReportImageError(`Couldn't download an image for the report (HTTP ${response.status}).`);
    objectUrl = URL.createObjectURL(await response.blob());
    return await decodeImage(objectUrl, false);
  } catch (error) {
    if (error instanceof ReportImageError) throw error;
    throw new ReportImageError("Couldn't download an image for the report. Check your connection and try again.");
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

export function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

/** Draws `image` stretched to exactly width × height (the processed-photo size masks use). */
export function drawToCanvas(image: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = createCanvas(width, height);
  const ctx = get2dContext(canvas);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function canvasPixels(canvas: HTMLCanvasElement): PixelBuffer {
  const data = get2dContext(canvas).getImageData(0, 0, canvas.width, canvas.height).data;
  return { width: canvas.width, height: canvas.height, data };
}

/** Scale that brings the long side to at most REPORT_MAX_SIDE (never above `maxUpscale`). */
export function reportScale(width: number, height: number, maxUpscale = 1): number {
  return Math.min(maxUpscale, REPORT_MAX_SIDE / Math.max(width, height, 1));
}

/** JPEG data URL of a canvas, downscaled so the long side fits REPORT_MAX_SIDE. */
export function canvasToReportImage(canvas: HTMLCanvasElement): ReportImage {
  const scale = reportScale(canvas.width, canvas.height);
  const out = scale < 1 ? drawToCanvas(canvas, canvas.width * scale, canvas.height * scale) : canvas;
  return {
    dataUrl: out.toDataURL("image/jpeg", REPORT_JPEG_QUALITY),
    width: out.width,
    height: out.height,
  };
}

/** Loads any image URL straight into a report JPEG (used for the AI render). */
export async function urlToReportImage(src: string): Promise<ReportImage> {
  const image = await loadImage(src);
  const scale = reportScale(image.naturalWidth, image.naturalHeight);
  return canvasToReportImage(drawToCanvas(image, image.naturalWidth * scale, image.naturalHeight * scale));
}
