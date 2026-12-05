import { projectRowSchema, type ProjectRow } from "@/types/project";
import {
  createDefaultProjectBlobs,
  duplicateProjectName,
  normalizeProjectName,
} from "./defaults";
import { PROJECT_MESSAGES, ProjectError } from "./errors";
import {
  copyImagesUnder,
  deleteImagesUnder,
  deleteRow,
  getAllRows,
  getRow,
  LOCAL_USER_ID,
  localImageUrl,
  putImage,
  putRow,
} from "./local-db";
import { projectFolder, projectImagePath, rewriteProjectPath, type ProjectImageKind } from "./paths";

/** Same contract as the Supabase-backed api.ts, stored in IndexedDB instead. */

type Patch = Partial<Omit<ProjectRow, "id" | "user_id" | "created_at" | "updated_at">>;

function parseRows(rows: unknown[]): ProjectRow[] {
  const parsed: ProjectRow[] = [];
  for (const row of rows) {
    const result = projectRowSchema.safeParse(row);
    if (result.success) parsed.push(result.data);
  }
  return parsed;
}

export async function localListProjects(): Promise<ProjectRow[]> {
  const rows = parseRows(await getAllRows());
  return rows.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function localGetProject(id: string): Promise<ProjectRow | null> {
  const row = await getRow(id);
  if (!row) return null;
  const result = projectRowSchema.safeParse(row);
  return result.success ? result.data : null;
}

export async function localCreateProject(name?: string): Promise<ProjectRow> {
  const now = new Date().toISOString();
  const row: ProjectRow = projectRowSchema.parse({
    id: crypto.randomUUID(),
    user_id: LOCAL_USER_ID,
    name: normalizeProjectName(name),
    original_image_path: null,
    thumbnail_path: null,
    image_width: null,
    image_height: null,
    last_total: null,
    status: "draft",
    created_at: now,
    updated_at: now,
    ...createDefaultProjectBlobs(),
  });
  await putRow(row);
  return row;
}

export async function localUpdateProject(id: string, patch: Patch): Promise<ProjectRow> {
  const current = await localGetProject(id);
  if (!current) throw new ProjectError(PROJECT_MESSAGES.notFound, "not_found");
  // Keep updated_at strictly increasing even for saves within the same millisecond.
  const now = Math.max(Date.now(), Date.parse(current.updated_at) + 1);
  const next = projectRowSchema.parse({ ...current, ...patch, updated_at: new Date(now).toISOString() });
  await putRow(next);
  return next;
}

export async function localDuplicateProject(id: string): Promise<ProjectRow> {
  const source = await localGetProject(id);
  if (!source) throw new ProjectError(PROJECT_MESSAGES.notFound, "not_found");
  const newId = crypto.randomUUID();
  const from = projectFolder(source.user_id, source.id);
  const to = projectFolder(source.user_id, newId);
  const move = (path: string | null) => (path ? rewriteProjectPath(path, from, to) : null);
  await copyImagesUnder(from, to);
  const now = new Date().toISOString();
  const row = projectRowSchema.parse({
    ...source,
    id: newId,
    name: duplicateProjectName(source.name),
    original_image_path: move(source.original_image_path),
    thumbnail_path: move(source.thumbnail_path),
    designs: source.designs && {
      ...source.designs,
      items: source.designs.items.map((d) => ({ ...d, renderPath: move(d.renderPath) })),
    },
    created_at: now,
    updated_at: now,
  });
  await putRow(row);
  return row;
}

export async function localDeleteProject(id: string): Promise<void> {
  await deleteRow(id);
  await deleteImagesUnder(projectFolder(LOCAL_USER_ID, id)).catch(() => undefined);
}

export async function localUploadImage(
  userId: string,
  projectId: string,
  kind: ProjectImageKind,
  blob: Blob,
): Promise<string> {
  const path = projectImagePath(userId, projectId, kind);
  await putImage(path, blob);
  return path;
}

export async function localSignedUrl(path: string): Promise<string> {
  const url = await localImageUrl(path);
  if (!url) throw new ProjectError(PROJECT_MESSAGES.notFound, "not_found");
  return url;
}

export async function localSignedUrls(paths: string[]): Promise<Record<string, string>> {
  const urls: Record<string, string> = {};
  for (const path of new Set(paths.filter(Boolean))) {
    const url = await localImageUrl(path);
    if (url) urls[path] = url;
  }
  return urls;
}
