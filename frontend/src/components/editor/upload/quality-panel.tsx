"use client";

import { ArrowRight, ImagePlus, LoaderCircle, RotateCw } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import type { UploadPhase } from "@/hooks/use-editor-upload";
import type { QualityReport } from "@/lib/imaging/quality";
import { CHECKLIST_DURATION, QualityChecklist } from "./quality-checklist";

export interface QualityPanelProps {
  /** "existing": the project's saved photo, nothing in progress */
  phase: UploadPhase | "existing";
  report: QualityReport | null;
  note: string | null;
  error: string | null;
  hasExistingPhoto: boolean;
  onRetryUpload: () => void;
  onChooseAnother: () => void;
  onKeepCurrent: () => void;
  onContinue: () => void;
}

const STAGE_GHOST = "text-stone-300 hover:bg-white/10 hover:text-white";

function heading(phase: QualityPanelProps["phase"], report: QualityReport | null): string {
  if (phase === "processing") return "Checking your photo";
  if (phase === "uploading") return "Saving your photo";
  if (phase === "rejected") return "This photo can't be used";
  if (phase === "error") return "Upload failed";
  return report?.overall === "warn" ? "Ready, with a few caveats" : "Your photo is ready";
}

/** Step 1 side card: the animated checklist, verdict, guidance and next actions. */
export function QualityPanel(props: QualityPanelProps) {
  const { phase, report, note, error, hasExistingPhoto } = props;
  const busy = phase === "processing" || phase === "uploading";
  const ready = phase === "done" || phase === "existing";
  const guidance = report && report.overall !== "pass" ? report.guidance : [];

  return (
    <section
      aria-labelledby="quality-heading"
      className="w-full rounded-2xl border border-stage-line bg-stage-raised p-5 text-stone-100 shadow-lifted"
    >
      <div className="flex items-center gap-2">
        {busy && <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-stone-400" />}
        <h2 id="quality-heading" className="font-display text-2xl leading-tight">
          {heading(phase, report)}
        </h2>
      </div>
      <p aria-live="polite" className="mt-1 text-sm text-stone-400">
        {phase === "processing" && "Fixing orientation, resizing and checking quality on your device."}
        {phase === "uploading" && "Uploading to your private project storage…"}
        {phase === "error" && error}
        {phase === "rejected" && "Fix the issue below and try again with another photo."}
        {ready && (report ? "All checks done. On to marking regions." : "This photo is saved to your project.")}
      </p>

      {phase === "existing" && error && (
        <p role="alert" className="mt-3 rounded-lg bg-primary/15 px-3 py-2 text-xs leading-relaxed text-orange-200">
          {error}
        </p>
      )}

      {(report || busy) && (
        <div className="mt-5 border-t border-stage-line pt-5">
          <QualityChecklist report={report} />
        </div>
      )}

      {guidance.length > 0 && (
        <motion.ul
          className="mt-5 grid gap-1.5 rounded-lg bg-white/4 p-3 text-xs leading-relaxed text-stone-300"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: CHECKLIST_DURATION }}
        >
          {guidance.map((tip) => (
            <li key={tip} className="flex gap-2">
              <span aria-hidden="true" className="mt-1.5 size-1 shrink-0 rounded-full bg-stone-400" />
              {tip}
            </li>
          ))}
        </motion.ul>
      )}

      {note && <p className="mt-4 text-xs text-stone-500">{note}</p>}

      <div className="mt-5 flex flex-wrap gap-2">
        {phase === "rejected" && (
          <>
            <Button size="lg" onClick={props.onChooseAnother}>
              <ImagePlus aria-hidden="true" /> Try another photo
            </Button>
            {hasExistingPhoto && (
              <Button size="lg" variant="ghost" className={STAGE_GHOST} onClick={props.onKeepCurrent}>
                Keep current photo
              </Button>
            )}
          </>
        )}
        {phase === "error" && (
          <>
            <Button size="lg" onClick={props.onRetryUpload}>
              <RotateCw aria-hidden="true" /> Retry upload
            </Button>
            <Button size="lg" variant="ghost" className={STAGE_GHOST} onClick={props.onChooseAnother}>
              Choose another photo
            </Button>
          </>
        )}
        {(ready || phase === "uploading") && (
          <>
            <Button size="lg" disabled={!ready} onClick={props.onContinue}>
              Continue to regions <ArrowRight aria-hidden="true" />
            </Button>
            <Button size="lg" variant="ghost" className={STAGE_GHOST} disabled={!ready} onClick={props.onChooseAnother}>
              Replace photo
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
