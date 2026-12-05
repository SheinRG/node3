"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MATERIALS } from "@/data/materials";
import type { EstimateResult } from "@/hooks/use-estimate";
import { getSignedImageUrl } from "@/lib/projects";
import { type GeneratedReport, type ReportStage, generateReport } from "@/lib/report/generate-report";
import type { GenerateReportInput } from "@/lib/report/generate-report";
import { ReportImageError } from "@/lib/report/image-io";
import { useEditorStore } from "@/stores/editor-store";
import type { EditorState } from "@/stores/editor-types";

export type ExportState =
  | { phase: "idle" }
  | { phase: "working"; stage: ReportStage; progress: number }
  | { phase: "done"; report: GeneratedReport; warnings: string[] }
  | { phase: "error"; message: string };

/** Everything the report needs, read from the store at the moment of export. */
export function reportSourceFromState(state: EditorState, result: EstimateResult): GenerateReportInput | null {
  const { estimate, measurements, calibration } = result;
  if (!state.image || !state.imageUrl || !estimate || !calibration) return null;
  const design = state.designs.find((d) => d.id === state.activeDesignId) ?? null;
  const reference = state.scale.reference;
  return {
    report: {
      projectName: state.name,
      date: new Date(),
      regions: state.regions,
      measurements: measurements.list,
      estimate,
      design,
      materials: MATERIALS,
      settings: state.settings,
      calibration: {
        perspectiveApplied: calibration.perspectiveApplied,
        reference: reference ? { preset: reference.preset, lengthFt: reference.lengthFt } : null,
        accuracyPct: calibration.accuracyPct,
        crossCheck: calibration.crossCheck,
      },
      hasAiRender: Boolean(design?.renderPath),
    },
    regions: state.regions,
    imageUrl: state.imageUrl,
    imageSize: { width: state.image.width, height: state.image.height },
    H: calibration.perspectiveApplied ? calibration.H : null,
    rectPxPerFt: calibration.ftPerPx ? 1 / calibration.ftPerPx : null,
    aiRenderUrl: null,
  };
}

async function signRender(path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  try {
    return await getSignedImageUrl(path);
  } catch {
    return null;
  }
}

function errorMessage(error: unknown): string {
  if (error instanceof ReportImageError) return error.message;
  return "Something went wrong while building the PDF. Your project is safe; please try again.";
}

/** Generate -> download state machine for the report dialog; results are dropped after unmount. */
export function useReportExport(result: EstimateResult) {
  const [state, setState] = useState<ExportState>({ phase: "idle" });
  const run = useRef(0);
  const resultRef = useRef(result);
  useEffect(() => {
    resultRef.current = result;
  }, [result]);
  useEffect(() => {
    const runs = run;
    // Unmounting invalidates the job in flight, so late results are ignored.
    return () => {
      runs.current++;
    };
  }, []);

  const start = useCallback(async () => {
    const id = ++run.current;
    const editor = useEditorStore.getState();
    const source = reportSourceFromState(editor, resultRef.current);
    if (!source) {
      setState({ phase: "error", message: "The estimate isn't ready yet. Set the scale and assign materials first." });
      return;
    }
    setState({ phase: "working", stage: "images", progress: 0 });
    try {
      const design = editor.designs.find((d) => d.id === editor.activeDesignId);
      const aiRenderUrl = await signRender(design?.renderPath);
      const report = await generateReport({ ...source, aiRenderUrl }, (stage, progress) => {
        if (id === run.current) setState({ phase: "working", stage, progress });
      });
      const warnings = [...report.warnings];
      if (design?.renderPath && !aiRenderUrl) warnings.push("The AI render couldn't be loaded, so it was left out.");
      if (id === run.current) setState({ phase: "done", report, warnings });
    } catch (error) {
      if (id === run.current) setState({ phase: "error", message: errorMessage(error) });
    }
  }, []);

  const download = useCallback(() => {
    if (state.phase !== "done") return;
    const url = URL.createObjectURL(state.report.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = state.report.fileName;
    document.body.append(link);
    link.click();
    link.remove();
    // Give the browser time to start the download before releasing the blob.
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, [state]);

  return { state, start, download };
}
