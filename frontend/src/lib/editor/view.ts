import type { Point } from "@/types/project";

/**
 * Stage view transform: screen = image * scale + (x, y).
 * Konva layers are drawn in image pixel coordinates under this transform.
 */
export interface ViewTransform {
  scale: number;
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export const FIT_PADDING = 32;
/** never zoom in past 8 screen px per image px */
export const MAX_SCALE = 8;
/** zooming out stops at half the "fit" size */
export const MIN_SCALE_OF_FIT = 0.5;
export const ZOOM_STEP = 1.25;

export const IDENTITY_VIEW: ViewTransform = { scale: 1, x: 0, y: 0 };

export function fitScale(stage: Size, image: Size, padding = FIT_PADDING): number {
  if (image.width <= 0 || image.height <= 0 || stage.width <= 0 || stage.height <= 0) return 1;
  const pad = Math.min(padding, stage.width / 4, stage.height / 4);
  return Math.min((stage.width - pad * 2) / image.width, (stage.height - pad * 2) / image.height);
}

/** Centers the whole image in the stage. */
export function fitView(stage: Size, image: Size, padding = FIT_PADDING): ViewTransform {
  const scale = fitScale(stage, image, padding);
  return {
    scale,
    x: (stage.width - image.width * scale) / 2,
    y: (stage.height - image.height * scale) / 2,
  };
}

export function scaleLimits(stage: Size, image: Size): { min: number; max: number } {
  const fit = fitScale(stage, image);
  return { min: Math.min(fit * MIN_SCALE_OF_FIT, 1), max: Math.max(MAX_SCALE, fit) };
}

export function clampScale(scale: number, limits: { min: number; max: number }): number {
  if (!Number.isFinite(scale)) return limits.min;
  return Math.min(limits.max, Math.max(limits.min, scale));
}

/** Zooms to `nextScale` keeping the screen point `anchor` over the same image pixel. */
export function zoomAt(view: ViewTransform, nextScale: number, anchor: Point): ViewTransform {
  const imagePoint = screenToImage(view, anchor);
  return {
    scale: nextScale,
    x: anchor.x - imagePoint.x * nextScale,
    y: anchor.y - imagePoint.y * nextScale,
  };
}

export function screenToImage(view: ViewTransform, point: Point): Point {
  return { x: (point.x - view.x) / view.scale, y: (point.y - view.y) / view.scale };
}

export function imageToScreen(view: ViewTransform, point: Point): Point {
  return { x: point.x * view.scale + view.x, y: point.y * view.scale + view.y };
}

export function clampToImage(point: Point, image: Size): Point {
  return {
    x: Math.min(image.width, Math.max(0, point.x)),
    y: Math.min(image.height, Math.max(0, point.y)),
  };
}

/** Wheel delta -> multiplicative zoom factor (smooth on trackpads, ~1.2x per mouse notch). */
export function wheelZoomFactor(deltaY: number, deltaMode: number): number {
  const pixels = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 400 : deltaY;
  const clamped = Math.max(-200, Math.min(200, pixels));
  return Math.exp(-clamped * 0.0018);
}

/** Anything that can report the pointer in stage (screen) px, e.g. a Konva.Stage. */
export interface PointerSource {
  getPointerPosition(): Point | null;
}

/** Pointer position in image px under the given view, or null when the pointer is outside. */
export function pointerToImage(
  stage: PointerSource,
  view: ViewTransform,
  image?: Size,
): Point | null {
  const screen = stage.getPointerPosition();
  if (!screen) return null;
  const point = screenToImage(view, screen);
  return image ? clampToImage(point, image) : point;
}
