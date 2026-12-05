"use client";

import { ArrowRight } from "lucide-react";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { Button } from "@/components/ui/button";
import { useStepAvailability } from "@/hooks/use-editor-steps";
import { useEstimate } from "@/hooks/use-estimate";
import { formatINR, formatINRRange } from "@/lib/estimation";
import { useEditorStore } from "@/stores/editor-store";
import { AccuracyBadge } from "../estimate/accuracy-badge";

/** Right panel from step 4: live total with accuracy band and material/labour split. */
export function EstimateSummary() {
  const { estimate, calibration } = useEstimate();
  const step = useEditorStore((s) => s.step);
  const canEstimate = useStepAvailability()[5].available;

  return (
    <div className="space-y-5 p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl">Estimate</h2>
        {calibration && <AccuracyBadge calibration={calibration} />}
      </div>
      {!estimate || estimate.lines.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-blueprint p-5 text-sm text-muted-foreground">
          Apply a material to a region and the cost appears here, live.
        </div>
      ) : (
        <>
          <div>
            <AnimatedNumber value={estimate.grandTotal} format={formatINR} className="font-display text-4xl" />
            <p className="tabular mt-1 text-sm text-muted-foreground">
              ±{estimate.accuracyPct}% · {formatINRRange(estimate.low, estimate.high)}
            </p>
          </div>
          <dl className="tabular space-y-1.5 text-sm">
            {[
              ["Materials", estimate.materialTotal],
              ["Labour", estimate.laborTotal],
              ["Contingency", estimate.contingency],
              [estimate.gstEnabled ? `GST ${estimate.gstPct}%` : "GST (off)", estimate.gst],
            ].map(([k, v]) => (
              <div key={String(k)} className="flex justify-between">
                <dt className="text-muted-foreground">{k}</dt>
                <dd>
                  <AnimatedNumber value={Number(v)} format={formatINR} />
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-muted-foreground">Sample rates, edit to match your local quotes.</p>
        </>
      )}
      {step === 4 && (
        <Button variant="outline" className="w-full" disabled={!canEstimate} onClick={() => useEditorStore.getState().setStep(5)}>
          View full estimate <ArrowRight aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
