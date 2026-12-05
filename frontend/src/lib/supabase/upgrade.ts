import { fail, ok, withClient, type AuthResult } from "./auth";
import { authCallbackUrl } from "./routes";
import { PASSWORD_PENDING_KEY } from "./user";

/**
 * Guest -> permanent account, per Supabase "Convert an anonymous user"
 * (https://supabase.com/docs/guides/auth/auth-anonymous/convert):
 *   1. updateUser({ email })  links an email identity and sends a confirmation
 *   2. the user confirms via the email link or the 6-digit code
 *   3. updateUser({ password }) once verified (not allowed before)
 *   4. refreshSession() so the JWT drops `is_anonymous: true` for RLS
 * Same user id throughout, so every guest project is kept.
 */

export const UPGRADE_RETURN_PATH = "/dashboard?upgrade=password";

export function requestUpgradeEmail(email: string, origin: string): Promise<AuthResult> {
  return withClient(async (supabase) => {
    const { error } = await supabase.auth.updateUser(
      { email, data: { [PASSWORD_PENDING_KEY]: true } },
      { emailRedirectTo: authCallbackUrl(origin, UPGRADE_RETURN_PATH) },
    );
    return error ? fail(error) : ok(null);
  });
}

export function resendUpgradeEmail(email: string): Promise<AuthResult> {
  return withClient(async (supabase) => {
    const { error } = await supabase.auth.resend({ type: "email_change", email });
    return error ? fail(error) : ok(null);
  });
}

export function verifyUpgradeCode(email: string, code: string): Promise<AuthResult> {
  return withClient(async (supabase) => {
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email_change" });
    if (error) return fail(error);
    await supabase.auth.refreshSession();
    return ok(null);
  });
}

/** True once the email is confirmed (e.g. the link was opened in another tab). */
export function checkUpgradeVerified(): Promise<AuthResult<boolean>> {
  return withClient(async (supabase) => {
    const { data, error } = await supabase.auth.getUser();
    if (error) return fail(error);
    const verified = Boolean(data.user?.email) && data.user?.is_anonymous !== true;
    if (verified) await supabase.auth.refreshSession();
    return ok(verified);
  });
}

export const NONCE_REQUIRED_CODE = "reauthentication_needed";

/**
 * Final step. If "Secure password change" is on and the session is older
 * than 24h, Supabase wants a reauthentication code: we request it and fail
 * with NONCE_REQUIRED_CODE so the caller can collect it and call again.
 */
export function setUpgradePassword(password: string, nonce?: string): Promise<AuthResult> {
  return withClient(async (supabase) => {
    const { error } = await supabase.auth.updateUser({
      password,
      nonce: nonce || undefined,
      data: { [PASSWORD_PENDING_KEY]: false },
    });
    if (error?.code === NONCE_REQUIRED_CODE && !nonce) {
      const reauth = await supabase.auth.reauthenticate();
      return fail(reauth.error ?? { code: NONCE_REQUIRED_CODE });
    }
    if (error) return fail(error);
    await supabase.auth.refreshSession();
    return ok(null);
  });
}
