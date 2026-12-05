"use client";

import { useEffect, useRef } from "react";
import { pixelBufferToCanvas } from "@/lib/imaging/canvas-utils";
import { generateSwatch } from "@/lib/imaging/textures";
import { cn } from "@/lib/utils";
import type { TextureId } from "@/types/material";

/** Small procedural texture swatch (same generator as the canvas preview). */
export function MaterialSwatch({ textureId, color, size = 56, className }: { textureId: TextureId; color: string; size?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) pixelBufferToCanvas(generateSwatch(textureId, color, size * 2), ref.current);
  }, [textureId, color, size]);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ width: size, height: size, backgroundColor: color }}
      className={cn("shrink-0 rounded-lg border border-black/10", className)}
    />
  );
}
