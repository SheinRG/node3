"use client";

import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStepAvailability } from "@/hooks/use-editor-steps";
import { useRegionTools } from "@/lib/editor/region-tool-store";
import { useEditorStore } from "@/stores/editor-store";
import { AutoDetectButton } from "../regions/auto-detect-button";
import { RegionDetails } from "../regions/region-details";
import { RegionList } from "../regions/region-list";
import { RegionToolbar } from "../regions/region-toolbar";
import { RegionTypeChips } from "../regions/region-type-chips";
import { SamSection } from "../regions/sam-section";

const TOOL_HINTS: Record<string, string> = {
  select: "Click a region to select it. Drag polygon vertices to adjust, click an edge to add one, Alt+click to remove.",
  polygon: "Click to add points. Click the first point, double-click or press Enter to close. Backspace removes the last point.",
  brush: "Paint to add to the selected region.",
  eraser: "Paint to remove from the selected region.",
};

/** Step 2: tools, new-region type, smart select, auto-detect and the region list. */
export function RegionsPanel() {
  const tool = useEditorStore((s) => s.tool);
  const hasSelection = useEditorStore((s) => s.selectedRegionIds.length === 1);
  const type = useRegionTools((s) => s.newRegionType);
  const setType = useRegionTools((s) => s.setNewRegionType);
  const next = useStepAvailability()[3];

  return (
    <div className="flex min-h-full flex-col gap-5 p-5">
      <RegionToolbar />
      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">New regions are</p>
        <RegionTypeChips value={type} onSelect={setType} />
      </div>
      {tool === "sam" ? (
        <SamSection />
      ) : (
        <p className="text-sm leading-relaxed text-muted-foreground">
          {(tool === "brush" || tool === "eraser") && !hasSelection
            ? "Select one region first, then paint to fix its edges."
            : TOOL_HINTS[tool] ?? ""}
        </p>
      )}
      <AutoDetectButton />
      <RegionDetails />
      <RegionList />
      <div className="mt-auto pt-2">
        <Button
          className="h-10 w-full"
          disabled={!next.available}
          title={next.reason ?? undefined}
          onClick={() => useEditorStore.getState().setStep(3)}
        >
          Continue to scale <ArrowRight aria-hidden="true" />
        </Button>
        {next.reason && <p className="mt-2 text-center text-xs text-muted-foreground">{next.reason}</p>}
      </div>
    </div>
  );
}
