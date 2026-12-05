import { z } from "zod";
import { projectPatchSchema, type ProjectPatch } from "@/lib/projects/api";

/**
 * Local safety net for unsaved edits: when a save fails the latest patch is
 * kept in localStorage and restored on the next visit if it is newer than
 * the server copy. Every storage access is guarded (private mode, quota).
 */

type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export interface ProjectDraft {
  savedAt: number;
  patch: ProjectPatch;
}

const draftSchema = z.object({ savedAt: z.number().finite(), patch: projectPatchSchema });

export function draftKey(projectId: string): string {
  return `facade:draft:${projectId}`;
}

function browserStorage(): DraftStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function writeDraft(
  projectId: string,
  patch: ProjectPatch,
  now: number = Date.now(),
  storage: DraftStorage | null = browserStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(draftKey(projectId), JSON.stringify({ savedAt: now, patch }));
    return true;
  } catch {
    return false;
  }
}

export function readDraft(
  projectId: string,
  storage: DraftStorage | null = browserStorage(),
): ProjectDraft | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(draftKey(projectId));
    if (!raw) return null;
    const parsed = draftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function clearDraft(projectId: string, storage: DraftStorage | null = browserStorage()): void {
  try {
    storage?.removeItem(draftKey(projectId));
  } catch {
    // nothing to clean up if storage is unavailable
  }
}

/** A draft wins only if it was written after the server's last update. */
export function isDraftNewer(draft: ProjectDraft, updatedAt: string): boolean {
  const serverTime = Date.parse(updatedAt);
  return Number.isFinite(serverTime) ? draft.savedAt > serverTime : true;
}
