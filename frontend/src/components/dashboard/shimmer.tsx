import { cn } from "@/lib/utils";

/** Skeleton block with a soft light sweep. Server-safe (pure CSS). */
export function Shimmer({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative overflow-hidden rounded-md bg-muted", className)}>
      <div className="absolute inset-0 animate-shimmer bg-linear-to-r from-transparent via-white/70 to-transparent" />
    </div>
  );
}

export function ProjectCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
      <Shimmer className="aspect-4/3 rounded-none" />
      <div className="grid gap-2.5 p-4">
        <Shimmer className="h-4 w-2/3" />
        <Shimmer className="h-3 w-1/3" />
        <div className="mt-2 flex items-center justify-between border-t pt-3">
          <Shimmer className="h-3 w-16" />
          <Shimmer className="h-4 w-20" />
        </div>
      </div>
    </div>
  );
}

export function ProjectGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading your projects…</span>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }, (_, index) => (
          <li key={index}>
            <ProjectCardSkeleton />
          </li>
        ))}
      </ul>
    </div>
  );
}
