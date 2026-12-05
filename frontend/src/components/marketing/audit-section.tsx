import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "./section-heading";
import { WorkedExample } from "./worked-example";

const CONVENTIONS = [
  "Coverage of 120 sqft per litre per coat, plus 5% wastage",
  "Packs of 1, 4, 10 and 20 L: least litres first, then fewest packs",
  "Primer at 150 sqft per litre, labour per square foot painted",
  "Contingency (5%) and GST (18%) added once, at project level",
] as const;

export function AuditSection() {
  return (
    <section aria-labelledby="audit-title" className="border-t border-border bg-blueprint">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div>
          <SectionHeading
            id="audit-title"
            eyebrow="Estimation you can audit"
            title="No black box. Follow one wall from square feet to rupees."
            lead="This is the terracotta wall from the house above, worked with the same formulas and sample rates the app uses. Change the coats and watch the math follow."
          />
          <Reveal delay={0.1}>
            <ul className="mt-8 space-y-3">
              {CONVENTIONS.map((item) => (
                <li key={item} className="flex gap-3 text-sm text-foreground/85">
                  <Check className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/methodology"
              className="group mt-8 inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              See the full method
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </Reveal>
        </div>
        <Reveal delay={0.05}>
          <WorkedExample interactive />
        </Reveal>
      </div>
    </section>
  );
}
