"use client";

import { CircleAlert, CircleCheck, Download, FileText, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useEstimate } from "@/hooks/use-estimate";
import { formatINR, formatNumber, formatSqft } from "@/lib/estimation";
import { loadReportRenderer } from "@/lib/report/generate-report";
import { useEditorStore } from "@/stores/editor-store";
import { ReportPreview } from "./report-preview";
import { ReportProgress } from "./report-progress";
import { useReportExport } from "./use-report-export";

export interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const spring = { type: "spring", stiffness: 300, damping: 30 } as const;

function fileSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${formatNumber(bytes / 1024 / 1024, 1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function Note({ tone, children }: { tone: "info" | "success" | "error"; children: ReactNode }) {
  const styles = {
    info: "border-line bg-paper text-ink-muted",
    success: "border-sage/20 bg-sage-soft text-sage",
    error: "border-destructive/20 bg-destructive/5 text-destructive",
  }[tone];
  const Icon = tone === "success" ? CircleCheck : tone === "error" ? CircleAlert : FileText;
  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${styles}`}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="grid gap-1">{children}</div>
    </div>
  );
}

/** Lives inside DialogContent, so every opening starts from a fresh preview. */
function ReportFlow() {
  const result = useEstimate();
  const { estimate, measurements } = result;
  const { state, start, download } = useReportExport(result);
  const name = useEditorStore((s) => s.name);
  const imageUrl = useEditorStore((s) => s.imageUrl);
  const regionCount = useEditorStore((s) => s.regions.filter((r) => !r.suggested).length);
  const hasAiRender = useEditorStore((s) => Boolean(s.designs.find((d) => d.id === s.activeDesignId)?.renderPath));

  const stats = useMemo(() => {
    const area = estimate?.lines.reduce((sum, l) => sum + (l.quantity.measureUnit === "sqft" ? l.quantity.measure : 0), 0) ?? 0;
    return [
      { label: "Area covered", value: area > 0 ? formatSqft(area) : "–" },
      { label: "Regions", value: String(regionCount) },
      { label: "Materials", value: String(estimate?.lines.length ?? 0) },
    ];
  }, [estimate, regionCount]);

  const ready = estimate !== null && imageUrl !== null && measurements.status !== "pending";
  const working = state.phase === "working";

  return (
    <motion.div className="grid gap-5" initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={spring}>
      <ReportPreview
        projectName={name}
        imageSrc={state.phase === "done" ? state.report.images.redesigned.dataUrl : imageUrl}
        total={estimate ? formatINR(estimate.grandTotal) : "–"}
        band={estimate ? `±${formatNumber(estimate.accuracyPct, 0)}%` : ""}
        stats={stats}
        hasAiRender={hasAiRender}
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={state.phase} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18, ease: "easeOut" }}>
          {state.phase === "idle" && !ready ? (
            <Note tone="info">
              {measurements.status === "pending"
                ? "Updating measurements. The report will be ready in a moment."
                : "Set the scale reference and assign materials to see a full estimate in the report."}
            </Note>
          ) : null}
          {state.phase === "idle" && ready && estimate.lines.length === 0 ? (
            <Note tone="info">No materials are assigned yet, so the quantity and cost tables will be empty.</Note>
          ) : null}
          {state.phase === "working" ? <ReportProgress stage={state.stage} progress={state.progress} /> : null}
          {state.phase === "done" ? (
            <Note tone="success">
              <span>
                Your report is ready: <span className="font-medium break-all">{state.report.fileName}</span> ({fileSize(state.report.blob.size)})
              </span>
              {state.warnings.map((w) => (
                <span key={w} className="text-xs text-ink-muted">{w}</span>
              ))}
            </Note>
          ) : null}
          {state.phase === "error" ? (
            <Note tone="error">
              <span className="font-medium">We couldn&apos;t build the PDF.</span>
              <span>{state.message}</span>
            </Note>
          ) : null}
        </motion.div>
      </AnimatePresence>

      <DialogFooter className="-mx-6 -mb-6 px-6">
        {state.phase === "done" ? (
          <>
            <Button variant="ghost" onClick={() => void start()}>
              <RotateCcw aria-hidden="true" /> Generate again
            </Button>
            <Button onClick={download} className="h-9">
              <Download aria-hidden="true" /> Download PDF
            </Button>
          </>
        ) : (
          <>
            <DialogClose asChild>
              <Button variant="outline" className="h-9">
                Close
              </Button>
            </DialogClose>
            <Button onClick={() => void start()} disabled={!ready || working} className="h-9">
              {state.phase === "error" ? <RotateCcw aria-hidden="true" /> : <FileText aria-hidden="true" />}
              {working ? "Generating…" : state.phase === "error" ? "Try again" : "Generate PDF"}
            </Button>
          </>
        )}
      </DialogFooter>
    </motion.div>
  );
}

/** "Export report": preview, client-side PDF generation with progress, then download. */
export function ReportDialog({ open, onOpenChange }: ReportDialogProps) {
  // Start fetching the PDF renderer while the user reads the preview.
  useEffect(() => {
    if (open) loadReportRenderer().catch(() => undefined);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto p-6 sm:max-w-2xl">
        <DialogHeader>
          <p className="text-xs font-medium tracking-[0.16em] text-primary uppercase">Report</p>
          <DialogTitle className="font-display text-3xl leading-tight font-normal">Export a contractor-ready PDF</DialogTitle>
          <DialogDescription>
            Before and after, region map, measurements, quantities with formulas and the full cost breakdown, on A4.
          </DialogDescription>
        </DialogHeader>
        <ReportFlow />
      </DialogContent>
    </Dialog>
  );
}
