"use client";

import { motion } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ImageOff, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEditorImage } from "@/hooks/use-editor-image";
import { useEditorStageGestures } from "@/hooks/use-editor-stage-gestures";
import { refreshEditorImageUrl } from "@/lib/editor/image-url";
import { stageCursor } from "@/lib/editor/tools";
import { useEditorStore } from "@/stores/editor-store";
import { ScanOverlay } from "../sam/scan-overlay";
import { StageShimmer } from "../stage-shimmer";
import { ZoomControls } from "./zoom-controls";

// Konva touches `window` on import, so the canvas only ever renders in the browser.
const EditorStageCanvas = dynamic(
  () => import("./editor-stage-canvas").then((m) => m.EditorStageCanvas),
  { ssr: false, loading: () => <StageShimmer label="Preparing the canvas…" /> },
);

function PhotoError() {
  const [retrying, setRetrying] = useState(false);
  const retry = async () => {
    setRetrying(true);
    try {
      await refreshEditorImageUrl();
    } catch {
      // the error card stays; the user can try again
    } finally {
      setRetrying(false);
    }
  };
  return (
    <div role="alert" className="absolute inset-0 flex items-center justify-center p-6">
      <div className="max-w-sm rounded-2xl border border-stage-line bg-stage-raised p-6 text-center text-stone-200">
        <ImageOff className="mx-auto size-6 text-stone-400" aria-hidden="true" />
        <p className="mt-3 font-medium">We couldn&apos;t load your photo</p>
        <p className="mt-1 text-sm text-stone-400">Check your connection, then try again.</p>
        <Button className="mt-4" onClick={retry} disabled={retrying}>
          <RotateCw className={retrying ? "animate-spin" : undefined} aria-hidden="true" />
          Try again
        </Button>
      </div>
    </div>
  );
}

/** Center stage: sizing, cursor, zoom/pan gestures and the lazily loaded Konva canvas. */
export function EditorStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const gestures = useEditorStageGestures(containerRef);
  const setStageSize = useEditorStore((s) => s.setStageSize);
  const hasSize = useEditorStore((s) => s.stageSize.width > 0 && s.stageSize.height > 0);
  const cursor = useEditorStore((s) =>
    stageCursor(s.tool, s.isPanning ? "panning" : s.spacePanning ? "ready" : "idle"),
  );
  const { image, status } = useEditorImage();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => setStageSize({ width: Math.floor(el.clientWidth), height: Math.floor(el.clientHeight) });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [setStageSize]);

  return (
    <section
      ref={containerRef}
      aria-label="Photo canvas"
      className="relative size-full touch-none overflow-hidden bg-stage select-none"
      style={{ cursor }}
      onContextMenu={(event) => event.preventDefault()}
      {...gestures}
    >
      {image && hasSize && (
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          <EditorStageCanvas photo={image} />
        </motion.div>
      )}
      {status === "loading" && <StageShimmer label="Loading your photo…" />}
      {status === "error" && <PhotoError />}
      {image && <ScanOverlay />}
      {image && <ZoomControls />}
    </section>
  );
}
