import type { SupabaseClient } from "@supabase/supabase-js";
import { authErrorMessage, isNetworkAuthError } from "./auth-errors";
import type { LoginValues, SignupValues } from "./auth-schemas";
import { createClient } from "./client";
import { authCallbackUrl, DEFAULT_AFTER_AUTH } from "./routes";

/** Browser-side auth actions. Each returns a result instead of throwing. */

export type AuthResult<T = null> =
  | { ok: true; data: T }
  | { ok: false; message: string; network: boolean; code?: string };

export function ok<T>(data: T): AuthResult<T> {
  return { ok: true, data };
}

export function fail(error: unknown): { ok: false; message: string; network: boolean; code?: string } {
  const code =
    typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
      ? error.code
      : undefined;
  return { ok: false, message: authErrorMessage(error), network: isNetworkAuthError(error), code };
}

/** Runs an action with the browser client, converting thrown errors into results. */
export async function withClient<T>(
  action: (supabase: SupabaseClient) => Promise<AuthResult<T>>,
): Promise<AuthResult<T>> {
  try {
    return await action(createClient());
  } catch (error) {
    return fail(error);
  }
}

export function signInWithEmail(values: LoginValues): Promise<AuthResult> {
  return withClient(async (supabase) => {
    const { error } = await supabase.auth.signInWithPassword(values);
    return error ? fail(error) : ok(null);
  });
}

export interface SignupOutcome {
  /** Email confirmation is on: no session yet, the user must click the link. */
  needsConfirmation: boolean;
}

export function signUpWithEmail(
  values: SignupValues,
  origin: string,
): Promise<AuthResult<SignupOutcome>> {
  return withClient(async (supabase) => {
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        emailRedirectTo: authCallbackUrl(origin, DEFAULT_AFTER_AUTH),
        data: values.name ? { display_name: values.name } : undefined,
      },
    });
    if (error) return fail(error);
    // With confirmations on, an existing email returns a user with no identities
    // (Supabase hides whether the account exists).
    if (data.user && data.user.identities?.length === 0) {
      return fail({ code: "user_already_exists" });
    }
    return ok({ needsConfirmation: data.session === null });
  });
}

export function resendSignupEmail(email: string, origin: string): Promise<AuthResult> {
  return withClient(async (supabase) => {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: authCallbackUrl(origin, DEFAULT_AFTER_AUTH) },
    });
    return error ? fail(error) : ok(null);
  });
}

export function continueAsGuest(): Promise<AuthResult> {
  return withClient(async (supabase) => {
    const { error } = await supabase.auth.signInAnonymously();
    return error ? fail(error) : ok(null);
  });
}

/** Reuses an existing session (guest or permanent) or starts a guest one. */
export function ensureSession(): Promise<AuthResult<{ userId: string }>> {
  return withClient(async (supabase) => {
    const { data, error } = await supabase.auth.getClaims();
    if (error && isNetworkAuthError(error)) return fail(error);
    if (data?.claims) return ok({ userId: data.claims.sub });

    const anon = await supabase.auth.signInAnonymously();
    if (anon.error || !anon.data.user) return fail(anon.error);
    return ok({ userId: anon.data.user.id });
  });
}

/** Starts the Google OAuth redirect. Only call when Google auth is enabled. */
export function signInWithGoogle(nextPath: string, origin: string): Promise<AuthResult> {
  return withClient(async (supabase) => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: authCallbackUrl(origin, nextPath) },
    });
    return error ? fail(error) : ok(null);
  });
}

export function signOut(): Promise<AuthResult> {
  return withClient(async (supabase) => {
    const { error } = await supabase.auth.signOut();
    return error ? fail(error) : ok(null);
  });
}
