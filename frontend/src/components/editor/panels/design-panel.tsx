"use client";

import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStepAvailability } from "@/hooks/use-editor-steps";
import { useEditorStore } from "@/stores/editor-store";
import { AiRenderButton } from "../design/ai-render-button";
import { AssignmentControls } from "../design/assignment-controls";
import { DesignTabs } from "../design/design-tabs";
import { MaterialCatalog } from "../design/material-catalog";
import { RegionPicker } from "../design/region-picker";
import { ViewControls } from "../design/view-controls";

/** Step 4: design variants, region selection, material catalog and preview controls. */
export function DesignPanel() {
  const next = useStepAvailability()[5];
  return (
    <div className="flex min-h-full flex-col gap-5 p-5">
      <DesignTabs />
      <RegionPicker />
      <AssignmentControls />
      <ViewControls />
      <MaterialCatalog />
      <AiRenderButton />
      <div className="mt-auto pt-2">
        <Button className="h-10 w-full" disabled={!next.available} title={next.reason ?? undefined} onClick={() => useEditorStore.getState().setStep(5)}>
          See the estimate <ArrowRight aria-hidden="true" />
        </Button>
        {next.reason && <p className="mt-2 text-center text-xs text-muted-foreground">{next.reason}</p>}
      </div>
    </div>
  );
}
