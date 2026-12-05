"use client";

import type { KonvaEventObject } from "konva/lib/Node";
import { useEffect, useState } from "react";
import { Circle, Group, Line, Rect } from "react-konva";
import { REGION_TYPE_META } from "@/data/region-types";
import { createPolygonRegion } from "@/lib/editor/region-actions";
import { useRegionTools } from "@/lib/editor/region-tool-store";
import { pointerToImage } from "@/lib/editor/view";
import { useEditorStore } from "@/stores/editor-store";
import type { Point } from "@/types/project";

/** screen px: clicking this close to the first vertex closes the shape */
const CLOSE_DISTANCE = 10;

function closePolygon() {
  const tools = useRegionTools.getState();
  if (tools.polygon.length < 3) return;
  createPolygonRegion(tools.polygon, tools.newRegionType);
  tools.clearPolygon();
}

/** Click to add vertices; click the first vertex, double-click or Enter to close; Backspace undoes. */
export function PolygonTool() {
  const image = useEditorStore((s) => s.image);
  const scale = useEditorStore((s) => s.view.scale);
  const points = useRegionTools((s) => s.polygon);
  const type = useRegionTools((s) => s.newRegionType);
  const [cursor, setCursor] = useState<Point | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable=true]")) return;
      if (event.key === "Enter") {
        event.preventDefault();
        closePolygon();
      } else if (event.key === "Backspace" && useRegionTools.getState().polygon.length > 0) {
        event.preventDefault();
        event.stopPropagation();
        useRegionTools.getState().undoPolygonPoint();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      useRegionTools.getState().clearPolygon();
    };
  }, []);

  if (!image) return null;
  const color = REGION_TYPE_META[type].color;

  const imagePoint = (event: KonvaEventObject<MouseEvent | TouchEvent>) => {
    const stage = event.target.getStage();
    return stage ? pointerToImage(stage, useEditorStore.getState().view, image) : null;
  };

  const onClick = (event: KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (useEditorStore.getState().isPanning) return;
    if ("button" in event.evt && event.evt.button !== 0) return;
    const point = imagePoint(event);
    if (!point) return;
    const first = points[0];
    if (first && points.length >= 3 && Math.hypot(first.x - point.x, first.y - point.y) * scale < CLOSE_DISTANCE) {
      closePolygon();
      return;
    }
    useRegionTools.getState().addPolygonPoint(point);
  };

  const onDoubleClick = () => {
    // The double-click's second click already added a duplicate vertex.
    const tools = useRegionTools.getState();
    const [a, b] = tools.polygon.slice(-2);
    if (a && b && Math.hypot(a.x - b.x, a.y - b.y) * scale < 3) tools.undoPolygonPoint();
    closePolygon();
  };

  const flat = points.flatMap((p) => [p.x, p.y]);
  const rubber = cursor && points.length > 0 ? [...flat, cursor.x, cursor.y] : flat;

  return (
    <Group>
      <Rect
        width={image.width}
        height={image.height}
        fill="rgba(0,0,0,0)"
        onClick={onClick}
        onTap={onClick}
        onDblClick={onDoubleClick}
        onDblTap={onDoubleClick}
        onMouseMove={(e) => setCursor(imagePoint(e))}
        onMouseLeave={() => setCursor(null)}
      />
      {points.length >= 3 && <Line points={flat} closed fill={color} opacity={0.18} listening={false} />}
      <Line points={rubber} stroke="#141413" strokeWidth={3.5} strokeScaleEnabled={false} opacity={0.5} listening={false} />
      <Line points={rubber} stroke={color} strokeWidth={1.75} strokeScaleEnabled={false} listening={false} />
      {points.map((p, i) => (
        <Circle
          key={i}
          x={p.x}
          y={p.y}
          radius={(i === 0 ? 6 : 4) / scale}
          fill={i === 0 ? color : "#FFFFFF"}
          stroke="#141413"
          strokeWidth={1.5}
          strokeScaleEnabled={false}
          listening={false}
        />
      ))}
    </Group>
  );
}
