import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardUnavailable } from "@/components/dashboard/dashboard-unavailable";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { LOCAL_SESSION_USER } from "@/lib/projects/local-user";
import { hasSampleHouse } from "@/lib/projects/samples";
import { loginPathFor } from "@/lib/supabase/routes";
import { getServerSession } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Your projects",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getServerSession();

  if (session.status === "unconfigured") {
    return <DashboardView initialUser={LOCAL_SESSION_USER} hasSample={hasSampleHouse()} upgradeParam={null} localMode />;
  }

  if (session.status === "unavailable") {
    return (
      <DashboardShell>
        <DashboardUnavailable />
      </DashboardShell>
    );
  }
  if (session.status === "signed-out") redirect(loginPathFor("/dashboard"));

  const { upgrade } = await searchParams;
  const upgradeParam = (Array.isArray(upgrade) ? upgrade[0] : upgrade) ?? null;

  return <DashboardView initialUser={session.user} hasSample={hasSampleHouse()} upgradeParam={upgradeParam} />;
}
