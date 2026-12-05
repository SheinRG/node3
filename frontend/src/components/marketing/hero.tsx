import { ArrowRight, Cpu, House, IndianRupee } from "lucide-react";
import Link from "next/link";
import { StaggerWords } from "@/components/motion/stagger-words";
import { Button } from "@/components/ui/button";
import { HeroVisual, type HeroPhotos } from "./hero-visual";

const HEADLINE = "See your home renovated before you spend a rupee.";

const PROOF = [
  { icon: House, text: "Works on a photo of your actual house" },
  { icon: Cpu, text: "Segmentation runs in your browser" },
  { icon: IndianRupee, text: "Every rupee traced to a formula" },
] as const;

interface HeroProps {
  showSampleCta: boolean;
  photos: HeroPhotos | null;
}

export function Hero({ showSampleCta, photos }: HeroProps) {
  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_78%_30%,rgb(194_65_12/0.07),transparent_70%),radial-gradient(50%_40%_at_10%_0%,rgb(63_90_74/0.06),transparent_70%)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-grain opacity-[0.18]" />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-14 lg:px-8 lg:pt-20 lg:pb-24">
        <div className="max-w-2xl">
          <p className="inline-flex animate-in items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft backdrop-blur fade-in duration-300 motion-reduce:animate-none">
            <span className="size-1.5 rounded-full bg-sage" aria-hidden="true" />
            Exterior renovation, previewed and priced
          </p>
          <h1 className="mt-6 font-display text-[2.85rem] leading-[0.98] tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4.25rem] xl:text-[5rem]">
            <StaggerWords text={HEADLINE} emphasize={["renovated"]} delay={60} />
          </h1>
          <p className="mt-6 max-w-xl animate-in text-lg leading-relaxed text-pretty text-muted-foreground fill-mode-both fade-in slide-in-from-bottom-2 delay-200 duration-400 motion-reduce:animate-none">
            Upload one photo of your house, try paint, stone and cladding on the real facade, and get a
            material and cost estimate you can check line by line.
          </p>
          <div className="mt-8 flex animate-in flex-col gap-3 fill-mode-both fade-in slide-in-from-bottom-2 delay-250 duration-400 sm:flex-row sm:items-center motion-reduce:animate-none">
            <Button asChild className="group h-11 px-5 text-[15px] shadow-soft">
              <Link href="/dashboard">
                Start a project
                <ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </Button>
            {showSampleCta ? (
              <Button asChild variant="outline" className="h-11 bg-card/60 px-5 text-[15px]">
                <Link href="/try-sample">Try with a sample house</Link>
              </Button>
            ) : (
              <Link
                href="/methodology"
                className="inline-flex h-11 items-center rounded-lg px-2 text-[15px] font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                How the estimate works
              </Link>
            )}
          </div>
          <ul className="mt-10 grid gap-2.5 text-sm text-muted-foreground sm:grid-cols-1">
            {PROOF.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2.5">
                <Icon className="size-4 text-sage" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <HeroVisual photos={photos} />
      </div>
    </section>
  );
}
