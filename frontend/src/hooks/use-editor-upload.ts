"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { photoErrorMessage, processPhoto, uploadPhoto, type ProcessedPhoto } from "@/lib/editor/upload-pipeline";
import { validateImageFile } from "@/lib/imaging/image-load";
import { useEditorStore } from "@/stores/editor-store";

export type UploadPhase = "idle" | "processing" | "uploading" | "done" | "rejected" | "error";

export interface UploadState {
  phase: UploadPhase;
  photo: ProcessedPhoto | null;
  error: string | null;
  /** "load" errors need a new file; "upload" errors can retry the same photo */
  errorKind: "load" | "upload" | null;
}

const IDLE: UploadState = { phase: "idle", photo: null, error: null, errorKind: null };

/**
 * Step 1 pipeline: validate -> decode/downscale -> quality check (worker)
 * -> upload (unless rejected) -> store.setImage -> immediate save.
 */
export function useEditorUpload(saveNow: () => Promise<boolean>) {
  const [state, setState] = useState<UploadState>(IDLE);
  const run = useRef(0);
  /** preview URL not yet owned by the store, revoked when abandoned */
  const ownedUrl = useRef<string | null>(null);

  const releaseOwned = useCallback(() => {
    if (ownedUrl.current) URL.revokeObjectURL(ownedUrl.current);
    ownedUrl.current = null;
  }, []);

  useEffect(
    () => () => {
      run.current++;
      releaseOwned();
    },
    [releaseOwned],
  );

  const upload = useCallback(
    async (photo: ProcessedPhoto, token: number) => {
      setState({ phase: "uploading", photo, error: null, errorKind: null });
      try {
        const { ownerId, projectId } = useEditorStore.getState();
        const path = await uploadPhoto(ownerId, projectId, photo);
        if (token !== run.current) return;
        useEditorStore.getState().setImage(
          { path, width: photo.width, height: photo.height },
          photo.previewUrl,
          photo.report,
        );
        ownedUrl.current = null; // the store owns the preview URL now
        // A failed save keeps retrying in the background (status shows "Offline").
        await saveNow();
        if (token === run.current) setState({ phase: "done", photo, error: null, errorKind: null });
      } catch (error) {
        if (token !== run.current) return;
        setState({ phase: "error", photo, error: photoErrorMessage(error), errorKind: "upload" });
      }
    },
    [saveNow],
  );

  const start = useCallback(
    async (file: File) => {
      const token = ++run.current;
      releaseOwned();
      const problem = validateImageFile(file);
      if (problem) {
        setState({ phase: "error", photo: null, error: problem, errorKind: "load" });
        return;
      }
      setState({ phase: "processing", photo: null, error: null, errorKind: null });
      try {
        const photo = await processPhoto(file);
        if (token !== run.current) {
          URL.revokeObjectURL(photo.previewUrl);
          return;
        }
        ownedUrl.current = photo.previewUrl;
        if (photo.report.overall === "reject") {
          setState({ phase: "rejected", photo, error: null, errorKind: null });
          return;
        }
        await upload(photo, token);
      } catch (error) {
        if (token !== run.current) return;
        setState({ phase: "error", photo: null, error: photoErrorMessage(error), errorKind: "load" });
      }
    },
    [releaseOwned, upload],
  );

  const retryUpload = useCallback(() => {
    if (state.photo && state.errorKind === "upload") void upload(state.photo, run.current);
  }, [state.photo, state.errorKind, upload]);

  /** Back to the dropzone (e.g. "Try another photo"). */
  const reset = useCallback(() => {
    run.current++;
    releaseOwned();
    setState(IDLE);
  }, [releaseOwned]);

  /** Shows an error that happened before the pipeline (e.g. sample download). */
  const fail = useCallback((message: string) => {
    run.current++;
    setState({ phase: "error", photo: null, error: message, errorKind: "load" });
  }, []);

  return { state, start, retryUpload, reset, fail };
}
