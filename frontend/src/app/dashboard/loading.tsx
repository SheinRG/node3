import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ProjectGridSkeleton, Shimmer } from "@/components/dashboard/shimmer";

export default function DashboardLoading() {
  return (
    <DashboardShell actions={<Shimmer className="h-8 w-28 rounded-lg" />}>
      <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-3">
          <Shimmer className="h-3 w-24" />
          <Shimmer className="h-11 w-64 max-w-full" />
          <Shimmer className="h-4 w-80 max-w-full" />
        </div>
        <Shimmer className="h-11 w-36 rounded-lg" />
      </div>
      <ProjectGridSkeleton />
    </DashboardShell>
  );
}
