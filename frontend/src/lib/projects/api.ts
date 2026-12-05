import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { isLocalMode } from "@/lib/env";
import { isNetworkAuthError } from "@/lib/supabase/auth-errors";
import { createClient } from "@/lib/supabase/client";
import { projectRowSchema, type ProjectRow } from "@/types/project";
import {
  createDefaultProjectBlobs,
  duplicateProjectName,
  normalizeProjectName,
  projectNameSchema,
} from "./defaults";
import { PROJECT_MESSAGES, ProjectError, toProjectError } from "./errors";
import { projectFolder, rewriteProjectPath } from "./paths";
import {
  localCreateProject,
  localDeleteProject,
  localDuplicateProject,
  localGetProject,
  localListProjects,
  localUpdateProject,
} from "./local-api";
import { copyFolderFiles, listFolderFiles, removeFiles } from "./storage";

const TABLE = "projects";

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
const SUMMARY_COLUMNS = Object.keys(projectSummarySchema.shape).join(",");

/** Fields the editor may change. Validated before every write. */
export const projectPatchSchema = projectRowSchema
  .omit({ id: true, user_id: true, created_at: true, updated_at: true })
  .partial();
export type ProjectPatch = Partial<Omit<ProjectRow, "id" | "user_id" | "created_at" | "updated_at">>;

const uuidSchema = z.uuid();

async function requireUserId(supabase: SupabaseClient): Promise<string> {
  const { data, error } = await supabase.auth.getClaims();
  if (data?.claims) return data.claims.sub;
  if (error && isNetworkAuthError(error)) throw new ProjectError(PROJECT_MESSAGES.network, "network");
  throw new ProjectError(PROJECT_MESSAGES.auth, "auth");
}

/** Runs a data-access body and converts anything thrown into a friendly ProjectError. */
async function run<T>(
  body: (supabase: SupabaseClient) => Promise<T>,
  local: () => Promise<T>,
): Promise<T> {
  try {
    if (isLocalMode()) return await local();
    return await body(createClient());
  } catch (error) {
    throw toProjectError(error);
  }
}

/** The signed-in user's projects, most recently edited first. */
export function listProjects(): Promise<ProjectSummary[]> {
  return run(async (supabase) => {
    const { data, error } = await supabase
      .from(TABLE)
      .select(SUMMARY_COLUMNS)
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return z.array(projectSummarySchema).parse(data ?? []);
  }, async () => z.array(projectSummarySchema).parse(await localListProjects()));
}

/** Full project row, or null if it doesn't exist (or isn't the user's). */
export function getProject(id: string): Promise<ProjectRow | null> {
  return run(async (supabase) => {
    if (!uuidSchema.safeParse(id).success) return null;
    const { data, error } = await supabase.from(TABLE).select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? projectRowSchema.parse(data) : null;
  }, () => localGetProject(id));
}

export function createProject(name?: string): Promise<ProjectRow> {
  return run(async (supabase) => {
    const userId = await requireUserId(supabase);
    const { data, error } = await supabase
      .from(TABLE)
      .insert({
        user_id: userId,
        name: normalizeProjectName(name),
        status: "draft",
        ...createDefaultProjectBlobs(),
      })
      .select("*")
      .single();
    if (error) throw error;
    return projectRowSchema.parse(data);
  }, () => localCreateProject(name));
}

export function updateProject(id: string, patch: ProjectPatch): Promise<ProjectRow> {
  return run(async (supabase) => {
    const values = projectPatchSchema.parse(patch);
    const { data, error } = await supabase
      .from(TABLE)
      .update(values)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;
    return projectRowSchema.parse(data);
  }, () => localUpdateProject(id, projectPatchSchema.parse(patch)));
}

export async function renameProject(id: string, name: string): Promise<ProjectRow> {
  const parsed = projectNameSchema.safeParse(name);
  if (!parsed.success) {
    throw new ProjectError(parsed.error.issues[0]?.message ?? "Enter a valid name.", "invalid");
  }
  return updateProject(id, { name: parsed.data });
}

/** Copies the row and its images into a new project named "… (copy)". */
export function duplicateProject(id: string): Promise<ProjectRow> {
  return run(async (supabase) => {
    const source = await getProject(id);
    if (!source) throw new ProjectError(PROJECT_MESSAGES.notFound, "not_found");

    const newId = crypto.randomUUID();
    const fromFolder = projectFolder(source.user_id, source.id);
    const toFolder = projectFolder(source.user_id, newId);
    const move = (path: string | null) => (path ? rewriteProjectPath(path, fromFolder, toFolder) : null);

    const copiedFiles = await copyFolderFiles(supabase, fromFolder, toFolder);
    try {
      const { data, error } = await supabase
        .from(TABLE)
        .insert({
          id: newId,
          user_id: source.user_id,
          name: duplicateProjectName(source.name),
          original_image_path: move(source.original_image_path),
          thumbnail_path: move(source.thumbnail_path),
          image_width: source.image_width,
          image_height: source.image_height,
          regions: source.regions,
          perspective: source.perspective,
          scale: source.scale,
          designs: source.designs && {
            ...source.designs,
            items: source.designs.items.map((d) => ({ ...d, renderPath: move(d.renderPath) })),
          },
          active_design_id: source.active_design_id,
          rate_overrides: source.rate_overrides,
          settings: source.settings,
          last_total: source.last_total,
          status: source.status,
        })
        .select("*")
        .single();
      if (error) throw error;
      return projectRowSchema.parse(data);
    } catch (error) {
      await removeFiles(supabase, copiedFiles).catch(() => undefined);
      throw error;
    }
  }, () => localDuplicateProject(id));
}

/** Deletes the row, then its images. Image cleanup is best effort: the row is what the user sees. */
export function deleteProject(id: string): Promise<void> {
  return run(async (supabase) => {
    const userId = await requireUserId(supabase);
    const { error } = await supabase.from(TABLE).delete().eq("id", id);
    if (error) throw error;
    try {
      const files = await listFolderFiles(supabase, projectFolder(userId, id));
      await removeFiles(supabase, files);
    } catch {
      // Orphaned images are private and invisible; not worth failing the delete.
    }
  }, () => localDeleteProject(id));
}
