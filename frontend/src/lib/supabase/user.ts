import type { JwtPayload, User } from "@supabase/supabase-js";

/** Minimal, serialisable view of the signed-in user for UI code. */
export interface SessionUser {
  id: string;
  email: string | null;
  isAnonymous: boolean;
  displayName: string | null;
  /**
   * A guest who confirmed an email during the upgrade flow but has not set a
   * password yet. Stored in user metadata so it survives tabs and reloads.
   */
  passwordPending: boolean;
  /** Email a guest asked to link but has not confirmed yet. */
  pendingEmail: string | null;
}

export const PASSWORD_PENDING_KEY = "facade_password_pending";

type Metadata = Record<string, unknown> | undefined;

function readString(meta: Metadata, key: string): string | null {
  const value = meta?.[key];
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

export function displayNameFromMetadata(meta: Metadata): string | null {
  return (
    readString(meta, "display_name") ??
    readString(meta, "full_name") ??
    readString(meta, "name")
  );
}

export function firstName(displayName: string | null): string | null {
  const first = displayName?.split(/\s+/)[0];
  return first ? first : null;
}

export function sessionUserFromUser(user: User): SessionUser {
  return {
    id: user.id,
    email: user.email ? user.email : null,
    isAnonymous: user.is_anonymous === true,
    displayName: displayNameFromMetadata(user.user_metadata),
    passwordPending: user.user_metadata?.[PASSWORD_PENDING_KEY] === true,
    pendingEmail: user.new_email ? user.new_email : null,
  };
}

export function sessionUserFromClaims(claims: JwtPayload): SessionUser {
  const meta = claims.user_metadata as Metadata;
  return {
    id: claims.sub,
    email: claims.email ? claims.email : null,
    isAnonymous: claims.is_anonymous === true,
    displayName: displayNameFromMetadata(meta),
    passwordPending: meta?.[PASSWORD_PENDING_KEY] === true,
    pendingEmail: null,
  };
}
