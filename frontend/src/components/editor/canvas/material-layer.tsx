"use client";

/**
 * Canvas extension point: Material previews (design engineer). Render a react-konva <Layer> drawn in image px; it sits above the photo and below region outlines.
 * Rendered directly inside the editor <Stage> (see editor-stage-canvas.tsx);
 * read state from useEditorStore. Returning null renders nothing.
 */
export function MaterialLayer() {
  return null;
}
