export const PROJECT_IMAGES_BUCKET = "project-images";

/** Signed URLs live for an hour; long enough for a session, short if leaked. */
export const SIGNED_URL_TTL_SECONDS = 60 * 60;

export type ProjectImageKind = "original" | "thumbnail" | `render-${string}`;

const KIND_PATTERN = /^(original|thumbnail|render-[A-Za-z0-9_-]{1,64})$/;

export function isProjectImageKind(kind: string): kind is ProjectImageKind {
  return KIND_PATTERN.test(kind);
}

/** `{user_id}/{project_id}`: the storage policies only allow a user's own folder. */
export function projectFolder(userId: string, projectId: string): string {
  return `${userId}/${projectId}`;
}

export function projectImagePath(
  userId: string,
  projectId: string,
  kind: ProjectImageKind,
): string {
  return `${projectFolder(userId, projectId)}/${kind}.jpg`;
}

/** Re-points a stored path from one project folder to another (used by duplicate). */
export function rewriteProjectPath(path: string, fromFolder: string, toFolder: string): string {
  return path.startsWith(`${fromFolder}/`)
    ? `${toFolder}/${path.slice(fromFolder.length + 1)}`
    : path;
}

/** Image to show on a dashboard card: the redesign thumbnail first, else the original photo. */
export function projectCoverPath(project: {
  thumbnail_path: string | null;
  original_image_path: string | null;
}): string | null {
  return project.thumbnail_path ?? project.original_image_path ?? null;
}
