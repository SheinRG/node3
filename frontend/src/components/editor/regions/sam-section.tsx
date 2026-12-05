"use client";

import { Check, Loader2, RotateCw, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { REGION_TYPE_META } from "@/data/region-types";
import { useSam } from "@/hooks/use-sam";
import { useSamSession } from "@/hooks/use-sam-session";
import { createMaskRegion } from "@/lib/editor/region-actions";
import { useRegionTools } from "@/lib/editor/region-tool-store";
import { cn } from "@/lib/utils";

function SamStatus() {
  const sam = useSam();
  if (sam.status === "error") {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm">
        <p className="font-medium text-destructive">Smart select is unavailable</p>
        <p className="mt-1 text-muted-foreground">{sam.message ?? "The model couldn't load."} Use the polygon tool instead.</p>
        <Button size="sm" variant="outline" className="mt-2" onClick={sam.retry}>
          <RotateCw aria-hidden="true" /> Try again
        </Button>
      </div>
    );
  }
  if (!sam.isReady) {
    const label = sam.status === "encoding" ? "Analyzing facade" : "Loading model";
    const pct = sam.progress === null ? null : Math.round(sam.progress * 100);
    return (
      <div className="rounded-xl border bg-background p-3" aria-live="polite">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
          {label}
          {pct !== null && sam.status === "loading" ? <span className="tabular text-muted-foreground">{pct}%</span> : null}
        </p>
        <Progress className="mt-2 h-1" value={pct ?? undefined} />
        <p className="mt-2 text-xs text-muted-foreground">First load downloads a small AI model (cached afterwards).</p>
      </div>
    );
  }
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-2.5 py-1 text-xs font-medium text-sage">
        <Check className="size-3.5" aria-hidden="true" /> Ready
      </span>
      {sam.isCompatibilityMode && (
        <span className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground" title="WebGPU isn't available, so the model runs on WebAssembly">
          Running in compatibility mode
        </span>
      )}
    </p>
  );
}

/** Click-to-segment controls: status, include/exclude mode, confirm as a region. */
export function SamSection() {
  const points = useSamSession((s) => s.points);
  const preview = useSamSession((s) => s.preview);
  const mode = useSamSession((s) => s.mode);
  const decoding = useSamSession((s) => s.decoding);
  const type = useRegionTools((s) => s.newRegionType);

  const confirm = () => {
    if (!preview) return;
    const id = createMaskRegion(preview.mask, type, "sam");
    if (!id) {
      toast.error("That selection is too small. Click inside the surface.");
      return;
    }
    toast.success(`${REGION_TYPE_META[type].label} added`);
    useSamSession.getState().clear();
  };

  return (
    <div className="space-y-3">
      <SamStatus />
      <p className="text-sm leading-relaxed text-muted-foreground">
        Click a surface to select it. Shift+click or right-click to exclude an area. Add more points to refine.
      </p>
      <div className="grid grid-cols-2 gap-1 rounded-lg border bg-background p-1" role="radiogroup" aria-label="Click mode">
        {(["include", "exclude"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => useSamSession.getState().setMode(m)}
            className={cn(
              "rounded-md py-1.5 text-xs font-medium capitalize outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              mode === m ? "bg-card shadow-soft" : "text-muted-foreground",
            )}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button className="flex-1" disabled={!preview || decoding} onClick={confirm}>
          {decoding ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}
          Add as {REGION_TYPE_META[type].label.toLowerCase()}
        </Button>
        <Button variant="outline" size="icon" aria-label="Undo last point" title="Undo last point" disabled={points.length === 0} onClick={() => useSamSession.getState().undoPoint()}>
          <Undo2 aria-hidden="true" />
        </Button>
        <Button variant="outline" size="icon" aria-label="Clear selection" title="Clear selection" disabled={points.length === 0} onClick={() => useSamSession.getState().clear()}>
          <X aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
