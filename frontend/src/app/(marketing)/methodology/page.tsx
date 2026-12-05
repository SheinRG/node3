import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  AreaSection,
  OverviewSection,
  PerspectiveSection,
  ScaleSection,
} from "@/components/marketing/methodology/measurement-sections";
import {
  AccuracySection,
  CostSection,
  OpeningsSection,
  QuantitiesSection,
} from "@/components/marketing/methodology/quantity-sections";
import {
  ExampleSection,
  LimitationsSection,
  RatesSection,
} from "@/components/marketing/methodology/reference-sections";

export const metadata: Metadata = {
  title: "Estimation method",
  description:
    "How Facade turns a photo into square feet, material quantities and an INR cost estimate: homography, reference scale, Jacobian area integration, quantity rules, costs and accuracy bands.",
};

const TOC = [
  ["pipeline", "The pipeline"],
  ["perspective", "Perspective correction"],
  ["scale", "Reference scale"],
  ["area", "Area by Jacobian"],
  ["openings", "Openings and special cases"],
  ["quantities", "Quantities"],
  ["cost", "Costs"],
  ["accuracy", "Accuracy band"],
  ["rates", "Sample rates"],
  ["example", "Worked example"],
  ["limitations", "Limitations"],
] as const;

export default function MethodologyPage() {
  return (
    <div className="bg-background">
      <header className="border-b border-border bg-blueprint">
        <div className="mx-auto max-w-7xl px-4 pt-16 pb-14 sm:px-6 sm:pt-20 lg:px-8">
          <p className="text-xs font-medium tracking-[0.16em] text-primary uppercase">Methodology</p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.02] tracking-[-0.03em] text-balance sm:text-6xl">
            How Facade measures and prices your facade.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground">
            From a single photo to quantities and rupees, with every formula, default and assumption on
            the table. The editor uses exactly these rules and shows them inline next to each number.
          </p>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16 lg:px-8 lg:py-20">
        <aside className="hidden lg:block">
          <nav aria-label="On this page" className="sticky top-24">
            <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">On this page</p>
            <ol className="mt-4 space-y-2 border-l border-border">
              {TOC.map(([id, label], i) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="-ml-px flex gap-2 border-l border-transparent py-0.5 pl-4 text-sm text-muted-foreground transition-colors outline-none hover:border-foreground hover:text-foreground focus-visible:text-foreground focus-visible:underline"
                  >
                    <span className="font-mono text-xs tabular">{String(i + 1).padStart(2, "0")}</span>
                    {label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <article className="min-w-0 max-w-3xl space-y-14">
          <OverviewSection />
          <PerspectiveSection />
          <ScaleSection />
          <AreaSection />
          <OpeningsSection />
          <QuantitiesSection />
          <CostSection />
          <AccuracySection />
          <RatesSection />
          <ExampleSection />
          <LimitationsSection />

          <div className="flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6 shadow-soft sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-2xl leading-tight">See it on your own house.</p>
              <p className="mt-1 text-sm text-muted-foreground">Every number in the editor links back to these rules.</p>
            </div>
            <Button asChild className="group h-10 px-4">
              <Link href="/dashboard">
                Start a project
                <ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </article>
      </div>
    </div>
  );
}
