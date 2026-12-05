import { AuthClient, isAuthRetryableFetchError } from "@supabase/auth-js";

export type VerifyResult =
  | { ok: true; userId: string }
  | { ok: false; reason: "invalid" | "unavailable" };

/** Checks an access token and returns the user id it belongs to. */
export type TokenVerifier = (token: string) => Promise<VerifyResult>;

/**
 * Verifies Supabase access tokens with `auth.getClaims(token)`.
 *
 * Why getClaims and not getUser: Supabase now recommends getClaims for
 * server-side checks. With asymmetric JWT signing keys (the default for new
 * projects) it verifies the signature locally against the project's cached
 * JWKS, so most requests need no network call. With legacy symmetric (HS256)
 * keys it automatically falls back to asking the Auth server, like getUser.
 * Trade-off: a token stays valid until it expires (about 1 hour) even after
 * sign-out, which is fine for rate-limited AI calls.
 *
 * Why AuthClient from @supabase/auth-js instead of createClient from
 * @supabase/supabase-js: createClient also starts the Realtime client, which
 * throws on Node 20 (no native WebSocket). AuthClient is the exact auth module
 * supabase-js wraps, so `getClaims` behaves the same.
 */
export function createSupabaseVerifier(url: string, anonKey: string): TokenVerifier {
  const auth = new AuthClient({
    url: `${url.replace(/\/+$/, "")}/auth/v1`,
    headers: { Authorization: `Bearer ${anonKey}`, apikey: anonKey },
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  });

  return async (token) => {
    const { data, error } = await auth.getClaims(token);
    if (error) {
      return { ok: false, reason: isAuthRetryableFetchError(error) ? "unavailable" : "invalid" };
    }
    const claims = data?.claims;
    // Anonymous (guest) users also have the "authenticated" role.
    if (!claims?.sub || claims.role !== "authenticated") return { ok: false, reason: "invalid" };
    return { ok: true, userId: claims.sub };
  };
}
