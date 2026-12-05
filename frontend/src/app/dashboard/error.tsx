"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorState } from "@/components/dashboard/error-state";

export default function DashboardError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <DashboardShell>
      <ErrorState
        title="We couldn't load your projects"
        message="Something went wrong while loading your dashboard. Your projects are safe; try again."
        onRetry={retry}
      />
    </DashboardShell>
  );
}
