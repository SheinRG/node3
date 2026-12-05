"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { loadEditorImage } from "@/hooks/use-editor-image";
import { samModelId } from "@/lib/sam/config";
import { readImagePixels } from "@/lib/sam/image-pixels";
import { SamError, type SamBackend } from "@/lib/sam/protocol";
import { loadSamModel, prepareImage } from "@/lib/sam/sam-client";
import { useEditorStore } from "@/stores/editor-store";
import type { SamState } from "@/stores/editor-types";

/**
 * Drives the store's `sam` status. Module-level state makes preparation
 * idempotent, so any component may call useSam(): the model loads once and
 * each photo (keyed by its URL) is encoded once.
 *
 * Preparation starts eagerly when step 2 opens: the model download and
 * encoding take seconds, so starting while the user reads the panel means
 * the first click is instant, and the scan overlay plays exactly when the
 * brief wants it ("while SAM encodes the image").
 */

let modelLoad: Promise<SamBackend> | null = null;
let modelFailed = false;
let backend: SamBackend | null = null;
let preparedKey: string | null = null;
let preparing: { key: string; promise: Promise<boolean> } | null = null;
let failedKey: string | null = null;

const editor = () => useEditorStore.getState();

export function samErrorMessage(error: unknown): string {
  return error instanceof SamError ? error.message : "Smart select couldn't start in this browser.";
}

function loadModel(): Promise<SamBackend> {
  if (!modelLoad) {
    editor().setSam({ status: "loading", progress: 0, message: null });
    let shown = -1;
    modelLoad = loadSamModel(samModelId(), (fraction) => {
      const percent = Math.floor(fraction * 100);
      if (percent === shown || editor().sam.status !== "loading") return;
      shown = percent;
      editor().setSam({ progress: fraction });
    }).then(
      (loaded) => {
        backend = loaded;
        return loaded;
      },
      (error: unknown) => {
        modelLoad = null;
        modelFailed = true;
        throw error;
      },
    );
  }
  return modelLoad;
}

function reportFailure(error: unknown): void {
  const state = editor();
  const message = samErrorMessage(error);
  state.setSam({ status: "error", progress: null, message });
  const switchTool = state.step === 2 && (state.tool === "sam" || state.tool === "select");
  if (switchTool) state.setTool("polygon");
  toast.error(
    switchTool
      ? "Smart select couldn't load, switched to the polygon tool"
      : "Smart select couldn't load. The polygon tool still works.",
    { description: message, id: "sam-failure" },
  );
}

async function runPrepare(key: string, size: { width: number; height: number }): Promise<boolean> {
  const current = () => preparing?.key === key;
  try {
    const image = await loadEditorImage(key);
    const loaded = await loadModel();
    if (!current()) return false;
    editor().setSam({ status: "encoding", backend: loaded, progress: null, message: null });
    await prepareImage(key, readImagePixels(image, size.width, size.height));
    if (!current()) return false;
    preparedKey = key;
    editor().setSam({ status: "ready", backend: loaded, progress: 1, message: null });
    return true;
  } catch (error) {
    if (!current()) return false;
    failedKey = key;
    reportFailure(error);
    return false;
  } finally {
    if (current()) preparing = null;
  }
}

/** Loads the model and encodes the current photo if needed. Resolves false when SAM is unavailable. */
export function ensureSamPrepared(): Promise<boolean> {
  const { imageUrl: key, image } = editor();
  if (!key || !image) return Promise.resolve(false);
  if (preparedKey === key) {
    if (editor().sam.status !== "ready") editor().setSam({ status: "ready", backend, progress: 1, message: null });
    return Promise.resolve(true);
  }
  if (preparing?.key === key) return preparing.promise;
  const entry = { key, promise: Promise.resolve(false) };
  preparing = entry;
  entry.promise = runPrepare(key, { width: image.width, height: image.height });
  return entry.promise;
}

/** The worker lost its state (crash or stale image): prepare again on next use. */
export function invalidateSam(): void {
  preparedKey = null;
  preparing = null;
}

export function retrySam(): void {
  modelFailed = false;
  failedKey = null;
  invalidateSam();
  void ensureSamPrepared();
}

export interface UseSamResult extends SamState {
  /** the current photo is encoded and clicks can be decoded */
  isReady: boolean;
  /** WebGPU unavailable: running on WASM ("compatibility mode") */
  isCompatibilityMode: boolean;
  retry: () => void;
}

/** SAM status for the UI; on step 2 it also starts loading/encoding (unless `autoStart: false`). */
export function useSam({ autoStart = true }: { autoStart?: boolean } = {}): UseSamResult {
  const sam = useEditorStore((s) => s.sam);
  const onRegionsStep = useEditorStore((s) => s.step === 2);
  const imageUrl = useEditorStore((s) => s.imageUrl);
  const hasImage = useEditorStore((s) => s.image !== null);

  useEffect(() => {
    if (!autoStart || !onRegionsStep || !imageUrl || !hasImage) return;
    if (modelFailed || failedKey === imageUrl) return;
    void ensureSamPrepared();
  }, [autoStart, onRegionsStep, imageUrl, hasImage]);

  return {
    ...sam,
    isReady: sam.status === "ready" && imageUrl !== null && preparedKey === imageUrl,
    isCompatibilityMode: sam.backend === "wasm",
    retry: retrySam,
  };
}
