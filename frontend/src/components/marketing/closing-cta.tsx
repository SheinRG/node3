import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";

export function ClosingCta() {
  return (
    <section aria-labelledby="closing-title" className="px-4 pb-20 sm:px-6 sm:pb-28 lg:px-8">
      <Reveal className="relative mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-stage px-6 py-16 text-center text-[#F7F5F0] sm:px-12 sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(247_245_240/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(247_245_240/0.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(70%_80%_at_50%_40%,black,transparent)]"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-grain opacity-[0.12]" />
        <div className="relative">
          <h2 id="closing-title" className="mx-auto max-w-3xl font-display text-4xl leading-[1.04] tracking-[-0.025em] text-balance sm:text-6xl">
            Your house, redesigned before the scaffolding goes up.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#B9B5AB] sm:text-lg">
            Start with one photo. Guest mode needs no sign-up, and your estimate comes with its working.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild className="group h-11 px-5 text-[15px]">
              <Link href="/dashboard">
                Start a project
                <ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              className="h-11 px-5 text-[15px] text-[#F7F5F0] hover:bg-white/10 hover:text-[#F7F5F0]"
            >
              <Link href="/methodology">Read the estimation method</Link>
            </Button>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
