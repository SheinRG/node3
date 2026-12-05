import Image from "next/image";
import { HouseElevation } from "@/components/brand/house-elevation";
import { Wordmark } from "@/components/brand/wordmark";

const QUOTE = "Try the stone cladding before the mason arrives.";
const CAPTION =
  "Preview real materials on a photo of your own home, then get quantities and costs you can check line by line.";

/** Left half of the auth split layout. Hidden below lg. */
export function AuthVisual({ hasPhoto }: { hasPhoto: boolean }) {
  if (hasPhoto) {
    return (
      <aside className="relative hidden overflow-hidden bg-stage lg:block">
        <Image
          src="/samples/auth-house.jpg"
          alt=""
          fill
          sizes="(min-width: 1024px) 55vw, 1px"
          className="animate-kenburns object-cover will-change-transform"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/15 to-black/35" />
        <div className="relative flex h-full flex-col justify-between p-10 text-white xl:p-14">
          <Wordmark href="/" tone="paper" />
          <figure className="max-w-lg">
            <blockquote className="font-display text-4xl leading-[1.08] xl:text-5xl">
              &ldquo;{QUOTE}&rdquo;
            </blockquote>
            <figcaption className="mt-5 max-w-md text-[15px] leading-relaxed text-white/75">
              {CAPTION}
            </figcaption>
          </figure>
        </div>
      </aside>
    );
  }

  return (
    <aside className="relative hidden overflow-hidden border-r bg-blueprint lg:block">
      <div className="flex h-full flex-col justify-between p-10 xl:p-14">
        <Wordmark href="/" />
        <div className="mx-auto w-full max-w-xl animate-kenburns">
          <HouseElevation className="text-sage opacity-80" />
        </div>
        <figure className="max-w-lg">
          <blockquote className="font-display text-4xl leading-[1.08] text-foreground xl:text-5xl">
            &ldquo;{QUOTE}&rdquo;
          </blockquote>
          <figcaption className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            {CAPTION}
          </figcaption>
        </figure>
      </div>
    </aside>
  );
}
