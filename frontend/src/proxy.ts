import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/env";
import { redirectWithSession, updateSession } from "@/lib/supabase/middleware";
import {
  isAuthPage,
  isProtectedPath,
  loginPathFor,
  safeNextPath,
} from "@/lib/supabase/routes";

/**
 * Next.js 16 proxy (formerly middleware): refreshes the Supabase session on
 * every page request and performs optimistic auth redirects. Real access
 * control is enforced by Postgres RLS and storage policies.
 */
export async function proxy(request: NextRequest) {
  const config = getSupabaseConfig();
  if (!config) return NextResponse.next();

  const { response, claims, unverified } = await updateSession(request, config);
  const { pathname, search, searchParams } = request.nextUrl;

  if (isProtectedPath(pathname) && !claims && !unverified) {
    return redirectWithSession(new URL(loginPathFor(pathname + search), request.url), response);
  }

  if (claims && isAuthPage(pathname)) {
    if (claims.is_anonymous !== true) {
      const next = safeNextPath(searchParams.get("next"));
      return redirectWithSession(new URL(next, request.url), response);
    }
    // Guests keep their projects by upgrading in place instead of signing up fresh.
    if (pathname.startsWith("/signup")) {
      return redirectWithSession(new URL("/dashboard?upgrade=1", request.url), response);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Every request except Next internals, the public sample photos and
     * static files (images, fonts, models, manifests).
     */
    "/((?!_next/static|_next/image|favicon.ico|samples/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml|json|webmanifest|woff2?|ttf|map|wasm|onnx)$).*)",
  ],
};
