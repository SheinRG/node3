import type { SupabaseClient } from "@supabase/supabase-js";
import { isLocalMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { localSignedUrl, localSignedUrls, localUploadImage } from "./local-api";
import { ProjectError, toProjectError } from "./errors";
import {
  isProjectImageKind,
  PROJECT_IMAGES_BUCKET,
  projectImagePath,
  SIGNED_URL_TTL_SECONDS,
  type ProjectImageKind,
} from "./paths";

function bucket(supabase: SupabaseClient) {
  return supabase.storage.from(PROJECT_IMAGES_BUCKET);
}

/**
 * Uploads (or replaces) a project image at
 * `{userId}/{projectId}/{kind}.jpg` and returns the storage path.
 */
export async function uploadProjectImage(
  userId: string,
  projectId: string,
  kind: ProjectImageKind,
  blob: Blob,
): Promise<string> {
  if (!isProjectImageKind(kind)) {
    throw new ProjectError("That image name isn't allowed.", "invalid");
  }
  try {
    if (isLocalMode()) return await localUploadImage(userId, projectId, kind, blob);
    const path = projectImagePath(userId, projectId, kind);
    const { error } = await bucket(createClient()).upload(path, blob, {
      contentType: blob.type || "image/jpeg",
      cacheControl: "3600",
      upsert: true,
    });
    if (error) throw error;
    return path;
  } catch (error) {
    throw toProjectError(error);
  }
}

export async function getSignedImageUrl(
  path: string,
  expiresIn: number = SIGNED_URL_TTL_SECONDS,
): Promise<string> {
  try {
    if (isLocalMode()) return await localSignedUrl(path);
    const { data, error } = await bucket(createClient()).createSignedUrl(path, expiresIn);
    if (error) throw error;
    return data.signedUrl;
  } catch (error) {
    throw toProjectError(error);
  }
}

/** Signs many paths in one request. Paths that fail are simply left out of the map. */
export async function createSignedUrls(
  paths: string[],
  expiresIn: number = SIGNED_URL_TTL_SECONDS,
): Promise<Record<string, string>> {
  const unique = [...new Set(paths.filter(Boolean))];
  if (unique.length === 0) return {};
  try {
    if (isLocalMode()) return await localSignedUrls(unique);
    const { data, error } = await bucket(createClient()).createSignedUrls(unique, expiresIn);
    if (error) throw error;
    const urls: Record<string, string> = {};
    for (const item of data) {
      if (item.path && item.signedUrl && !item.error) urls[item.path] = item.signedUrl;
    }
    return urls;
  } catch (error) {
    throw toProjectError(error);
  }
}

/** Full paths of every file directly inside a project folder. */
export async function listFolderFiles(supabase: SupabaseClient, folder: string): Promise<string[]> {
  const { data, error } = await bucket(supabase).list(folder, { limit: 1000 });
  if (error) throw error;
  // Folder placeholders come back with a null id.
  return data.filter((item) => item.id !== null).map((item) => `${folder}/${item.name}`);
}

export async function removeFiles(supabase: SupabaseClient, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await bucket(supabase).remove(paths);
  if (error) throw error;
}

/** Copies every file of one project folder into another. Rolls back on failure. */
export async function copyFolderFiles(
  supabase: SupabaseClient,
  fromFolder: string,
  toFolder: string,
): Promise<string[]> {
  const sources = await listFolderFiles(supabase, fromFolder);
  const copied: string[] = [];
  try {
    for (const source of sources) {
      const target = `${toFolder}/${source.slice(fromFolder.length + 1)}`;
      const { error } = await bucket(supabase).copy(source, target);
      if (error) throw error;
      copied.push(target);
    }
    return copied;
  } catch (error) {
    await removeFiles(supabase, copied).catch(() => undefined);
    throw error;
  }
}
