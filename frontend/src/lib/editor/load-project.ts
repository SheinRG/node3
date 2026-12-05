import { getProject } from "@/lib/projects/api";
import { toProjectError } from "@/lib/projects/errors";
import { getSignedImageUrl } from "@/lib/projects/storage";
import { mergePatch } from "@/stores/editor-persistence";
import type { ProjectRow } from "@/types/project";
import { isDraftNewer, readDraft } from "./draft";

export interface LoadedProject {
  row: ProjectRow;
  imageUrl: string | null;
  /** a newer local draft (from a failed save) was applied on top of the server row */
  restoredDraft: boolean;
}

/** Fetches a project for the editor: row (+ newer local draft) and a signed photo URL. */
export async function fetchEditorProject(projectId: string): Promise<LoadedProject | null> {
  const serverRow = await getProject(projectId);
  if (!serverRow) return null;

  const draft = readDraft(projectId);
  const restoredDraft = draft !== null && isDraftNewer(draft, serverRow.updated_at);
  const row = restoredDraft ? mergePatch(serverRow, draft.patch) : serverRow;
  if (!row.original_image_path) return { row, imageUrl: null, restoredDraft };

  try {
    const imageUrl = await getSignedImageUrl(row.original_image_path);
    return { row, imageUrl, restoredDraft };
  } catch (error) {
    // The photo file is gone (e.g. an interrupted upload): start again from Upload.
    if (toProjectError(error).kind !== "not_found") throw error;
    return { row: { ...row, original_image_path: null }, imageUrl: null, restoredDraft };
  }
}
