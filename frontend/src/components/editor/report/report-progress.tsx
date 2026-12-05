"use client";

import { Check, LoaderCircle } from "lucide-react";
import { motion } from "motion/react";
import { Progress } from "@/components/ui/progress";
import type { ReportStage } from "@/lib/report/generate-report";
import { cn } from "@/lib/utils";

const STEPS: { stage: ReportStage; label: string; hint: string }[] = [
  { stage: "images", label: "Rendering images", hint: "Redesign, region map and photo at print sharpness" },
  { stage: "pdf", label: "Building PDF", hint: "Tables, formulas and the cost chart" },
];

/** Two-step progress for PDF generation, driven by the real pipeline stages. */
export function ReportProgress({ stage, progress }: { stage: ReportStage; progress: number }) {
  const activeIndex = STEPS.findIndex((s) => s.stage === stage);
  const overall = Math.round(((activeIndex + Math.min(1, progress)) / STEPS.length) * 100);
  return (
    <div className="grid gap-3" role="status" aria-live="polite">
      <ol className="grid gap-2">
        {STEPS.map((step, i) => {
          const state = i < activeIndex ? "done" : i === activeIndex ? "active" : "pending";
          return (
            <motion.li
              key={step.stage}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, type: "spring", stiffness: 300, damping: 30 }}
              className="flex items-start gap-3"
            >
              <span
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                  state === "done" && "border-sage bg-sage text-white",
                  state === "active" && "border-primary text-primary",
                  state === "pending" && "border-line text-ink-muted",
                )}
                aria-hidden="true"
              >
                {state === "done" ? <Check className="size-3" /> : null}
                {state === "active" ? <LoaderCircle className="size-3 animate-spin motion-reduce:animate-none" /> : null}
              </span>
              <span className="grid">
                <span className={cn("text-sm", state === "pending" ? "text-ink-muted" : "text-ink")}>
                  {step.label}
                  {state === "active" && step.stage === "images" ? (
                    <span className="tabular ml-2 text-ink-muted">{Math.round(progress * 100)}%</span>
                  ) : null}
                </span>
                <span className="text-xs text-ink-muted">{step.hint}</span>
              </span>
            </motion.li>
          );
        })}
      </ol>
      <Progress value={overall} aria-label="Report progress" />
    </div>
  );
}
