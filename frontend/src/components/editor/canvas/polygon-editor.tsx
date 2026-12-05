"use client";

import type { KonvaEventObject } from "konva/lib/Node";
import { useState } from "react";
import { Circle, Group, Line } from "react-konva";
import { updatePolygonRegion } from "@/lib/editor/region-actions";
import { pointerToImage } from "@/lib/editor/view";
import { useEditorStore } from "@/stores/editor-store";
import type { Point, Region } from "@/types/project";

function nearestSegment(points: Point[], p: Point): number {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const dist = Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  return best;
}

/**
 * Vertex handles for a selected polygon region: drag to move, click an edge
 * to add a vertex, Alt+click a vertex to remove it. Each edit is one undo step.
 */
export function PolygonEditor({ region }: { region: Region & { polygon: Point[] } }) {
  const scale = useEditorStore((s) => s.view.scale);
  const image = useEditorStore((s) => s.image);
  // Only the vertex being dragged lives here; everything else comes from the store.
  const [drag, setDrag] = useState<{ index: number; point: Point } | null>(null);

  if (!image) return null;
  const points = drag
    ? region.polygon.map((p, i) => (i === drag.index ? drag.point : p))
    : region.polygon;
  const commit = (next: Point[]) => updatePolygonRegion(region.id, next);

  const onEdgeClick = (event: KonvaEventObject<MouseEvent>) => {
    event.cancelBubble = true;
    const stage = event.target.getStage();
    const p = stage ? pointerToImage(stage, useEditorStore.getState().view, image) : null;
    if (!p) return;
    const index = nearestSegment(points, p);
    commit([...points.slice(0, index + 1), p, ...points.slice(index + 1)]);
  };

  const flat = points.flatMap((p) => [p.x, p.y]);

  return (
    <Group>
      <Line
        points={flat}
        closed
        stroke="rgba(255,255,255,0.001)"
        strokeWidth={10}
        strokeScaleEnabled={false}
        hitStrokeWidth={12}
        fillEnabled={false}
        onClick={onEdgeClick}
        onMouseEnter={(e) => e.target.getStage()?.container().style.setProperty("cursor", "copy")}
        onMouseLeave={(e) => e.target.getStage()?.container().style.removeProperty("cursor")}
      />
      {points.map((p, i) => (
        <Circle
          key={i}
          x={p.x}
          y={p.y}
          radius={5 / scale}
          fill="#FFFFFF"
          stroke="#C2410C"
          strokeWidth={2}
          strokeScaleEnabled={false}
          hitStrokeWidth={10}
          draggable
          onClick={(e) => {
            e.cancelBubble = true;
            if (e.evt.altKey && points.length > 3) commit(points.filter((_, j) => j !== i));
          }}
          onDragMove={(e) => {
            const point = {
              x: Math.min(image.width, Math.max(0, e.target.x())),
              y: Math.min(image.height, Math.max(0, e.target.y())),
            };
            setDrag({ index: i, point });
          }}
          onDragEnd={() => {
            setDrag(null);
            commit(points);
          }}
        />
      ))}
    </Group>
  );
}
