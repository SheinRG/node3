import Image from "next/image";
import { CompareSlider } from "./compare-slider";
import { HeroCallouts } from "./hero-callouts";
import { HouseIllustration } from "./house-illustration";
import { computeWallExample, describePacks, formatINR } from "./worked-example-math";

export interface HeroPhotos {
  before: string;
  after: string;
}

const SIZES = "(min-width: 1280px) 640px, (min-width: 1024px) 52vw, 100vw";

/** The hero's before/after: real sample photos when present, otherwise the drawn elevation. */
export function HeroVisual({ photos }: { photos: HeroPhotos | null }) {
  const wall = computeWallExample();
  const before = photos ? (
    <Image
      src={photos.before}
      alt="Sample house before renovation"
      fill
      preload
      sizes={SIZES}
      draggable={false}
      className="object-cover"
    />
  ) : (
    <HouseIllustration variant="before" />
  );

  const after = photos ? (
    <Image
      src={photos.after}
      alt="The same house after renovation, previewed in Facade"
      fill
      loading="eager"
      sizes={SIZES}
      draggable={false}
      className="object-cover"
    />
  ) : (
    <div className="relative size-full">
      <HouseIllustration variant="after" />
      <HeroCallouts />
    </div>
  );

  return (
    <figure className="relative mx-auto w-full max-w-2xl lg:max-w-none">
      <div className="rounded-[22px] border border-border bg-card p-1.5 shadow-lifted sm:p-2">
        <CompareSlider
          before={before}
          after={after}
          autoSweep
          label="Drag to compare the house before and after renovation"
          className="aspect-[3/2] rounded-2xl bg-stage"
        />
      </div>

      <div className="absolute -bottom-24 -left-8 hidden w-72 animate-in rounded-2xl border border-border bg-card/95 p-4 shadow-lifted backdrop-blur fill-mode-both fade-in slide-in-from-bottom-3 delay-300 duration-400 xl:block motion-reduce:animate-none">
        <p className="flex items-center gap-2 text-xs font-medium text-sage">
          <span className="size-1.5 rounded-full bg-sage" aria-hidden="true" />
          Estimate ready · Wall 1
        </p>
        <p className="mt-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
          412 sqft × 2 ÷ 120 × 1.05 = {wall.paintLitres} L
          <br />→ {describePacks(wall.paintPlan)} packs, {wall.primerPlan.totalLitres} L primer
        </p>
        <div className="mt-3 flex items-baseline justify-between border-t border-border pt-3">
          <span className="text-xs text-muted-foreground">Material + labour</span>
          <span className="font-display text-2xl leading-none tabular">{formatINR(wall.subtotal)}</span>
        </div>
      </div>

      <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-1 text-xs text-muted-foreground xl:pl-72">
        <span>
          <span className="font-medium text-foreground">Fig. 01</span> Same facade, new materials. Drag the
          handle or use the arrow keys.
        </span>
        <span>{photos ? "Sample photo" : "Illustration"}</span>
      </figcaption>
    </figure>
  );
}
