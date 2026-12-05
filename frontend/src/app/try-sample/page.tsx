import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SupabaseSetupNotice } from "@/components/auth/supabase-setup-notice";
import { TrySampleFlow } from "@/components/dashboard/try-sample-flow";
import { isSupabaseConfigured } from "@/lib/env";
import { hasSampleHouse, SAMPLE_HOUSE_ID } from "@/lib/projects/samples";

export const metadata: Metadata = {
  title: "Try a sample house",
};

export default async function TrySamplePage() {
  // The sample photo is an optional file, so check for it per request, not at build time.
  await connection();
  if (!hasSampleHouse()) redirect("/");

  if (!isSupabaseConfigured()) {
    return (
      <main className="flex min-h-dvh flex-1 items-center justify-center bg-blueprint px-4 py-12">
        <SupabaseSetupNotice className="w-full max-w-xl" />
      </main>
    );
  }

  return <TrySampleFlow sampleId={SAMPLE_HOUSE_ID} />;
}
