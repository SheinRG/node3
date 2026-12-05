import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError, type JwtPayload } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseConfig } from "@/lib/env";

export interface SessionResult {
  /** Response carrying any refreshed auth cookies. Return it (or copy from it). */
  response: NextResponse;
  /** Verified JWT claims, or null when signed out. */
  claims: JwtPayload | null;
  /** Auth could not be verified (Supabase unreachable). Don't treat as signed out. */
  unverified: boolean;
}

/**
 * Refreshes the Supabase session for a proxy request, following the
 * @supabase/ssr Next.js guide: cookies are written to both the forwarded
 * request (for Server Components) and the response (for the browser).
 */
export async function updateSession(
  request: NextRequest,
  config: SupabaseConfig,
): Promise<SessionResult> {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Nothing may run between createServerClient and getClaims(): getClaims()
  // verifies the JWT (locally with asymmetric keys) and refreshes it if needed.
  try {
    const { data, error } = await supabase.auth.getClaims();
    return {
      response,
      claims: data?.claims ?? null,
      unverified: error !== null && isAuthRetryableFetchError(error),
    };
  } catch {
    return { response, claims: null, unverified: true };
  }
}

/** Redirect that keeps refreshed auth cookies and no-cache headers. */
export function redirectWithSession(url: URL, from: NextResponse): NextResponse {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) redirect.headers.set(header, value);
  }
  return redirect;
}
