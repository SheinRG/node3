"use client";

import { Brush, Eraser, MousePointer2, Pentagon, Sparkles } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { BRUSH_SIZE, type EditorTool } from "@/lib/editor/tools";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor-store";

const TOOLS: { tool: EditorTool; label: string; key: string; Icon: typeof Brush }[] = [
  { tool: "select", label: "Select", key: "V", Icon: MousePointer2 },
  { tool: "sam", label: "Smart select", key: "S", Icon: Sparkles },
  { tool: "polygon", label: "Polygon", key: "P", Icon: Pentagon },
  { tool: "brush", label: "Brush", key: "B", Icon: Brush },
  { tool: "eraser", label: "Eraser", key: "E", Icon: Eraser },
];

/** Region tool switcher + brush size. */
export function RegionToolbar() {
  const tool = useEditorStore((s) => s.tool);
  const setTool = useEditorStore((s) => s.setTool);
  const brushSize = useEditorStore((s) => s.brushSize);
  const setBrushSize = useEditorStore((s) => s.setBrushSize);

  return (
    <div className="space-y-3">
      <div role="toolbar" aria-label="Region tools" className="grid grid-cols-5 gap-1 rounded-xl border bg-background p-1">
        {TOOLS.map(({ tool: id, label, key, Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tool === id}
            title={`${label} (${key})`}
            onClick={() => setTool(id)}
            className={cn(
              "flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-[11px] font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              tool === id ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className={cn("size-4", tool === id && "text-primary")} aria-hidden="true" />
            {label.split(" ")[0]}
          </button>
        ))}
      </div>
      {(tool === "brush" || tool === "eraser") && (
        <div className="flex items-center gap-3">
          <span className="w-16 text-xs text-muted-foreground">Size</span>
          <Slider
            aria-label="Brush size"
            min={BRUSH_SIZE.min}
            max={BRUSH_SIZE.max}
            value={[brushSize]}
            onValueChange={([v]) => setBrushSize(v)}
          />
          <span className="tabular w-10 text-right text-xs">{brushSize}px</span>
        </div>
      )}
    </div>
  );
}
