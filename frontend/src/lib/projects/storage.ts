import { ProjectError, toProjectError } from "./errors";
import { localSignedUrl, localSignedUrls, localUploadImage } from "./local-api";
import { isProjectImageKind, type ProjectImageKind } from "./paths";

/** Saves (or replaces) a project image at `{userId}/{projectId}/{kind}.jpg` and returns its path. */
export async function uploadProjectImage(
  userId: string,
  projectId: string,
  kind: ProjectImageKind,
  blob: Blob,
): Promise<string> {
  if (!isProjectImageKind(kind)) throw new ProjectError("That image name isn't allowed.", "invalid");
  try {
    return await localUploadImage(userId, projectId, kind, blob);
  } catch (error) {
    throw toProjectError(error);
  }
}

/** A displayable URL for a stored image. */
export async function getSignedImageUrl(path: string): Promise<string> {
  try {
    return await localSignedUrl(path);
  } catch (error) {
    throw toProjectError(error);
  }
}

export async function createSignedUrls(paths: string[]): Promise<Record<string, string>> {
  try {
    return await localSignedUrls(paths);
  } catch (error) {
    throw toProjectError(error);
  }
}
