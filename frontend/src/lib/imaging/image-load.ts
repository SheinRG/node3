import type { PixelBuffer } from "@/types/geometry";
import { canvasToBlob, get2dContext } from "./canvas-utils";

/** Browser-only: file validation, EXIF-aware decoding and downscaling. */

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_PROCESSING_SIDE = 1600;
export const JPEG_QUALITY = 0.9;

const SUPPORTED: Record<string, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};
const HEIC: Record<string, string[]> = {
  "image/heic": [".heic"],
  "image/heif": [".heif"],
};

/** Ready-made `accept` map for react-dropzone / file inputs. */
export const IMAGE_ACCEPT: Record<string, string[]> = { ...SUPPORTED, ...HEIC };

export const HEIC_UNSUPPORTED_MESSAGE =
  "This browser can't open HEIC photos. On iPhone, set Camera > Formats to \"Most Compatible\", or export the photo as JPG and upload that.";

export class ImageLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageLoadError";
  }
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot).toLowerCase() : "";
}

function matches(file: File, table: Record<string, string[]>): boolean {
  const type = file.type.toLowerCase();
  if (type in table) return true;
  // Some systems (e.g. Windows for HEIC) report an empty MIME type.
  const ext = extensionOf(file.name);
  return Object.values(table).some((exts) => exts.includes(ext));
}

export function isHeicFile(file: File): boolean {
  return matches(file, HEIC);
}

/**
 * Synchronous checks before decoding. Returns a user-facing message, or null
 * if the file may proceed. HEIC/HEIF passes here; whether this browser can
 * decode it is only known in loadImageFile, which then throws
 * HEIC_UNSUPPORTED_MESSAGE.
 */
export function validateImageFile(file: File): string | null {
  if (!matches(file, SUPPORTED) && !isHeicFile(file)) {
    return "Unsupported file type. Please upload a JPG, PNG or WEBP photo.";
  }
  if (file.size === 0) return "This file is empty. Please choose another photo.";
  if (file.size > MAX_IMAGE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `This photo is ${mb} MB; the limit is 15 MB. Try a smaller export of the same photo.`;
  }
  return null;
}

export interface LoadedImage {
  /** processed image (EXIF-rotated, downscaled, flattened on white) */
  canvas: HTMLCanvasElement;
  pixels: PixelBuffer;
  width: number;
  height: number;
  /** size after EXIF rotation, before downscaling */
  originalWidth: number;
  originalHeight: number;
  wasDownscaled: boolean;
  /** JPEG of the processed image, ready for upload */
  blob: Blob;
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function drawSmooth(ctx: CanvasRenderingContext2D, source: CanvasImageSource, width: number, height: number) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, width, height);
}

/**
 * Resizes in steps of at most 2x: a single large-ratio drawImage samples too
 * few source pixels and aliases (jagged edges, moiré on brick).
 */
function resizeToCanvas(bitmap: ImageBitmap, width: number, height: number): HTMLCanvasElement {
  let source: CanvasImageSource = bitmap;
  let w = bitmap.width;
  let h = bitmap.height;
  let previous: HTMLCanvasElement | null = null;

  while (w > width * 2 && h > height * 2) {
    w = Math.max(width, Math.round(w / 2));
    h = Math.max(height, Math.round(h / 2));
    const step = createCanvas(w, h);
    drawSmooth(get2dContext(step), source, w, h);
    if (previous) previous.width = 0; // release memory early (Safari limits)
    previous = step;
    source = step;
  }

  const canvas = createCanvas(width, height);
  const ctx = get2dContext(canvas);
  ctx.fillStyle = "#ffffff"; // flatten transparent PNGs; JPEG has no alpha
  ctx.fillRect(0, 0, width, height);
  drawSmooth(ctx, source, width, height);
  if (previous) previous.width = 0;
  return canvas;
}

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ImageLoadError(
      isHeicFile(file)
        ? HEIC_UNSUPPORTED_MESSAGE
        : "We couldn't read this image. The file may be damaged; please try another photo.",
    );
  }
}

/**
 * Decodes a photo with its EXIF orientation applied, downscales it to at
 * most `maxSide` px on the long side, and returns pixels plus a JPEG blob.
 * Throws ImageLoadError with a user-facing message on failure.
 */
export async function loadImageFile(file: File, maxSide = MAX_PROCESSING_SIDE): Promise<LoadedImage> {
  const problem = validateImageFile(file);
  if (problem) throw new ImageLoadError(problem);

  const bitmap = await decode(file);
  try {
    const originalWidth = bitmap.width;
    const originalHeight = bitmap.height;
    const scale = Math.min(1, maxSide / Math.max(originalWidth, originalHeight));
    const width = Math.max(1, Math.round(originalWidth * scale));
    const height = Math.max(1, Math.round(originalHeight * scale));

    const canvas = resizeToCanvas(bitmap, width, height);
    const imageData = get2dContext(canvas).getImageData(0, 0, width, height);
    const blob = await canvasToBlob(canvas, "image/jpeg", JPEG_QUALITY);

    return {
      canvas,
      pixels: { width, height, data: imageData.data },
      width,
      height,
      originalWidth,
      originalHeight,
      wasDownscaled: scale < 1,
      blob,
    };
  } finally {
    bitmap.close();
  }
}

/** Fetches an image URL (e.g. a sample house) as a File for the normal upload flow. */
export async function loadImageFromUrl(url: string, fileName?: string): Promise<File> {
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new ImageLoadError("Couldn't download the photo. Check your connection and try again.");
  }
  if (!response.ok) throw new ImageLoadError(`Couldn't load the photo (HTTP ${response.status}).`);

  const blob = await response.blob();
  const name = fileName ?? (new URL(url, window.location.href).pathname.split("/").pop() || "photo.jpg");
  const type = blob.type || Object.keys(SUPPORTED).find((t) => SUPPORTED[t].includes(extensionOf(name))) || "image/jpeg";
  return new File([blob], name, { type });
}
