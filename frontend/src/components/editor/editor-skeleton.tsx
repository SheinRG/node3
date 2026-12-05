import { StageShimmer } from "./stage-shimmer";

function Bar({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`relative overflow-hidden rounded-md bg-muted ${className}`}>
      <div className="absolute inset-0 animate-shimmer bg-linear-to-r from-transparent via-white/70 to-transparent" />
    </div>
  );
}

/** Editor-shaped loading state: light chrome around a shimmering dark stage. Server-safe. */
export function EditorSkeleton() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <div className="flex h-14 shrink-0 items-center gap-3 border-b bg-card px-4">
        <Bar className="h-6 w-24" />
        <Bar className="h-5 w-40" />
        <div className="ml-auto flex gap-2">
          <Bar className="size-8" />
          <Bar className="size-8" />
          <Bar className="hidden h-8 w-32 sm:block" />
        </div>
      </div>
      <div className="flex h-12 shrink-0 items-center justify-center gap-6 border-b px-4">
        {Array.from({ length: 5 }, (_, index) => (
          <Bar key={index} className="h-5 w-16" />
        ))}
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-80 shrink-0 flex-col gap-3 border-r bg-card p-5 lg:flex">
          <Bar className="h-3 w-20" />
          <Bar className="h-7 w-32" />
          <Bar className="h-4 w-full" />
          <Bar className="mt-4 h-16 w-full" />
          <Bar className="h-16 w-full" />
        </div>
        <div className="relative min-w-0 flex-1 bg-stage">
          <StageShimmer label="Loading your project…" />
        </div>
      </div>
    </div>
  );
}
