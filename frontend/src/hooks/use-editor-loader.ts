"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { fetchEditorProject } from "@/lib/editor/load-project";
import { toProjectError } from "@/lib/projects/errors";
import { useEditorStore } from "@/stores/editor-store";

export type EditorLoadState =
  | { status: "loading" }
  | { status: "ready" }
  | { status: "not-found" }
  | { status: "error"; message: string; signedOut: boolean };

/** Loads the project into the editor store. Re-runs on retry(). */
export function useEditorLoader(projectId: string): { state: EditorLoadState; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; state: EditorLoadState } | null>(null);
  const key = `${projectId}:${attempt}`;

  useEffect(() => {
    let cancelled = false;
    fetchEditorProject(projectId).then(
      (loaded) => {
        if (cancelled) return;
        if (!loaded) {
          setResult({ key, state: { status: "not-found" } });
          return;
        }
        const store = useEditorStore.getState();
        store.load(loaded.row, { imageUrl: loaded.imageUrl });
        if (loaded.restoredDraft) {
          store.setSaveStatus("unsaved");
          toast.success("Restored unsaved changes from this device.", { id: "editor-draft-restored" });
        }
        setResult({ key, state: { status: "ready" } });
      },
      (error: unknown) => {
        if (cancelled) return;
        const problem = toProjectError(error);
        if (problem.kind === "not_found") {
          setResult({ key, state: { status: "not-found" } });
          return;
        }
        setResult({
          key,
          state: { status: "error", message: problem.message, signedOut: problem.kind === "auth" },
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [projectId, key]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const state: EditorLoadState = result?.key === key ? result.state : { status: "loading" };
  return { state, retry };
}
