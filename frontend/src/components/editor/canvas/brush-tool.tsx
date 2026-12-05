"use client";

import type { KonvaEventObject } from "konva/lib/Node";
import { useRef, useState } from "react";
import { Circle, Group, Line, Rect } from "react-konva";
import { REGION_TYPE_META } from "@/data/region-types";
import { getDecodedMask } from "@/lib/editor/mask-cache";
import { replaceRegionMask } from "@/lib/editor/region-actions";
import { pointerToImage } from "@/lib/editor/view";
import { cloneMask, paintStroke } from "@/lib/imaging/mask-ops";
import { useEditorStore } from "@/stores/editor-store";
import type { BinaryMask } from "@/types/geometry";
import type { Point, Region } from "@/types/project";

interface Stroke {
  mask: BinaryMask;
  last: Point;
  points: number[];
}

/** Brush (add) / eraser (remove) on the selected region's mask. One stroke = one undo step. */
export function BrushTool({ region, erase }: { region: Region; erase: boolean }) {
  const image = useEditorStore((s) => s.image);
  const brushSize = useEditorStore((s) => s.brushSize);
  const scale = useEditorStore((s) => s.view.scale);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [preview, setPreview] = useState<number[]>([]);
  const stroke = useRef<Stroke | null>(null);

  if (!image) return null;
  const radius = brushSize / 2;
  const color = erase ? "#141413" : REGION_TYPE_META[region.type].color;

  const toImage = (event: KonvaEventObject<PointerEvent>) => {
    const stage = event.target.getStage();
    return stage ? pointerToImage(stage, useEditorStore.getState().view, image) : null;
  };

  const onDown = (event: KonvaEventObject<PointerEvent>) => {
    const { isPanning, spacePanning } = useEditorStore.getState();
    if (isPanning || spacePanning || event.evt.button !== 0) return;
    const p = toImage(event);
    if (!p) return;
    const mask = cloneMask(getDecodedMask(region.mask));
    paintStroke(mask, p, p, radius, erase ? 0 : 1);
    stroke.current = { mask, last: p, points: [p.x, p.y] };
    setPreview([p.x, p.y, p.x, p.y]);
  };

  const onMove = (event: KonvaEventObject<PointerEvent>) => {
    const p = toImage(event);
    setCursor(p);
    const current = stroke.current;
    if (!current || !p) return;
    paintStroke(current.mask, current.last, p, radius, erase ? 0 : 1);
    current.last = p;
    current.points.push(p.x, p.y);
    setPreview([...current.points]);
  };

  const onUp = () => {
    const current = stroke.current;
    stroke.current = null;
    setPreview([]);
    if (current) replaceRegionMask(region.id, current.mask);
  };

  return (
    <Group>
      <Rect
        width={image.width}
        height={image.height}
        fill="rgba(0,0,0,0)"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={() => {
          setCursor(null);
          onUp();
        }}
      />
      {preview.length > 0 && (
        <Line
          points={preview}
          stroke={color}
          strokeWidth={brushSize}
          lineCap="round"
          lineJoin="round"
          opacity={erase ? 0.55 : 0.45}
          listening={false}
        />
      )}
      {cursor && (
        <Circle
          x={cursor.x}
          y={cursor.y}
          radius={radius}
          stroke="#FFFFFF"
          strokeWidth={1.5}
          strokeScaleEnabled={false}
          dash={erase ? [4, 3] : undefined}
          shadowColor="#141413"
          shadowBlur={2 / scale}
          listening={false}
        />
      )}
    </Group>
  );
}
