"use client";

import { Calculator, PanelBottomOpen } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { STEP_META } from "@/lib/editor/steps";
import { useEditorStore } from "@/stores/editor-store";
import { EstimateSummary } from "./estimate-summary";
import { StepPanelBody } from "./left-panel";

type SheetKind = "tools" | "estimate";

/** Below 1024px: a bottom bar that opens the step panel or the estimate in a bottom sheet. */
export function MobilePanels() {
  const step = useEditorStore((s) => s.step);
  const [open, setOpen] = useState(false);
  // Kept while the sheet animates out so its content doesn't swap mid-exit.
  const [kind, setKind] = useState<SheetKind>("tools");
  const show = (next: SheetKind) => {
    setKind(next);
    setOpen(true);
  };
  const meta = STEP_META[step];
  const showEstimate = step >= 4;

  return (
    <>
      <div className="flex shrink-0 gap-2 border-t bg-card p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <Button variant="outline" size="lg" className="flex-1" onClick={() => show("tools")}>
          <PanelBottomOpen aria-hidden="true" />
          {step === 1 ? "Photo tips" : `${meta.label} panel`}
        </Button>
        {showEstimate && (
          <Button variant="outline" size="lg" className="flex-1" onClick={() => show("estimate")}>
            <Calculator aria-hidden="true" />
            Estimate
          </Button>
        )}
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[80dvh] gap-0 rounded-t-2xl">
          <SheetHeader className="border-b">
            <SheetTitle className="font-display text-xl font-normal">
              {kind === "estimate" ? "Estimate" : meta.label}
            </SheetTitle>
            <SheetDescription>
              {kind === "estimate" ? "Live total for the active design." : meta.hint}
            </SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {kind === "estimate" ? <EstimateSummary /> : <StepPanelBody step={step} />}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
