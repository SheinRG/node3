"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Calibration } from "@/lib/estimation";
import { cn } from "@/lib/utils";
import { accuracyInfo } from "./estimate-math";

/** "±10% · calibrated" (sage) or "±20% · no perspective" (amber), with the reason in a tooltip. */
export function AccuracyBadge({ calibration, className }: { calibration: Calibration; className?: string }) {
  const info = accuracyInfo({
    accuracyPct: calibration.accuracyPct,
    perspectiveApplied: calibration.perspectiveApplied,
    crossCheckWarn: calibration.crossCheck?.warn ?? false,
  });
  const Icon = info.tone === "good" ? CircleCheck : TriangleAlert;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-6 items-center gap-1 rounded-full px-2 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            info.tone === "good" ? "bg-sage-soft text-sage" : "bg-[#fbf1dc] text-[#8a5a00]",
            className,
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" />
          <span className="tabular">{info.label}</span>
          <span className="sr-only">. {info.explanation}</span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-64 leading-relaxed">
        {info.explanation}
      </TooltipContent>
    </Tooltip>
  );
}
