"use client";

import { Image as KonvaImage, Layer, Stage } from "react-konva";
import { useEditorStore } from "@/stores/editor-store";
import { MaterialLayer } from "./material-layer";
import { RegionsLayer } from "./regions-layer";
import { ScaleLayer } from "./scale-layer";
import { ToolLayer } from "./tool-layer";

/**
 * The Konva stage (browser only, loaded via next/dynamic). The stage carries
 * the view transform, so every layer draws in image pixel coordinates.
 * Layer order, bottom to top: photo, materials, region outlines, tool, scale.
 */
export function EditorStageCanvas({ photo }: { photo: HTMLImageElement }) {
  const size = useEditorStore((s) => s.stageSize);
  const view = useEditorStore((s) => s.view);
  const image = useEditorStore((s) => s.image);
  const width = image?.width ?? photo.naturalWidth;
  const height = image?.height ?? photo.naturalHeight;

  return (
    <Stage
      width={size.width}
      height={size.height}
      scaleX={view.scale}
      scaleY={view.scale}
      x={view.x}
      y={view.y}
      role="img"
      title="House photo"
    >
      <Layer listening={false}>
        <KonvaImage image={photo} width={width} height={height} />
      </Layer>
      <MaterialLayer />
      <RegionsLayer />
      <ToolLayer />
      <ScaleLayer />
    </Stage>
  );
}
