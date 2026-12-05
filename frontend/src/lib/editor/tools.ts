export const EDITOR_TOOLS = [
  "select",
  "polygon",
  "sam",
  "brush",
  "eraser",
  "corners",
  "reference",
] as const;
export type EditorTool = (typeof EDITOR_TOOLS)[number];

/** CSS cursor for the stage container. Layers may set a more specific one on hover. */
export const TOOL_CURSOR: Record<EditorTool, string> = {
  select: "default",
  polygon: "crosshair",
  sam: "crosshair",
  brush: "crosshair",
  eraser: "crosshair",
  corners: "default",
  reference: "crosshair",
};

export function stageCursor(tool: EditorTool, panMode: "idle" | "ready" | "panning"): string {
  if (panMode === "panning") return "grabbing";
  if (panMode === "ready") return "grab";
  return TOOL_CURSOR[tool];
}

export const BRUSH_SIZE = { min: 2, max: 200, default: 24 } as const;

export function clampBrushSize(size: number): number {
  if (!Number.isFinite(size)) return BRUSH_SIZE.default;
  return Math.min(BRUSH_SIZE.max, Math.max(BRUSH_SIZE.min, Math.round(size)));
}
