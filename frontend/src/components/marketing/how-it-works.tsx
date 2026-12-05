import { Calculator, ImageUp, MousePointerClick, Palette } from "lucide-react";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { SectionHeading } from "./section-heading";

const STEPS = [
  {
    icon: ImageUp,
    title: "Upload",
    body: "Take one straight-on photo of the front of your house; we check resolution, sharpness and light before you start.",
  },
  {
    icon: MousePointerClick,
    title: "Mark",
    body: "Click a wall, window or pillar and in-browser segmentation outlines it; tidy any edge with the polygon, brush and eraser.",
  },
  {
    icon: Palette,
    title: "Design",
    body: "Apply paint, texture, stone, tiles, panels or railings to each region and switch between design variants instantly.",
  },
  {
    icon: Calculator,
    title: "Estimate",
    body: "Set one known measurement and every region becomes square feet, material quantities and an editable rupee breakdown.",
  },
] as const;

export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works-title" id="how-it-works" className="scroll-mt-20 border-t border-border">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <SectionHeading
          id="how-it-works-title"
          eyebrow="How it works"
          title="From one photo to a priced plan in four steps."
          lead="No site visit, no CAD file. Facade works on the photo you already have and shows its reasoning at every step."
        />
        <RevealGroup as="ol" className="relative mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <RevealItem
              as="li"
              key={title}
              className="group relative flex flex-col rounded-2xl border border-border bg-card p-6 shadow-soft transition-shadow duration-300 hover:shadow-lifted"
            >
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-xl bg-terracotta-soft text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular">
                  {String(i + 1).padStart(2, "0")} / 04
                </span>
              </div>
              <h3 className="mt-8 font-display text-3xl leading-none">{title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
