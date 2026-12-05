import type { Corners, Point } from "@/types/project";

/** A sensible starting quad (slightly inset) the user then drags onto the facade corners. */
export function defaultCorners(width: number, height: number): Corners {
  const x = width * 0.14;
  const y = height * 0.12;
  return [
    { x, y },
    { x: width - x, y },
    { x: width - x, y: height - y },
    { x, y: height - y },
  ];
}

export function clampPoint(p: Point, width: number, height: number): Point {
  return { x: Math.min(width, Math.max(0, p.x)), y: Math.min(height, Math.max(0, p.y)) };
}

export const CORNER_LABELS = ["Top left", "Top right", "Bottom right", "Bottom left"] as const;
