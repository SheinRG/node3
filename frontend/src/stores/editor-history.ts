import { useStore } from "zustand";
import { HISTORY_LIMIT, prunedSelection, trackedEqual, trackedOf, useEditorStore } from "./editor-store";
import type { TrackedDocument } from "./editor-types";

/**
 * Undo/redo helpers around zundo. Gestures that update the store many times
 * (a brush stroke, a vertex drag) wrap themselves in pauseHistory() /
 * resumeHistory() so the whole gesture becomes a single undo step.
 */

let pauseDepth = 0;
let snapshot: TrackedDocument | null = null;

function temporalState() {
  return useEditorStore.temporal.getState();
}

export function isHistoryPaused(): boolean {
  return pauseDepth > 0;
}

export function pauseHistory(): void {
  if (pauseDepth === 0) {
    snapshot = trackedOf(useEditorStore.getState());
    temporalState().pause();
  }
  pauseDepth++;
}

/** Ends a gesture; records one undo step if the document changed during it. */
export function resumeHistory(): void {
  if (pauseDepth === 0) return;
  pauseDepth--;
  if (pauseDepth > 0) return;

  const before = snapshot;
  snapshot = null;
  const temporal = temporalState();
  temporal.resume();
  if (!before || trackedEqual(before, trackedOf(useEditorStore.getState()))) return;
  useEditorStore.temporal.setState({
    pastStates: [...temporal.pastStates, before].slice(-HISTORY_LIMIT),
    futureStates: [],
  });
}

function afterTimeTravel(): void {
  const state = useEditorStore.getState();
  const patch = prunedSelection(state);
  if (Object.keys(patch).length > 0) useEditorStore.setState(patch);
}

export function undo(): void {
  if (isHistoryPaused() || temporalState().pastStates.length === 0) return;
  temporalState().undo();
  afterTimeTravel();
}

export function redo(): void {
  if (isHistoryPaused() || temporalState().futureStates.length === 0) return;
  temporalState().redo();
  afterTimeTravel();
}

export function useHistoryAvailability(): { canUndo: boolean; canRedo: boolean } {
  const canUndo = useStore(useEditorStore.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(useEditorStore.temporal, (s) => s.futureStates.length > 0);
  return { canUndo, canRedo };
}
