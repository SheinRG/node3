import type { Metadata } from "next";
import { AuthHeading } from "@/components/auth/auth-options";
import { LoginForm } from "@/components/auth/login-form";
import { SupabaseSetupNotice } from "@/components/auth/supabase-setup-notice";
import { isGoogleAuthEnabled } from "@/lib/env";
import { getServerSession } from "@/lib/supabase/session";
import { safeNextPath } from "@/lib/supabase/routes";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Facade, or continue as a guest without an account.",
};

const CALLBACK_ERRORS: Record<string, string> = {
  callback: "That sign-in link is invalid or has expired. Please try again.",
  confirm: "That confirmation link is invalid or has expired. Sign in, or request a new link.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | null {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getServerSession();
  if (session.status === "unconfigured") return <SupabaseSetupNotice />;

  const params = await searchParams;
  const nextPath = safeNextPath(first(params.next));
  const errorKey = first(params.error);
  const isGuest = session.status === "signed-in" && session.user.isAnonymous;

  return (
    <>
      <AuthHeading
        eyebrow="Welcome back"
        title="Sign in to your studio"
        description="Pick up your facade studies where you left off, or explore as a guest. No email needed."
      />
      <LoginForm
        nextPath={nextPath}
        googleEnabled={isGoogleAuthEnabled()}
        isGuest={isGuest}
        initialError={errorKey ? (CALLBACK_ERRORS[errorKey] ?? CALLBACK_ERRORS.callback) : null}
      />
    </>
  );
}
