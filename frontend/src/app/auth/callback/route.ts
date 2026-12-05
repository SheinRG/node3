import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/supabase/routes";
import { createClient } from "@/lib/supabase/server";

/**
 * PKCE callback for Google OAuth and email links (sign-up confirmation,
 * guest email linking). Exchanges `?code=` for a session cookie.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/login", origin));
  }

  try {
    const supabase = await createClient();
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next, origin));
    }
    // Email links opened in another browser can't be exchanged (no PKCE verifier),
    // but the email is still confirmed. If this browser has a session, carry on.
    const { data } = await supabase.auth.getClaims();
    if (data?.claims) return NextResponse.redirect(new URL(next, origin));
  } catch {
    // fall through to the error redirect
  }

  return NextResponse.redirect(new URL("/login?error=callback", origin));
}
