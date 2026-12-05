import { cn } from "@/lib/utils";

/** Dark-stage loading placeholder: a photo-shaped block with a soft sweep. Server-safe. */
export function StageShimmer({ className, label }: { className?: string; label?: string }) {
  return (
    <div
      role="status"
      className={cn("absolute inset-0 flex items-center justify-center bg-stage p-8", className)}
    >
      <div className="relative aspect-4/3 w-full max-w-2xl overflow-hidden rounded-lg bg-stage-raised">
        <div className="absolute inset-0 animate-shimmer bg-linear-to-r from-transparent via-white/6 to-transparent" />
      </div>
      <span className="sr-only">{label ?? "Loading…"}</span>
    </div>
  );
}
