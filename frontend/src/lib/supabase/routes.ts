/** Route rules shared by the proxy, auth pages and auth route handlers. */

export const DEFAULT_AFTER_AUTH = "/dashboard";

const PROTECTED_PREFIXES = ["/dashboard", "/project"] as const;
const AUTH_PAGES = ["/login", "/signup"] as const;

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isAuthPage(pathname: string): boolean {
  return AUTH_PAGES.some((page) => matchesPrefix(pathname, page));
}

/**
 * Sanitises a `?next=` value so it can only point at a same-origin path.
 * Anything else (absolute URLs, protocol-relative `//evil.com`, auth pages
 * that would loop) falls back to the dashboard.
 */
export function safeNextPath(
  value: string | null | undefined,
  fallback: string = DEFAULT_AFTER_AUTH,
): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;
  if (value.includes("\\")) return fallback;

  try {
    const base = "http://facade.local";
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    if (isAuthPage(url.pathname) || url.pathname.startsWith("/auth/")) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function loginPathFor(nextPath: string): string {
  return `/login?next=${encodeURIComponent(nextPath)}`;
}

/** Absolute URL of the OAuth / email-link callback, carrying the `next` path. */
export function authCallbackUrl(origin: string, nextPath: string): string {
  return `${origin}/auth/callback?next=${encodeURIComponent(safeNextPath(nextPath))}`;
}
