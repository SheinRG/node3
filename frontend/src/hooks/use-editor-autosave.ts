"use client";

import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Autosaver } from "@/lib/editor/autosave";
import { clearDraft, writeDraft } from "@/lib/editor/draft";
import { updateProject, type ProjectPatch } from "@/lib/projects/api";
import { toProjectError } from "@/lib/projects/errors";
import { toPatch } from "@/stores/editor-persistence";
import { pickDocument, useEditorStore } from "@/stores/editor-store";
import type { EditorState } from "@/stores/editor-types";

const PERSISTED_KEYS = [
  "name",
  "image",
  "regions",
  "perspective",
  "scale",
  "designs",
  "activeDesignId",
  "rateOverrides",
  "settings",
  "lastTotal",
] as const satisfies readonly (keyof EditorState)[];

function persistedChanged(a: EditorState, b: EditorState): boolean {
  return PERSISTED_KEYS.some((key) => a[key] !== b[key]);
}

function currentPatch(): ProjectPatch {
  const state = useEditorStore.getState();
  return toPatch(pickDocument(state), state.lastTotal);
}

/**
 * Saves the project 1.5s after the last change and right away on step
 * changes. Failed saves keep a localStorage draft and retry with backoff.
 * Returns `saveNow` for flows that must persist before moving on.
 */
export function useEditorAutosave(): () => Promise<boolean> {
  const saverRef = useRef<Autosaver<ProjectPatch> | null>(null);

  useEffect(() => {
    const projectId = useEditorStore.getState().projectId;
    if (!projectId) return;

    const isCurrent = () => useEditorStore.getState().projectId === projectId;
    /** set when leaving: later saves must not read another project's state */
    let frozen: ProjectPatch | null = null;

    const saver = new Autosaver<ProjectPatch>({
      getPatch: () => frozen ?? currentPatch(),
      save: async (patch) => {
        const row = await updateProject(projectId, patch);
        if (isCurrent()) useEditorStore.getState().markSaved(row.updated_at);
      },
      onStatus: (status) => useEditorStore.getState().setSaveStatus(status),
      onError: (error, attempt, patch) => {
        writeDraft(projectId, patch);
        const problem = toProjectError(error);
        if (attempt === 0 && !problem.retryable) {
          toast.error(`Couldn't save: ${problem.message}`, { id: "editor-save-error" });
        }
      },
      onSaved: () => clearDraft(projectId),
    });
    saverRef.current = saver;

    // A restored local draft starts out unsaved.
    if (useEditorStore.getState().saveStatus === "unsaved") saver.markDirty();

    const unsubscribe = useEditorStore.subscribe((state, previous) => {
      if (state.projectId !== projectId || previous.projectId !== projectId) return;
      if (persistedChanged(state, previous)) saver.markDirty();
      if (state.step !== previous.step && saver.isDirty) void saver.flush();
    });

    const onOnline = () => void saver.flush();
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!saver.isDirty) return;
      writeDraft(projectId, currentPatch());
      event.preventDefault();
      // Legacy browsers need returnValue set to show the prompt.
      event.returnValue = "";
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      unsubscribe();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("beforeunload", onBeforeUnload);
      // Leaving the editor: one last save of anything pending.
      if (isCurrent()) frozen = currentPatch();
      void saver.close();
      if (saverRef.current === saver) saverRef.current = null;
    };
  }, []);

  return useCallback(() => saverRef.current?.flush() ?? Promise.resolve(false), []);
}
