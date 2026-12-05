import Link from "next/link";
import { cn } from "@/lib/utils";

interface WordmarkProps {
  /** Wrap in a link (e.g. "/" or "/dashboard"). Omit for a plain logo. */
  href?: string;
  /** "ink" on light surfaces, "paper" on photos and the dark stage. */
  tone?: "ink" | "paper";
  className?: string;
}

/** A small facade elevation glyph: parapet, two openings and a door. */
function FacadeMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M3 21h18" />
      <path d="M5 21V7.5h14V21" />
      <path d="M4 7.5h16V5H4z" />
      <rect x="7.5" y="10" width="3.5" height="3.5" />
      <rect x="13" y="10" width="3.5" height="3.5" />
      <path d="M10.5 21v-4.5h3V21" className="text-primary" stroke="currentColor" />
    </svg>
  );
}

/** "Facade" serif wordmark used in headers, auth pages and reports. */
export function Wordmark({ href, tone = "ink", className }: WordmarkProps) {
  const content = (
    <>
      <FacadeMark className="size-6 shrink-0" />
      <span className="font-display text-2xl leading-none">Facade</span>
    </>
  );
  const classes = cn(
    "inline-flex items-center gap-2 rounded-lg",
    tone === "ink" ? "text-foreground" : "text-white",
    className,
  );

  if (!href) {
    return <span className={classes}>{content}</span>;
  }
  return (
    <Link
      href={href}
      className={cn(
        classes,
        "outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      )}
    >
      {content}
    </Link>
  );
}
