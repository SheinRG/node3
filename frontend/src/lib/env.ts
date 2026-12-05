import { z } from "zod";

/**
 * Public (browser-safe) environment. Every variable is optional so the app
 * never crashes when one is missing: features that need it degrade instead.
 *
 * `process.env.NEXT_PUBLIC_*` must be referenced literally so Next.js can
 * inline the values into the client bundle.
 */

const blank = (value: string | undefined) =>
  value === undefined || value.trim() === "" ? undefined : value.trim();

const httpUrl = z
  .url({ protocol: /^https?$/ })
  .transform((value) => value.replace(/\/+$/, ""));

const publicEnvSchema = z.object({
  supabaseUrl: httpUrl.optional().catch(undefined),
  supabaseAnonKey: z.string().min(20).optional().catch(undefined),
  apiUrl: httpUrl.optional().catch(undefined),
  googleAuthEnabled: z
    .string()
    .optional()
    .transform((value) => value === "true"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

export const publicEnv: PublicEnv = publicEnvSchema.parse({
  supabaseUrl: blank(process.env.NEXT_PUBLIC_SUPABASE_URL),
  // The Supabase dashboard now calls this the "publishable" key; accept both names.
  supabaseAnonKey:
    blank(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ??
    blank(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  apiUrl: blank(process.env.NEXT_PUBLIC_API_URL),
  googleAuthEnabled: blank(process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED),
});

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const { supabaseUrl, supabaseAnonKey } = publicEnv;
  if (!supabaseUrl || !supabaseAnonKey) return null;
  return { url: supabaseUrl, anonKey: supabaseAnonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

/**
 * Without Supabase the app runs in local demo mode: no accounts, projects and
 * photos are kept in this browser (IndexedDB).
 */
export function isLocalMode(): boolean {
  return !isSupabaseConfigured();
}

export function isGoogleAuthEnabled(): boolean {
  return isSupabaseConfigured() && publicEnv.googleAuthEnabled;
}
