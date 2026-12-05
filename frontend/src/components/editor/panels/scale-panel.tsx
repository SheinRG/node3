"use client";

import { ArrowRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useCalibration } from "@/hooks/use-calibration";
import { useStepAvailability } from "@/hooks/use-editor-steps";
import { useEditorStore } from "@/stores/editor-store";
import { AccuracyBadge } from "../estimate/accuracy-badge";
import { RectifiedPreview } from "../scale/rectified-preview";
import { ReferenceSection } from "../scale/reference-section";

/** Step 3: perspective correction (4 corners, skippable) + reference scale. */
export function ScalePanel() {
  const skipped = useEditorStore((s) => s.perspective.skipped);
  const hasCorners = useEditorStore((s) => s.perspective.corners !== null);
  const calibration = useCalibration();
  const next = useStepAvailability()[4];

  return (
    <div className="flex min-h-full flex-col gap-6 p-5">
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium">1. Straighten the facade</h3>
          {calibration && <AccuracyBadge calibration={calibration} />}
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Drag the four orange handles onto the corners of the main facade wall. This corrects the camera angle so areas
          are measured as if you stood straight in front.
        </p>
        {calibration?.perspectiveError && !skipped && (
          <p role="alert" className="rounded-lg bg-[#fbf1dc] px-3 py-2 text-xs text-[#8a5a00]">{calibration.perspectiveError}</p>
        )}
        <RectifiedPreview />
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="skip-perspective" className="text-sm">Skip perspective (less accurate)</label>
          <Switch
            id="skip-perspective"
            checked={skipped}
            onCheckedChange={(value) =>
              useEditorStore.getState().setPerspective(value ? { skipped: true, corners: null } : { skipped: false })
            }
          />
        </div>
        {hasCorners && !skipped && (
          <Button variant="ghost" size="sm" onClick={() => useEditorStore.getState().setPerspective({ corners: null })}>
            <RotateCcw aria-hidden="true" /> Reset corners
          </Button>
        )}
      </section>
      <ReferenceSection />
      <div className="mt-auto pt-2">
        <Button
          className="h-10 w-full"
          disabled={!next.available}
          title={next.reason ?? undefined}
          onClick={() => useEditorStore.getState().setStep(4)}
        >
          Continue to design <ArrowRight aria-hidden="true" />
        </Button>
        {next.reason && <p className="mt-2 text-center text-xs text-muted-foreground">{next.reason}</p>}
      </div>
    </div>
  );
}
