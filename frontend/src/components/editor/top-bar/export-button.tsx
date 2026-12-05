"use client";

import { FileDown } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useStepAvailability } from "@/hooks/use-editor-steps";
import { cn } from "@/lib/utils";

const ReportDialog = dynamic(() => import("../report/report-dialog").then((m) => m.ReportDialog), {
  ssr: false,
});

const LOCKED_HINT = "Complete the estimate step to export";

/** "Export report": locked until the Estimate step is reachable; the dialog loads on demand. */
export function ExportButton({ compact = false }: { compact?: boolean }) {
  const ready = useStepAvailability()[5].available;
  const [open, setOpen] = useState(false);
  // Mounted on first use and kept, so the dialog can animate out.
  const [requested, setRequested] = useState(false);

  const button = (
    <Button
      variant={ready ? "default" : "outline"}
      size={compact ? "icon" : "default"}
      aria-label={compact || !ready ? (ready ? "Export report" : `Export report. ${LOCKED_HINT}`) : undefined}
      aria-disabled={!ready || undefined}
      onClick={
        ready
          ? () => {
              setRequested(true);
              setOpen(true);
            }
          : undefined
      }
      className={cn(!ready && "cursor-not-allowed opacity-50 hover:bg-background")}
    >
      <FileDown aria-hidden="true" />
      {!compact && "Export report"}
    </Button>
  );

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent side="bottom">{ready ? "Download a PDF report" : LOCKED_HINT}</TooltipContent>
      </Tooltip>
      {requested && <ReportDialog open={open} onOpenChange={setOpen} />}
    </>
  );
}
