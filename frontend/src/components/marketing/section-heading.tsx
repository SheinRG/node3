import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  id?: string;
  className?: string;
}

/** Eyebrow + serif h2 + lead paragraph, revealed on scroll. */
export function SectionHeading({ eyebrow, title, lead, id, className }: SectionHeadingProps) {
  return (
    <Reveal className={cn("max-w-2xl", className)}>
      <p className="text-xs font-medium tracking-[0.16em] text-primary uppercase">{eyebrow}</p>
      <h2 id={id} className="mt-4 font-display text-4xl leading-[1.04] tracking-[-0.025em] text-balance sm:text-5xl">
        {title}
      </h2>
      {lead ? <p className="mt-5 text-lg leading-relaxed text-pretty text-muted-foreground">{lead}</p> : null}
    </Reveal>
  );
}
