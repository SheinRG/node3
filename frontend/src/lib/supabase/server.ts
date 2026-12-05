import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "@/lib/env";
import { SupabaseNotConfiguredError } from "./client";

/**
 * Server Supabase client for Server Components, Server Actions and Route
 * Handlers. Create a new one per request (it is bound to that request's cookies).
 */
export async function createClient(): Promise<SupabaseClient> {
  const config = getSupabaseConfig();
  if (!config) throw new SupabaseNotConfiguredError();

  const cookieStore = await cookies();

  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component, which can't set cookies.
          // Safe to ignore: the proxy refreshes sessions on every request.
        }
      },
    },
  });
}
