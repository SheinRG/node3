import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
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

  return <TrySampleFlow sampleId={SAMPLE_HOUSE_ID} localMode={!isSupabaseConfigured()} />;
}
