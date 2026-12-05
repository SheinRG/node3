"use client";

import type Konva from "konva";
import { useCallback } from "react";
import { pointerToImage, type ViewTransform } from "@/lib/editor/view";
import { useEditorStore } from "@/stores/editor-store";
import type { Point } from "@/types/project";

/**
 * Canvas helpers for layer authors. Layers are drawn in image pixel
 * coordinates; the <Stage> applies the view (scale + offset).
 */

/**
 * Pointer -> image px for any Konva node or event target on the editor stage.
 * `clamp` keeps the point inside the photo. Reads the view at call time, so
 * it is safe inside event handlers without re-rendering on zoom.
 */
export function getImagePointer(node: Konva.Node, options: { clamp?: boolean } = {}): Point | null {
  const stage = node.getStage();
  if (!stage) return null;
  const { view, image } = useEditorStore.getState();
  return pointerToImage(stage, view, options.clamp && image ? image : undefined);
}

/** Stable callback form of getImagePointer, e.g. `const toImage = useImagePointer(); toImage(e.target)`. */
export function useImagePointer(): (node: Konva.Node, options?: { clamp?: boolean }) => Point | null {
  return useCallback((node: Konva.Node, options?: { clamp?: boolean }) => getImagePointer(node, options), []);
}

/** Current view transform (re-renders on zoom/pan). */
export function useEditorView(): ViewTransform {
  return useEditorStore((s) => s.view);
}

/**
 * Screen px per image px. Divide stroke widths / handle radii by it to keep
 * them a constant on-screen size, e.g. `strokeWidth={2 / scale}`.
 */
export function useStageScale(): number {
  return useEditorStore((s) => s.view.scale);
}

/** True while a pan gesture is running; tools should ignore pointer events then. */
export function isStagePanning(): boolean {
  const { isPanning, spacePanning } = useEditorStore.getState();
  return isPanning || spacePanning;
}
