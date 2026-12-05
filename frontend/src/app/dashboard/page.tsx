import type { Metadata } from "next";
import { connection } from "next/server";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { hasSampleHouse } from "@/lib/projects/samples";

export const metadata: Metadata = {
  title: "Your projects",
};

export default async function DashboardPage() {
  // The sample photo is an optional file, so check for it per request.
  await connection();
  return <DashboardView hasSample={hasSampleHouse()} />;
}
