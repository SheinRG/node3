import "server-only";
import { isSupabaseConfigured } from "@/lib/env";
import { isNetworkAuthError } from "./auth-errors";
import { createClient } from "./server";
import { sessionUserFromClaims, type SessionUser } from "./user";

export type ServerSession =
  | { status: "unconfigured" }
  | { status: "signed-out" }
  | { status: "unavailable" }
  | { status: "signed-in"; user: SessionUser };

/**
 * Current user for Server Components. Uses getClaims(), which verifies the
 * JWT signature (locally with asymmetric keys) instead of trusting the cookie.
 */
export async function getServerSession(): Promise<ServerSession> {
  if (!isSupabaseConfigured()) return { status: "unconfigured" };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    if (data?.claims) return { status: "signed-in", user: sessionUserFromClaims(data.claims) };
    if (error && isNetworkAuthError(error)) return { status: "unavailable" };
    return { status: "signed-out" };
  } catch {
    return { status: "unavailable" };
  }
}
