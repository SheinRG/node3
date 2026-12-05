"use client";

import { Circle, Group, Line } from "react-konva";

const RADIUS = 7;
const GLYPH = 3.5;

/**
 * A prompt point that keeps its screen size at any zoom: accent "+" for
 * include, dark "−" for exclude (the glyph keeps it readable without color).
 */
export function SamPointMarker({ x, y, include, scale }: { x: number; y: number; include: boolean; scale: number }) {
  const s = 1 / scale;
  return (
    <Group x={x} y={y} scaleX={s} scaleY={s} listening={false}>
      <Circle radius={RADIUS + 1.5} fill="rgba(0,0,0,0.35)" />
      <Circle radius={RADIUS} fill={include ? "#C2410C" : "#1A1A17"} stroke="#FFFFFF" strokeWidth={1.75} />
      <Line points={[-GLYPH, 0, GLYPH, 0]} stroke="#FFFFFF" strokeWidth={1.75} lineCap="round" />
      {include && <Line points={[0, -GLYPH, 0, GLYPH]} stroke="#FFFFFF" strokeWidth={1.75} lineCap="round" />}
    </Group>
  );
}
