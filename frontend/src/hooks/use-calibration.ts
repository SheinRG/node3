"use client";

import { useMemo } from "react";
import { calibrate, type Calibration } from "@/lib/estimation";
import { useEditorStore } from "@/stores/editor-store";

/**
 * Facade homography + scale for the current project, recomputed only when the
 * perspective corners, the reference line or the photo size change.
 * Null while there is no photo.
 */
export function useCalibration(): Calibration | null {
  const perspective = useEditorStore((s) => s.perspective);
  const scale = useEditorStore((s) => s.scale);
  const width = useEditorStore((s) => s.image?.width ?? 0);
  const height = useEditorStore((s) => s.image?.height ?? 0);

  return useMemo(() => {
    if (width <= 0 || height <= 0) return null;
    return calibrate({ perspective, scale, imageSize: { width, height } });
  }, [perspective, scale, width, height]);
}
