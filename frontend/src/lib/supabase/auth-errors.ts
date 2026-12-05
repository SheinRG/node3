/**
 * Turns Supabase Auth errors into calm, human messages. Matches on the
 * stable `code` first and falls back to the message text for older servers.
 */

export const NETWORK_MESSAGE =
  "We couldn't reach the sign-in service. Check your connection and try again.";
const GENERIC_MESSAGE = "Something went wrong. Please try again.";

const BY_CODE: Record<string, string> = {
  invalid_credentials: "Email or password is incorrect.",
  user_already_exists: "An account with this email already exists. Try signing in instead.",
  email_exists: "An account with this email already exists. Try signing in instead.",
  email_not_confirmed:
    "Please confirm your email first. We sent you a link when you signed up.",
  over_request_rate_limit: "Too many attempts. Please wait a minute and try again.",
  over_email_send_rate_limit:
    "We've sent too many emails recently. Please wait a few minutes and try again.",
  weak_password:
    "That password is too easy to guess. Use at least 8 characters with letters and numbers.",
  same_password: "Choose a password that's different from your current one.",
  email_address_invalid: "Please enter a valid email address.",
  email_address_not_authorized: "This email address can't be used here.",
  signup_disabled: "New sign-ups are turned off for this project right now.",
  email_provider_disabled: "Email sign-in is turned off for this project.",
  anonymous_provider_disabled:
    "Guest mode isn't enabled yet. Turn on Anonymous sign-ins in Supabase Auth settings.",
  manual_linking_disabled:
    "Account upgrades aren't enabled yet. Turn on Manual linking in Supabase Auth settings.",
  provider_disabled: "This sign-in method isn't enabled for this project.",
  otp_expired: "That code or link has expired. Request a new one and try again.",
  bad_code_verifier:
    "This sign-in link was opened in a different browser. Open it in the browser you started in.",
  flow_state_expired: "This sign-in link has expired. Please try again.",
  flow_state_not_found: "This sign-in link is no longer valid. Please try again.",
  reauthentication_needed:
    "For your security, confirm the code we just emailed you before changing your password.",
  reauthentication_not_valid: "That verification code is incorrect or has expired.",
  captcha_failed: "The captcha check failed. Please try again.",
  session_not_found: "Your session has ended. Please sign in again.",
  session_expired: "Your session has ended. Please sign in again.",
  refresh_token_not_found: "Your session has ended. Please sign in again.",
  request_timeout: NETWORK_MESSAGE,
  user_banned: "This account has been suspended.",
};

const BY_MESSAGE: Array<[RegExp, string]> = [
  [/invalid login credentials/i, BY_CODE.invalid_credentials],
  [/user already registered|already been registered/i, BY_CODE.user_already_exists],
  [/email not confirmed/i, BY_CODE.email_not_confirmed],
  [/rate limit|too many requests/i, BY_CODE.over_request_rate_limit],
  [/anonymous sign-?ins are disabled/i, BY_CODE.anonymous_provider_disabled],
  [/failed to fetch|fetch failed|network|load failed/i, NETWORK_MESSAGE],
  [/token has expired|otp.*(expired|invalid)/i, BY_CODE.otp_expired],
];

interface ErrorLike {
  name?: unknown;
  code?: unknown;
  status?: unknown;
  message?: unknown;
}

function asErrorLike(error: unknown): ErrorLike | null {
  return typeof error === "object" && error !== null ? (error as ErrorLike) : null;
}

export function isNetworkAuthError(error: unknown): boolean {
  const e = asErrorLike(error);
  if (!e) return false;
  if (e.name === "AuthRetryableFetchError" || e.code === "request_timeout") return true;
  if (e.name === "TypeError" && typeof e.message === "string") return true;
  return typeof e.message === "string" && /failed to fetch|fetch failed|network/i.test(e.message);
}

export function authErrorMessage(error: unknown): string {
  const e = asErrorLike(error);
  if (!e) return GENERIC_MESSAGE;

  if (typeof e.code === "string" && BY_CODE[e.code]) return BY_CODE[e.code];
  if (isNetworkAuthError(error)) return NETWORK_MESSAGE;
  if (e.status === 429) return BY_CODE.over_request_rate_limit;

  const message = typeof e.message === "string" ? e.message.trim() : "";
  for (const [pattern, friendly] of BY_MESSAGE) {
    if (pattern.test(message)) return friendly;
  }

  // Supabase messages for unmapped cases are usually readable ("Password should be at least 6 characters.").
  if (message && message.length <= 160 && !/^\{|^</.test(message)) {
    return /[.!?]$/.test(message) ? message : `${message}.`;
  }
  return GENERIC_MESSAGE;
}
