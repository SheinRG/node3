"use client";

import type { KonvaEventObject } from "konva/lib/Node";
import { useEffect, useMemo, useRef } from "react";
import { Group, Image as KonvaImage, Line, Rect } from "react-konva";
import { useSam } from "@/hooks/use-sam";
import { useSamSession } from "@/hooks/use-sam-session";
import { pointerToImage } from "@/lib/editor/view";
import { maskToSprite } from "@/lib/sam/preview";
import { useEditorStore } from "@/stores/editor-store";
import { SamPointMarker } from "./sam-point-marker";

/** screen px the pointer may move between down and up and still count as a click */
const CLICK_SLOP = 5;
const FILL_RGB = [194, 65, 12] as const; // terracotta
const FILL_OPACITY = 0.38;
const OUTLINE = "#FBEEE6";
const OUTLINE_SHADOW = "#1A1A17";

/**
 * Click-to-segment interaction, drawn in image px (render inside the tool
 * layer when tool === "sam"). Left click adds an include point;
 * Shift+click, right-click or the panel's Exclude mode adds an exclude point.
 */
export function SamToolLayer() {
  const image = useEditorStore((s) => s.image);
  const imageUrl = useEditorStore((s) => s.imageUrl);
  const scale = useEditorStore((s) => s.view.scale);
  const { isReady } = useSam();
  const points = useSamSession((s) => s.points);
  const preview = useSamSession((s) => s.preview);
  const down = useRef<{ x: number; y: number; button: number } | null>(null);

  const sprite = useMemo(() => (preview ? maskToSprite(preview.mask, FILL_RGB) : null), [preview]);
  const outlines = useMemo(() => preview?.contours.map((c) => c.flatMap((p) => [p.x, p.y])) ?? [], [preview]);

  // A new photo or leaving the tool discards the unconfirmed selection.
  useEffect(() => {
    useSamSession.getState().clear();
    return () => useSamSession.getState().clear();
  }, [imageUrl]);

  if (!image) return null;

  const onPointerDown = (event: KonvaEventObject<PointerEvent>) => {
    const { isPanning, spacePanning } = useEditorStore.getState();
    const { button, clientX, clientY } = event.evt;
    down.current = isPanning || spacePanning || button === 1 ? null : { x: clientX, y: clientY, button };
  };

  const onPointerUp = (event: KonvaEventObject<PointerEvent>) => {
    const start = down.current;
    down.current = null;
    if (!start || !isReady || useEditorStore.getState().isPanning) return;
    if (Math.hypot(event.evt.clientX - start.x, event.evt.clientY - start.y) > CLICK_SLOP) return;
    const stage = event.target.getStage();
    if (!stage) return;
    const point = pointerToImage(stage, useEditorStore.getState().view, image);
    if (!point) return;
    const session = useSamSession.getState();
    const exclude = start.button === 2 || event.evt.shiftKey || session.mode === "exclude";
    session.addPoint(point, exclude ? 0 : 1);
  };

  return (
    <Group>
      {sprite && (
        <KonvaImage image={sprite.canvas} x={sprite.x} y={sprite.y} opacity={FILL_OPACITY} listening={false} />
      )}
      {outlines.map((flat, i) => (
        <Group key={i} listening={false}>
          <Line points={flat} closed stroke={OUTLINE_SHADOW} strokeWidth={3} strokeScaleEnabled={false} opacity={0.6} />
          <Line points={flat} closed stroke={OUTLINE} strokeWidth={1.5} strokeScaleEnabled={false} />
        </Group>
      ))}
      <Rect
        x={0}
        y={0}
        width={image.width}
        height={image.height}
        fill="rgba(0,0,0,0)"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onContextMenu={(event) => event.evt.preventDefault()}
      />
      {points.map((p, i) => (
        <SamPointMarker key={i} x={p.x} y={p.y} include={p.label === 1} scale={scale} />
      ))}
    </Group>
  );
}
