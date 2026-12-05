"use client";

import { Layer } from "react-konva";
import { useEditorStore } from "@/stores/editor-store";
import type { Point, Region } from "@/types/project";
import { SamToolLayer } from "../sam/sam-tool-layer";
import { BrushTool } from "./brush-tool";
import { PolygonEditor } from "./polygon-editor";
import { PolygonTool } from "./polygon-tool";

function hasPolygon(region: Region | undefined): region is Region & { polygon: Point[] } {
  return Boolean(region?.polygon && region.polygon.length >= 3);
}

/** Interactive region tools on the Regions step: polygon, vertex editing, brush/eraser, smart select. */
export function ToolLayer() {
  const step = useEditorStore((s) => s.step);
  const tool = useEditorStore((s) => s.tool);
  const selected = useEditorStore((s) =>
    s.selectedRegionIds.length === 1 ? s.regions.find((r) => r.id === s.selectedRegionIds[0]) : undefined,
  );

  if (step !== 2) return null;

  let content: React.ReactNode = null;
  if (tool === "polygon") content = <PolygonTool />;
  else if (tool === "sam") content = <SamToolLayer />;
  else if ((tool === "brush" || tool === "eraser") && selected) {
    content = <BrushTool key={selected.id} region={selected} erase={tool === "eraser"} />;
  } else if (tool === "select" && hasPolygon(selected)) {
    content = <PolygonEditor key={selected.id} region={selected} />;
  }

  return content ? <Layer>{content}</Layer> : null;
}
