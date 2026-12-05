import { cn } from "@/lib/utils";

/** Facade logo: a split square (before | after) next to the serif wordmark. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg viewBox="0 0 24 24" className="size-[22px] shrink-0" aria-hidden="true">
        <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M12 2.75h5.25a4 4 0 0 1 4 4v10.5a4 4 0 0 1-4 4H12Z" fill="var(--terracotta)" />
        <path d="M12 1v22" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span className="font-display text-[1.6rem] leading-none">Facade</span>
    </span>
  );
}
