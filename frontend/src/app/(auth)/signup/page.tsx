import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/signup-form";
import { SupabaseSetupNotice } from "@/components/auth/supabase-setup-notice";
import { isGoogleAuthEnabled, isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/supabase/routes";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a free Facade account to save your facade designs and estimates.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SignupPage({ searchParams }: { searchParams: SearchParams }) {
  if (!isSupabaseConfigured()) return <SupabaseSetupNotice />;

  const { next } = await searchParams;
  const nextPath = safeNextPath(Array.isArray(next) ? next[0] : next);

  return <SignupForm nextPath={nextPath} googleEnabled={isGoogleAuthEnabled()} />;
}
