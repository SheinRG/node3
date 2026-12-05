"use client";

import { Maximize, Minus, Plus } from "lucide-react";
import { ZOOM_STEP } from "@/lib/editor/view";
import { useEditorStore } from "@/stores/editor-store";
import { IconButton } from "../icon-button";

const STAGE_BUTTON = "text-stone-300 hover:bg-white/10 hover:text-white focus-visible:ring-white/40";

/** Floating zoom pill in the corner of the stage. */
export function ZoomControls() {
  const scale = useEditorStore((s) => s.view.scale);
  const zoomBy = useEditorStore((s) => s.zoomBy);
  const fitToScreen = useEditorStore((s) => s.fitToScreen);
  const fitted = useEditorStore((s) => s.viewFitted);

  return (
    <div className="absolute right-3 bottom-3 z-10 flex items-center gap-0.5 rounded-lg border border-stage-line bg-stage-raised/90 p-1 shadow-lifted backdrop-blur">
      <IconButton
        label="Zoom out"
        shortcut="-"
        side="top"
        size="icon-sm"
        className={STAGE_BUTTON}
        onClick={() => zoomBy(1 / ZOOM_STEP)}
      >
        <Minus />
      </IconButton>
      <span className="tabular w-12 text-center text-xs font-medium text-stone-300">
        <span className="sr-only">Zoom </span>
        {Math.round(scale * 100)}%
      </span>
      <IconButton
        label="Zoom in"
        shortcut="+"
        side="top"
        size="icon-sm"
        className={STAGE_BUTTON}
        onClick={() => zoomBy(ZOOM_STEP)}
      >
        <Plus />
      </IconButton>
      <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-stage-line" />
      <IconButton
        label="Fit to screen"
        shortcut="0"
        side="top"
        size="icon-sm"
        className={STAGE_BUTTON}
        disabled={fitted}
        onClick={fitToScreen}
      >
        <Maximize />
      </IconButton>
    </div>
  );
}
