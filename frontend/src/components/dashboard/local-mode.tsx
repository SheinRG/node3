import { HardDrive } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/** Header chip: projects are stored locally in this browser. */
export function LocalModeChip() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className="inline-flex h-9 items-center gap-2 rounded-full border bg-card px-3 text-sm text-muted-foreground"
        >
          <HardDrive className="size-4 text-sage" aria-hidden="true" />
          Saved locally
        </span>
      </TooltipTrigger>
      <TooltipContent>Projects are saved in this browser</TooltipContent>
    </Tooltip>
  );
}

export function LocalModeBanner() {
  return (
    <div className="mb-8 flex items-start gap-3 rounded-2xl border border-sage/20 bg-sage-soft/70 px-4 py-3.5 sm:px-5">
      <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-card text-sage shadow-soft">
        <HardDrive className="size-4" aria-hidden="true" />
      </span>
      <p className="text-sm leading-relaxed">
        <span className="font-medium">No account needed.</span> Your projects and photos are saved privately in this
        browser. Clearing site data removes them.
      </p>
    </div>
  );
}
