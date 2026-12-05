import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A numbered documentation section with an anchor target below the sticky header. */
export function DocSection({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-t border-border pt-10 first:border-t-0 first:pt-0">
      <p className="font-mono text-xs text-muted-foreground tabular">{number}</p>
      <h2 id={`${id}-title`} className="mt-2 font-display text-3xl leading-tight tracking-[-0.02em] sm:text-4xl">
        {title}
      </h2>
      <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-foreground/85">{children}</div>
    </section>
  );
}

export interface FormulaLine {
  expr: string;
  note?: string;
}

/** Monospace formula block; long lines scroll inside the block, never the page. */
export function Formula({ lines, caption }: { lines: FormulaLine[]; caption?: string }) {
  return (
    <figure className="my-6 overflow-hidden rounded-xl border border-border bg-card shadow-soft">
      {caption ? (
        <figcaption className="border-b border-border bg-muted/50 px-4 py-2 text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
          {caption}
        </figcaption>
      ) : null}
      <div className="overflow-x-auto px-4 py-3.5">
        <table className="font-mono text-[13px] leading-7">
          <tbody>
            {lines.map(({ expr, note }) => (
              <tr key={expr}>
                <td className="pr-8 whitespace-pre text-foreground">{expr}</td>
                {note ? <td className="whitespace-nowrap text-muted-foreground">{`// ${note}`}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/** Inline code-ish term. */
export function Term({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <code className={cn("rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[0.85em] whitespace-nowrap text-foreground", className)}>
      {children}
    </code>
  );
}

/** Small callout for caveats. */
export function Note({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-terracotta-soft/60 px-4 py-3 text-sm leading-relaxed text-foreground/85">
      {children}
    </div>
  );
}
