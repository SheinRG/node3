import { ImageLoadError, loadImageFile } from "@/lib/imaging/image-load";
import { analyzeQuality, type QualityReport } from "@/lib/imaging/quality";
import { runQualityCheck } from "@/lib/imaging/worker-client";
import { projectErrorMessage } from "@/lib/projects/errors";
import { uploadProjectImage } from "@/lib/projects/storage";

/** A photo after EXIF fix, downscale and quality check, ready to upload. */
export interface ProcessedPhoto {
  blob: Blob;
  /** object URL of `blob`; whoever ends up owning it must revoke it */
  previewUrl: string;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  wasDownscaled: boolean;
  report: QualityReport;
}

/** Decodes, downscales and checks a photo. Throws ImageLoadError with a friendly message. */
export async function processPhoto(file: File): Promise<ProcessedPhoto> {
  const loaded = await loadImageFile(file);
  const original = { width: loaded.originalWidth, height: loaded.originalHeight };
  let report: QualityReport;
  try {
    report = await runQualityCheck(loaded.pixels, original);
  } catch {
    // Worker unavailable (old browser, CSP): same checks on the main thread.
    report = analyzeQuality(loaded.pixels, original);
  }
  loaded.canvas.width = 0; // free the processing canvas early

  return {
    blob: loaded.blob,
    previewUrl: URL.createObjectURL(loaded.blob),
    width: loaded.width,
    height: loaded.height,
    originalWidth: loaded.originalWidth,
    originalHeight: loaded.originalHeight,
    wasDownscaled: loaded.wasDownscaled,
    report,
  };
}

/** Uploads the processed JPEG as the project's original photo; returns the storage path. */
export function uploadPhoto(ownerId: string, projectId: string, photo: ProcessedPhoto): Promise<string> {
  return uploadProjectImage(ownerId, projectId, "original", photo.blob);
}

export function photoErrorMessage(error: unknown): string {
  if (error instanceof ImageLoadError) return error.message;
  return projectErrorMessage(error);
}

export function downscaleNote(photo: ProcessedPhoto): string | null {
  if (!photo.wasDownscaled) return null;
  return `Resized from ${photo.originalWidth} × ${photo.originalHeight} to ${photo.width} × ${photo.height} px for fast, private in-browser processing.`;
}
