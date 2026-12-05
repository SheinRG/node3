import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/env";

export class SupabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Supabase isn't configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
    );
    this.name = "SupabaseNotConfiguredError";
  }
}

/**
 * Browser Supabase client. `createBrowserClient` is a singleton in the
 * browser, so calling this repeatedly is cheap. Session lives in cookies so
 * the proxy and server components can read it too.
 */
export function createClient(): SupabaseClient {
  const config = getSupabaseConfig();
  if (!config) throw new SupabaseNotConfiguredError();
  return createBrowserClient(config.url, config.anonKey);
}
