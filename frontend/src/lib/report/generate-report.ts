import type { Mat3 } from "@/types/geometry";
import type { Region } from "@/types/project";
import { buildReportData, reportFileName } from "./build-report";
import { renderReportImages } from "./report-images";
import type { ReportData, ReportImages, ReportInput } from "./types";

export type ReportStage = "images" | "pdf";

export interface GenerateReportInput {
  report: ReportInput;
  /** full regions (with RLE masks) for the images */
  regions: readonly Region[];
  imageUrl: string;
  imageSize: { width: number; height: number };
  H: Mat3 | null;
  rectPxPerFt: number | null;
  aiRenderUrl: string | null;
}

export interface GeneratedReport {
  blob: Blob;
  fileName: string;
  data: ReportData;
  images: ReportImages;
  warnings: string[];
}

/** Loads the PDF renderer on demand; call early (e.g. when the dialog opens) to prefetch it. */
export function loadReportRenderer() {
  return import("@/components/report/render-report");
}

/**
 * Browser-only pipeline: report data -> images (imaging worker) -> PDF blob.
 * `onProgress` gets the current stage and 0..1 progress within it.
 */
export async function generateReport(
  input: GenerateReportInput,
  onProgress: (stage: ReportStage, fraction: number) => void,
): Promise<GeneratedReport> {
  const rendererPromise = loadReportRenderer();
  // Awaited below; this only stops an early failure from being reported as unhandled.
  rendererPromise.catch(() => undefined);
  const draft = buildReportData(input.report);
  onProgress("images", 0);

  const { images, legend, warnings } = await renderReportImages({
    imageUrl: input.imageUrl,
    imageSize: input.imageSize,
    regions: input.regions,
    refs: draft.regions,
    assignments: input.report.design?.assignments ?? {},
    materials: input.report.materials,
    H: input.H,
    rectPxPerFt: input.rectPxPerFt,
    aiRenderUrl: input.aiRenderUrl,
    onProgress: (f) => onProgress("images", f),
  });

  onProgress("pdf", 0);
  const data: ReportData = { ...draft, hasAiRender: images.aiRender !== null };
  const { renderReportPdf } = await rendererPromise;
  const blob = await renderReportPdf({ data, images, legend });
  onProgress("pdf", 1);

  return { blob, fileName: reportFileName(input.report.projectName, input.report.date), data, images, warnings };
}
