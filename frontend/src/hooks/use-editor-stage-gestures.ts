"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { clampScale, scaleLimits, screenToImage, wheelZoomFactor, type ViewTransform } from "@/lib/editor/view";
import { useEditorStore } from "@/stores/editor-store";
import type { Point } from "@/types/project";

interface PanGesture {
  kind: "pan";
  pointerId: number;
  start: Point;
  view: ViewTransform;
}

interface PinchGesture {
  kind: "pinch";
  distance: number;
  /** image point under the starting midpoint */
  anchor: Point;
  scale: number;
}

function localPoint(el: HTMLElement, clientX: number, clientY: number): Point {
  const rect = el.getBoundingClientRect();
  return { x: clientX - rect.left, y: clientY - rect.top };
}

/**
 * Zoom and pan on the stage container: wheel zooms at the cursor,
 * Space+drag or middle-drag pans, two-finger touch pinches and pans.
 * Pan gestures are captured before Konva sees them, so tools never react.
 */
export function useEditorStageGestures(containerRef: RefObject<HTMLDivElement | null>) {
  const gesture = useRef<PanGesture | PinchGesture | null>(null);
  const touches = useRef(new Map<number, Point>());

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const store = useEditorStore.getState();
      store.zoomBy(wheelZoomFactor(event.deltaY, event.deltaMode), localPoint(el, event.clientX, event.clientY));
    };
    // Middle-click autoscroll would fight the pan.
    const onMouseDown = (event: MouseEvent) => {
      if (event.button === 1) event.preventDefault();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("mousedown", onMouseDown);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("mousedown", onMouseDown);
    };
  }, [containerRef]);

  function startPinch() {
    const [a, b] = [...touches.current.values()];
    const { view } = useEditorStore.getState();
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    gesture.current = {
      kind: "pinch",
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      anchor: screenToImage(view, mid),
      scale: view.scale,
    };
    useEditorStore.getState().setIsPanning(true);
  }

  const onPointerDownCapture = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = event.currentTarget;
    const point = localPoint(el, event.clientX, event.clientY);
    const store = useEditorStore.getState();

    if (event.pointerType === "touch") {
      touches.current.set(event.pointerId, point);
      if (touches.current.size === 2) {
        event.stopPropagation();
        startPinch();
      }
      return;
    }
    const wantsPan = event.button === 1 || (event.button === 0 && store.spacePanning);
    if (!wantsPan) return;
    event.preventDefault();
    event.stopPropagation();
    el.setPointerCapture(event.pointerId);
    gesture.current = { kind: "pan", pointerId: event.pointerId, start: point, view: store.view };
    store.setIsPanning(true);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current) return;
    const el = event.currentTarget;
    const point = localPoint(el, event.clientX, event.clientY);
    const store = useEditorStore.getState();

    if (current.kind === "pan" && event.pointerId === current.pointerId) {
      store.setView({
        scale: current.view.scale,
        x: current.view.x + point.x - current.start.x,
        y: current.view.y + point.y - current.start.y,
      });
      return;
    }
    if (current.kind === "pinch" && touches.current.has(event.pointerId) && store.image) {
      touches.current.set(event.pointerId, point);
      const [a, b] = [...touches.current.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const ratio = Math.hypot(a.x - b.x, a.y - b.y) / current.distance;
      const scale = clampScale(current.scale * ratio, scaleLimits(store.stageSize, store.image));
      store.setView({ scale, x: mid.x - current.anchor.x * scale, y: mid.y - current.anchor.y * scale });
    }
  };

  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    touches.current.delete(event.pointerId);
    const current = gesture.current;
    if (!current) return;
    if (current.kind === "pan" && event.pointerId !== current.pointerId) return;
    if (current.kind === "pinch" && touches.current.size >= 2) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    gesture.current = null;
    useEditorStore.getState().setIsPanning(false);
  };

  return {
    onPointerDownCapture,
    onPointerMove,
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
  };
}
