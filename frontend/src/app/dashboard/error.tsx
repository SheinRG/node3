"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardUnavailable } from "@/components/dashboard/dashboard-unavailable";

export default function DashboardError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <DashboardShell>
      <DashboardUnavailable
        message="Something went wrong while loading your dashboard. Your projects are safe; try again."
        onRetry={retry}
      />
    </DashboardShell>
  );
}
