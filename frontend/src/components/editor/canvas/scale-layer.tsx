"use client";

import type { KonvaEventObject } from "konva/lib/Node";
import { useState } from "react";
import { Circle, Group, Label, Layer, Line, Rect, Tag, Text } from "react-konva";
import { CORNER_LABELS, clampPoint, defaultCorners } from "@/lib/editor/scale-helpers";
import { useScaleTools } from "@/lib/editor/scale-tool-store";
import { pointerToImage } from "@/lib/editor/view";
import { formatNumber } from "@/lib/estimation";
import { useEditorStore } from "@/stores/editor-store";
import type { Corners, Point } from "@/types/project";

const ACCENT = "#C2410C";
const REF_COLOR = "#F2C94C";

function Handle({ p, scale, color, label, onMove, onDone }: {
  p: Point;
  scale: number;
  color: string;
  label: string;
  onMove: (p: Point) => void;
  onDone: () => void;
}) {
  return (
    <Circle
      x={p.x}
      y={p.y}
      radius={7 / scale}
      fill="#FFFFFF"
      stroke={color}
      strokeWidth={2.5}
      strokeScaleEnabled={false}
      hitStrokeWidth={14}
      draggable
      name={label}
      onDragMove={(e) => onMove({ x: e.target.x(), y: e.target.y() })}
      onDragEnd={onDone}
      onMouseEnter={(e) => e.target.getStage()?.container().style.setProperty("cursor", "move")}
      onMouseLeave={(e) => e.target.getStage()?.container().style.removeProperty("cursor")}
    />
  );
}

/** Step 3 overlays: facade corner quad (perspective) and the reference measurement line. */
export function ScaleLayer() {
  const step = useEditorStore((s) => s.step);
  const tool = useEditorStore((s) => s.tool);
  const image = useEditorStore((s) => s.image);
  const scale = useEditorStore((s) => s.view.scale);
  const perspective = useEditorStore((s) => s.perspective);
  const reference = useEditorStore((s) => s.scale.reference);
  const [dragCorners, setDragCorners] = useState<Corners | null>(null);
  const [dragRef, setDragRef] = useState<[Point, Point] | null>(null);
  const [firstPoint, setFirstPoint] = useState<Point | null>(null);

  if (step !== 3 || !image) return null;
  const { width, height } = image;
  const corners = dragCorners ?? (perspective.skipped ? null : (perspective.corners ?? defaultCorners(width, height)));
  const refPts = dragRef ?? (reference ? ([reference.p1, reference.p2] as [Point, Point]) : null);

  const moveCorner = (i: number, p: Point) => {
    if (!corners) return;
    const next = corners.map((c, j) => (j === i ? clampPoint(p, width, height) : c)) as Corners;
    setDragCorners(next);
  };
  const commitCorners = () => {
    if (dragCorners) useEditorStore.getState().setPerspective({ corners: dragCorners, skipped: false });
    setDragCorners(null);
  };

  const commitRef = () => {
    if (dragRef && reference) useEditorStore.getState().setScale({ reference: { ...reference, p1: dragRef[0], p2: dragRef[1] } });
    setDragRef(null);
  };

  const onStageClick = (event: KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (tool !== "reference" || useEditorStore.getState().isPanning) return;
    const stage = event.target.getStage();
    const p = stage ? pointerToImage(stage, useEditorStore.getState().view, image) : null;
    if (!p) return;
    if (!firstPoint) {
      setFirstPoint(p);
      return;
    }
    const { scale: current, setScale, setTool } = useEditorStore.getState();
    const pending = useScaleTools.getState();
    const prev = current.reference;
    setScale({
      reference: { p1: firstPoint, p2: p, lengthFt: prev?.lengthFt ?? pending.lengthFt, preset: prev?.preset ?? pending.preset },
    });
    setFirstPoint(null);
    setTool("select");
  };

  const flatQuad = corners ? corners.flatMap((c) => [c.x, c.y]) : [];
  const mid = refPts ? { x: (refPts[0].x + refPts[1].x) / 2, y: (refPts[0].y + refPts[1].y) / 2 } : null;

  return (
    <Layer>
      {tool === "reference" && <Rect width={width} height={height} fill="rgba(0,0,0,0)" onClick={onStageClick} onTap={onStageClick} />}
      {corners && (
        <Group>
          <Line points={flatQuad} closed fill="rgba(194,65,12,0.08)" stroke="#141413" strokeWidth={3.5} strokeScaleEnabled={false} opacity={0.5} listening={false} />
          <Line points={flatQuad} closed stroke={ACCENT} strokeWidth={1.75} dash={[8, 5]} strokeScaleEnabled={false} listening={false} />
          {corners.map((c, i) => (
            <Handle key={i} p={c} scale={scale} color={ACCENT} label={CORNER_LABELS[i]} onMove={(p) => moveCorner(i, p)} onDone={commitCorners} />
          ))}
        </Group>
      )}
      {firstPoint && <Circle x={firstPoint.x} y={firstPoint.y} radius={5 / scale} fill={REF_COLOR} listening={false} />}
      {refPts && mid && reference && (
        <Group>
          <Line points={[refPts[0].x, refPts[0].y, refPts[1].x, refPts[1].y]} stroke="#141413" strokeWidth={4} strokeScaleEnabled={false} opacity={0.6} listening={false} />
          <Line points={[refPts[0].x, refPts[0].y, refPts[1].x, refPts[1].y]} stroke={REF_COLOR} strokeWidth={2} strokeScaleEnabled={false} listening={false} />
          {refPts.map((p, i) => (
            <Handle
              key={i}
              p={p}
              scale={scale}
              color={REF_COLOR}
              label={i === 0 ? "Reference start" : "Reference end"}
              onMove={(q) => {
                const next: [Point, Point] = [refPts[0], refPts[1]];
                next[i] = clampPoint(q, width, height);
                setDragRef(next);
              }}
              onDone={commitRef}
            />
          ))}
          <Label x={mid.x} y={mid.y} scaleX={1 / scale} scaleY={1 / scale} offsetY={-10} listening={false}>
            <Tag fill="#141413" cornerRadius={6} opacity={0.9} pointerDirection="up" pointerWidth={8} pointerHeight={5} />
            <Text text={`${formatNumber(reference.lengthFt)} ft`} fill="#FFFFFF" fontSize={12} padding={6} fontStyle="600" />
          </Label>
        </Group>
      )}
    </Layer>
  );
}
