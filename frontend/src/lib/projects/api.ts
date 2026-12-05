import { z } from "zod";
import { projectRowSchema, type ProjectRow } from "@/types/project";
import { projectNameSchema } from "./defaults";
import { ProjectError, toProjectError } from "./errors";
import {
  localCreateProject,
  localDeleteProject,
  localDuplicateProject,
  localGetProject,
  localListProjects,
  localUpdateProject,
} from "./local-api";

/**
 * Project data access. Projects and their photos are stored in this browser
 * (IndexedDB), so the app needs no account or database server.
 */

/** The light subset of a row the dashboard needs (no region masks). */
export const projectSummarySchema = projectRowSchema.pick({
  id: true,
  name: true,
  original_image_path: true,
  thumbnail_path: true,
  last_total: true,
  status: true,
  created_at: true,
  updated_at: true,
});
export type ProjectSummary = z.infer<typeof projectSummarySchema>;

/** Fields the editor may change. Validated before every write. */
export const projectPatchSchema = projectRowSchema
  .omit({ id: true, user_id: true, created_at: true, updated_at: true })
  .partial();
export type ProjectPatch = Partial<Omit<ProjectRow, "id" | "user_id" | "created_at" | "updated_at">>;

async function run<T>(body: () => Promise<T>): Promise<T> {
  try {
    return await body();
  } catch (error) {
    throw toProjectError(error);
  }
}

export function listProjects(): Promise<ProjectSummary[]> {
  return run(async () => z.array(projectSummarySchema).parse(await localListProjects()));
}

export function getProject(id: string): Promise<ProjectRow | null> {
  return run(() => localGetProject(id));
}

export function createProject(name?: string): Promise<ProjectRow> {
  return run(() => localCreateProject(name));
}

export function updateProject(id: string, patch: ProjectPatch): Promise<ProjectRow> {
  return run(() => localUpdateProject(id, projectPatchSchema.parse(patch)));
}

export async function renameProject(id: string, name: string): Promise<ProjectRow> {
  const parsed = projectNameSchema.safeParse(name);
  if (!parsed.success) {
    throw new ProjectError(parsed.error.issues[0]?.message ?? "Enter a valid name.", "invalid");
  }
  return updateProject(id, { name: parsed.data });
}

export function duplicateProject(id: string): Promise<ProjectRow> {
  return run(() => localDuplicateProject(id));
}

export function deleteProject(id: string): Promise<void> {
  return run(() => localDeleteProject(id));
}
