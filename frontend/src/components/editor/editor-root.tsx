"use client";

import { useEditorLoader } from "@/hooks/use-editor-loader";
import type { SampleId } from "@/lib/editor/samples";
import { EditorShell } from "./editor-shell";
import { EditorSkeleton } from "./editor-skeleton";
import { EditorLoadError, EditorNotFound } from "./editor-states";

/** Loads the project, then shows the editor (or a skeleton / not-found / error state). */
export function EditorRoot({ projectId, sample }: { projectId: string; sample: SampleId | null }) {
  const { state, retry } = useEditorLoader(projectId);

  switch (state.status) {
    case "loading":
      return <EditorSkeleton />;
    case "not-found":
      return <EditorNotFound />;
    case "error":
      return (
        <EditorLoadError
          message={state.message}
          signedOut={state.signedOut}
          projectId={projectId}
          onRetry={retry}
        />
      );
    case "ready":
      return <EditorShell key={projectId} sample={sample} />;
  }
}
