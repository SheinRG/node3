import { Eye, FileText, Sigma } from "lucide-react";
import type { ReactNode } from "react";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { SectionHeading } from "./section-heading";

const SWATCHES = ["#BC6A45", "#5E6569", "#9C6B47", "#ECE5D8", "#A9C3C1", "#3F5A4A"];

function PreviewVignette() {
  return (
    <div className="flex gap-1.5" aria-hidden="true">
      {SWATCHES.map((c) => (
        <span key={c} className="h-10 flex-1 rounded-md ring-1 ring-black/5" style={{ backgroundColor: c }} />
      ))}
    </div>
  );
}

function MathVignette() {
  return (
    <div aria-hidden="true" className="rounded-lg border border-border bg-background px-3 py-2.5 font-mono text-[11px] leading-relaxed text-muted-foreground">
      <span className="text-foreground">412</span> × 2 ÷ 120 × 1.05 = <span className="text-foreground">7.21 L</span>
      <br />→ 2 × 4 L · <span className="text-primary">₹3,040</span>
    </div>
  );
}

function ReportVignette() {
  return (
    <div aria-hidden="true" className="flex gap-2">
      {[0, 1, 2].map((page) => (
        <div key={page} className="flex h-16 flex-1 flex-col gap-1 rounded-md border border-border bg-background p-2">
          <span className="h-1.5 w-2/3 rounded-full bg-foreground/70" />
          <span className="h-1 w-full rounded-full bg-border" />
          <span className="h-1 w-5/6 rounded-full bg-border" />
          <span className="mt-auto h-1.5 w-1/3 self-end rounded-full bg-primary/70" />
        </div>
      ))}
    </div>
  );
}

const FEATURES: Array<{ icon: typeof Eye; title: string; body: string; vignette: ReactNode }> = [
  {
    icon: Eye,
    title: "Realistic preview",
    body: "Materials are drawn onto your own photo with its perspective, so courses converge and shadows stay put. Add an AI render when you want photorealism.",
    vignette: <PreviewVignette />,
  },
  {
    icon: Sigma,
    title: "Transparent estimates",
    body: "Every quantity shows its formula with your numbers plugged in. Change a rate and the totals update instantly, with an honest accuracy band.",
    vignette: <MathVignette />,
  },
  {
    icon: FileText,
    title: "Contractor-ready report",
    body: "Export an A4 PDF with before and after, the region map, measurements, quantities and costs, plus every assumption spelled out.",
    vignette: <ReportVignette />,
  },
];

export function Features() {
  return (
    <section aria-labelledby="features-title" className="border-t border-border bg-card/40">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <SectionHeading
          id="features-title"
          eyebrow="Why Facade"
          title="Built for the conversation with your contractor."
        />
        <RevealGroup className="mt-14 grid gap-4 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body, vignette }) => (
            <RevealItem as="article" key={title} className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-soft">
              <Icon className="size-5 text-primary" aria-hidden="true" />
              <h3 className="mt-5 font-display text-3xl leading-none">{title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{body}</p>
              <div className="mt-auto pt-8">{vignette}</div>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
